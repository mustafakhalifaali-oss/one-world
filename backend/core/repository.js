'use strict';

const { configuredDriver } = require('./database');
const jsonStore = require('./store');
const { getPool } = require('./postgres');

function id(prefix) { return jsonStore.id(prefix); }
function assertSupportedDriver() {
  const driver = configuredDriver();
  if (driver !== 'json' && driver !== 'postgres') {
    const error = new Error(`Unsupported DATABASE_DRIVER=${driver}`);
    error.code = 'UNSUPPORTED_DATABASE_DRIVER';
    throw error;
  }
  return driver;
}
function validateCollection(name) {
  if (typeof name !== 'string' || !/^[a-zA-Z0-9_-]{1,120}$/.test(name)) {
    const error = new Error('Invalid collection name'); error.code = 'INVALID_COLLECTION_NAME'; throw error;
  }
}
function validateArray(value) {
  if (!Array.isArray(value)) {
    const error = new Error('Collection payload must be an array'); error.code = 'INVALID_COLLECTION_PAYLOAD'; throw error;
  }
}
function normalizeNames(names) {
  if (!Array.isArray(names) || names.length === 0) throw new TypeError('transaction requires at least one collection');
  const unique = [...new Set(names)];
  unique.forEach(validateCollection);
  return unique.sort();
}

// A process-wide queue serializes JSON mutations. This is deliberately documented
// as single-process protection; it is not a cross-process file lock.
let jsonQueue = Promise.resolve();
function withJsonLock(work) {
  const run = jsonQueue.then(work, work);
  jsonQueue = run.catch(() => undefined);
  return run;
}

async function readPostgres(client, name, fallback) {
  // One SQL statement guarantees that state and record rows come from the same
  // PostgreSQL statement snapshot, even while another transaction is writing.
  const result = await client.query(
    `SELECT state.item_count, records.position, records.payload,
            EXISTS (
              SELECT 1 FROM one_world_collection_records_v2 AS orphan
              WHERE orphan.collection = $1
            ) AS has_records
       FROM (SELECT 1) AS anchor
       LEFT JOIN one_world_collection_state_v2 AS state
         ON state.collection = $1
       LEFT JOIN one_world_collection_records_v2 AS records
         ON records.collection = $1
      ORDER BY records.position ASC`,
    [name]
  );

  const first = result.rows[0];
  if (!first || first.item_count === null || first.item_count === undefined) {
    if (first?.has_records) {
      const error = new Error(`Repository integrity failure: records exist without collection state (${name})`);
      error.code = 'REPOSITORY_STATE_MISSING';
      throw error;
    }
    return fallback;
  }

  const records = result.rows.filter(row => row.position !== null && row.position !== undefined);
  const expectedCount = Number(first.item_count);
  if (!Number.isSafeInteger(expectedCount) || expectedCount < 0 || expectedCount !== records.length) {
    const error = new Error(`Repository integrity failure: item_count does not match stored records (${name})`);
    error.code = 'REPOSITORY_ITEM_COUNT_MISMATCH';
    error.details = { collection: name, expectedCount: first.item_count, actualCount: records.length };
    throw error;
  }

  return records.map(row => row.payload);
}
async function writePostgres(client, name, value) {
  validateArray(value);
  await client.query('DELETE FROM one_world_collection_records_v2 WHERE collection=$1', [name]);
  for (let position = 0; position < value.length; position += 1) {
    const item = value[position];
    await client.query(
      `INSERT INTO one_world_collection_records_v2(collection,position,record_id,payload)
       VALUES($1,$2,$3,$4::jsonb)`,
      [name, position, item && item.id != null ? String(item.id) : null, JSON.stringify(item)]
    );
  }
  await client.query(
    `INSERT INTO one_world_collection_state_v2(collection,item_count,updated_at)
     VALUES($1,$2,NOW()) ON CONFLICT(collection) DO UPDATE
     SET item_count=EXCLUDED.item_count,updated_at=NOW()`, [name, value.length]
  );
}

async function transactionPostgres(names, callback, fallbacks) {
  const pool = getPool(); const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Acquire transaction-scoped locks in a deterministic order to avoid deadlocks.
    for (const name of names) await client.query('SELECT pg_advisory_xact_lock($1, hashtext($2))', [741923, name]);
    const staged = new Map();
    const tx = {
      read: async (name, fallback = []) => {
        if (!names.includes(name)) throw new Error(`Collection not declared in transaction: ${name}`);
        validateCollection(name);
        if (staged.has(name)) return staged.get(name);
        const value = await readPostgres(client, name, fallback);
        staged.set(name, value);
        return value;
      },
      write: async (name, value) => {
        if (!names.includes(name)) throw new Error(`Collection not declared in transaction: ${name}`);
        validateCollection(name); validateArray(value); staged.set(name, value); return value;
      },
      mutate: async (name, mutator, fallback = []) => {
        if (typeof mutator !== 'function') throw new TypeError('mutator must be a function');
        const current = await tx.read(name, fallback); const next = await mutator(current);
        await tx.write(name, next); return next;
      }
    };
    // Preload is intentionally avoided; callback controls which collections it reads.
    const result = await callback(tx);
    for (const name of names) if (staged.has(name)) await writePostgres(client, name, staged.get(name));
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  } finally { client.release(); }
}

async function transactionJson(names, callback, fallbacks) {
  return withJsonLock(async () => {
    const originals = new Map(); const staged = new Map();
    for (const name of names) originals.set(name, jsonStore.read(name, fallbacks[name] || []));
    const tx = {
      read: async (name, fallback = []) => {
        if (!names.includes(name)) throw new Error(`Collection not declared in transaction: ${name}`);
        if (staged.has(name)) return staged.get(name);
        return originals.has(name) ? originals.get(name) : fallback;
      },
      write: async (name, value) => {
        if (!names.includes(name)) throw new Error(`Collection not declared in transaction: ${name}`);
        validateArray(value); staged.set(name, value); return value;
      },
      mutate: async (name, mutator, fallback = []) => {
        if (typeof mutator !== 'function') throw new TypeError('mutator must be a function');
        const next = await mutator(await tx.read(name, fallback)); await tx.write(name, next); return next;
      }
    };
    const result = await callback(tx);
    const committed = [];
    try {
      for (const name of names) if (staged.has(name)) { jsonStore.write(name, staged.get(name)); committed.push(name); }
    } catch (error) {
      // Best-effort rollback for single-process JSON development mode.
      for (const name of committed.reverse()) {
        try { jsonStore.write(name, originals.get(name)); } catch (_) {}
      }
      error.code = error.code || 'JSON_TRANSACTION_COMMIT_FAILED';
      throw error;
    }
    return result;
  });
}

async function read(name, fallback = []) {
  validateCollection(name);
  if (assertSupportedDriver() === 'json') return jsonStore.read(name, fallback);
  const pool = getPool(); const client = await pool.connect();
  try { return await readPostgres(client, name, fallback); } finally { client.release(); }
}
async function write(name, value) {
  validateCollection(name); validateArray(value);
  if (assertSupportedDriver() === 'json') return withJsonLock(async () => jsonStore.write(name, value));
  return transactionPostgres([name], tx => tx.write(name, value), {} ).then(() => value);
}
async function transaction(collectionNames, callback, fallbacks = {}) {
  const names = normalizeNames(collectionNames);
  if (typeof callback !== 'function') throw new TypeError('callback must be a function');
  return assertSupportedDriver() === 'json'
    ? transactionJson(names, callback, fallbacks)
    : transactionPostgres(names, callback, fallbacks);
}
async function mutate(name, mutator, fallback = []) {
  validateCollection(name);
  if (typeof mutator !== 'function') throw new TypeError('mutator must be a function');
  let next;
  await transaction([name], async tx => {
    next = await tx.mutate(name, mutator, fallback);
  }, { [name]: fallback });
  return next;
}

// Atomic append: the existence check and insertion execute under the same
// repository transaction/lock, avoiding lost updates and duplicate creates.
async function append(name, item, predicate) {
  validateCollection(name);
  if (predicate !== undefined && typeof predicate !== 'function') {
    throw new TypeError('predicate must be a function');
  }
  let existing = null;
  let inserted = false;
  await mutate(name, rows => {
    if (predicate) {
      existing = rows.find(predicate) || null;
      if (existing) return rows;
    }
    rows.push(item);
    inserted = true;
    return rows;
  }, []);
  return { inserted, existing, item: inserted ? item : null };
}

module.exports = { read, write, mutate, append, transaction, id, mode: 'async-dual-adapter-v4' };
