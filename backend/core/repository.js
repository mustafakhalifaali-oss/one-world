const { configuredDriver } = require('./database');
const jsonStore = require('./store');
const { getPool } = require('./postgres');

function id(prefix) {
  return jsonStore.id(prefix);
}

function assertSupportedDriver() {
  const driver = configuredDriver();
  if (driver !== 'json' && driver !== 'postgres') {
    const error = new Error(`Unsupported DATABASE_DRIVER=${driver}`);
    error.code = 'UNSUPPORTED_DATABASE_DRIVER';
    throw error;
  }
  return driver;
}

async function ensurePostgresCompatibilityTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS one_world_collection_records (
      collection TEXT NOT NULL,
      id TEXT NOT NULL,
      payload JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (collection, id)
    )
  `);
  await client.query('CREATE INDEX IF NOT EXISTS idx_ow_records_collection ON one_world_collection_records(collection)');
}

async function readPostgres(name, fallback = []) {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await ensurePostgresCompatibilityTable(client);
    const result = await client.query(
      'SELECT payload FROM one_world_collection_records WHERE collection = $1 ORDER BY id',
      [name]
    );
    return result.rows.map(row => row.payload);
  } finally {
    client.release();
  }
}

async function writePostgres(name, value) {
  if (!Array.isArray(value)) {
    const error = new Error(`Collection ${name} must be an array`);
    error.code = 'INVALID_COLLECTION_PAYLOAD';
    throw error;
  }

  const pool = getPool();
  const client = await pool.connect();
  try {
    await ensurePostgresCompatibilityTable(client);
    await client.query('BEGIN');
    // Serialize writers per collection so the legacy read-modify-write route
    // semantics do not lose concurrent updates during this compatibility phase.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [name]);
    await client.query('DELETE FROM one_world_collection_records WHERE collection = $1', [name]);

    for (const item of value) {
      const itemId = String(item && item.id || jsonStore.id(name.slice(0, 3)));
      await client.query(
        `INSERT INTO one_world_collection_records (collection, id, payload, created_at, updated_at)
         VALUES ($1, $2, $3::jsonb, COALESCE(($3::jsonb ->> 'createdAt')::timestamptz, NOW()), NOW())`,
        [name, itemId, JSON.stringify(item)]
      );
    }

    await client.query('COMMIT');
    return value;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function read(name, fallback = []) {
  const driver = assertSupportedDriver();
  if (driver === 'json') return jsonStore.read(name, fallback);
  return readPostgres(name, fallback);
}

async function write(name, value) {
  const driver = assertSupportedDriver();
  if (driver === 'json') return jsonStore.write(name, value);
  return writePostgres(name, value);
}

module.exports = {
  read,
  write,
  id,
  mode: 'async-dual-adapter'
};
