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
    const error = new Error('Invalid collection name');
    error.code = 'INVALID_COLLECTION_NAME';
    throw error;
  }
}

function validateArray(value) {
  if (!Array.isArray(value)) {
    const error = new Error('Collection payload must be an array');
    error.code = 'INVALID_COLLECTION_PAYLOAD';
    throw error;
  }
}

async function withCollectionLock(client, name) {
  // Two-key advisory lock: namespace isolates this application lock family.
  await client.query('SELECT pg_advisory_xact_lock($1, hashtext($2))', [741923, name]);
}

async function readPostgres(name, fallback = []) {
  validateCollection(name);
  const pool = getPool();
  const result = await pool.query(
    `SELECT payload
       FROM one_world_collection_records_v2
      WHERE collection = $1
      ORDER BY position ASC`,
    [name]
  );
  const state = await pool.query(
    'SELECT 1 FROM one_world_collection_state_v2 WHERE collection = $1',
    [name]
  );
  // A known empty collection is distinct from a collection not yet imported.
  if (state.rowCount > 0) return result.rows.map(row => row.payload);
  return result.rowCount > 0 ? result.rows.map(row => row.payload) : fallback;
}

async function writePostgres(name, value) {
  validateCollection(name);
  validateArray(value);
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await withCollectionLock(client, name);
    await client.query('DELETE FROM one_world_collection_records_v2 WHERE collection = $1', [name]);
    for (let position = 0; position < value.length; position += 1) {
      await client.query(
        `INSERT INTO one_world_collection_records_v2
           (collection, position, record_id, payload)
         VALUES ($1, $2, $3, $4::jsonb)`,
        [name, position, value[position] && value[position].id != null ? String(value[position].id) : null,
         JSON.stringify(value[position])]
      );
    }
    await client.query(
      `INSERT INTO one_world_collection_state_v2 (collection, item_count, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (collection) DO UPDATE
         SET item_count = EXCLUDED.item_count, updated_at = NOW()`,
      [name, value.length]
    );
    await client.query('COMMIT');
    return value;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Atomic read-modify-write. The callback executes while the collection lock is held.
 * Return the new array; throwing aborts the transaction.
 */
async function mutatePostgres(name, mutator, fallback = []) {
  validateCollection(name);
  if (typeof mutator !== 'function') throw new TypeError('mutator must be a function');
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await withCollectionLock(client, name);
    const result = await client.query(
      `SELECT payload FROM one_world_collection_records_v2
        WHERE collection = $1 ORDER BY position ASC`,
      [name]
    );
    const state = await client.query(
      'SELECT 1 FROM one_world_collection_state_v2 WHERE collection = $1',
      [name]
    );
    const current = state.rowCount > 0 || result.rowCount > 0
      ? result.rows.map(row => row.payload)
      : fallback;
    const next = await mutator(current);
    validateArray(next);
    await client.query('DELETE FROM one_world_collection_records_v2 WHERE collection = $1', [name]);
    for (let position = 0; position < next.length; position += 1) {
      await client.query(
        `INSERT INTO one_world_collection_records_v2
           (collection, position, record_id, payload)
         VALUES ($1, $2, $3, $4::jsonb)`,
        [name, position, next[position] && next[position].id != null ? String(next[position].id) : null,
         JSON.stringify(next[position])]
      );
    }
    await client.query(
      `INSERT INTO one_world_collection_state_v2 (collection, item_count, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (collection) DO UPDATE
         SET item_count = EXCLUDED.item_count, updated_at = NOW()`,
      [name, next.length]
    );
    await client.query('COMMIT');
    return next;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

async function read(name, fallback = []) {
  validateCollection(name);
  return assertSupportedDriver() === 'json'
    ? jsonStore.read(name, fallback)
    : readPostgres(name, fallback);
}

async function write(name, value) {
  validateCollection(name);
  return assertSupportedDriver() === 'json'
    ? jsonStore.write(name, value)
    : writePostgres(name, value);
}

async function mutate(name, mutator, fallback = []) {
  validateCollection(name);
  if (assertSupportedDriver() === 'json') {
    // JSON mode is single-process only; use a synchronous critical section
    // within this process. Multi-process JSON writes are not supported.
    const current = jsonStore.read(name, fallback);
    const next = await mutator(current);
    validateArray(next);
    return jsonStore.write(name, next);
  }
  return mutatePostgres(name, mutator, fallback);
}

module.exports = { read, write, mutate, id, mode: 'async-dual-adapter-v2' };
