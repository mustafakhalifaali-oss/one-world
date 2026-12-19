const fs = require('fs');
const path = require('path');

function loadPg() {
  try {
    return require('pg');
  } catch (error) {
    const wrapped = new Error('PostgreSQL driver is not installed. Install "pg" before enabling DATABASE_DRIVER=postgres.');
    wrapped.code = 'POSTGRES_DRIVER_MISSING';
    wrapped.cause = error;
    throw wrapped;
  }
}

function connectionConfig() {
  const url = String(process.env.DATABASE_URL || '').trim();
  if (!url) {
    const error = new Error('DATABASE_URL is required when DATABASE_DRIVER=postgres.');
    error.code = 'DATABASE_URL_MISSING';
    throw error;
  }

  return {
    connectionString: url,
    ssl: String(process.env.DATABASE_SSL || 'false').toLowerCase() === 'true'
      ? { rejectUnauthorized: String(process.env.DATABASE_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false' }
      : undefined,
    max: Number(process.env.DATABASE_POOL_MAX || 10),
    idleTimeoutMillis: Number(process.env.DATABASE_IDLE_TIMEOUT_MS || 30000),
    connectionTimeoutMillis: Number(process.env.DATABASE_CONNECT_TIMEOUT_MS || 5000)
  };
}

let pool;
function getPool() {
  if (pool) return pool;
  const { Pool } = loadPg();
  pool = new Pool(connectionConfig());
  return pool;
}

function migrationFiles(root) {
  const dir = path.join(root, 'database', 'migrations');
  return fs.readdirSync(dir)
    .filter(name => /^\d+_.+\.sql$/.test(name))
    .sort();
}

async function ensureMigrationTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS _one_world_migrations (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

function sha256(text) {
  return require('crypto').createHash('sha256').update(text).digest('hex');
}

async function migrate({ root = path.join(__dirname, '..', '..') } = {}) {
  const pgPool = getPool();
  const client = await pgPool.connect();
  try {
    await ensureMigrationTable(client);
    const applied = new Map((await client.query('SELECT id, filename, checksum FROM _one_world_migrations ORDER BY id')).rows.map(row => [row.id, row]));
    const pending = [];

    for (const filename of migrationFiles(root)) {
      const id = filename.replace(/\.sql$/, '');
      const sql = fs.readFileSync(path.join(root, 'database', 'migrations', filename), 'utf8');
      const checksum = sha256(sql);
      const existing = applied.get(id);
      if (existing) {
        if (existing.checksum !== checksum) {
          const error = new Error(`Migration checksum mismatch: ${id}`);
          error.code = 'MIGRATION_CHECKSUM_MISMATCH';
          throw error;
        }
        continue;
      }
      pending.push({ id, filename, checksum, sql });
    }

    for (const migration of pending) {
      await client.query('BEGIN');
      try {
        await client.query(migration.sql);
        await client.query(
          'INSERT INTO _one_world_migrations (id, filename, checksum) VALUES ($1, $2, $3)',
          [migration.id, migration.filename, migration.checksum]
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }

    return { applied: pending.map(item => item.id), pending: 0 };
  } finally {
    client.release();
  }
}

async function ping() {
  const pgPool = getPool();
  const result = await pgPool.query('SELECT 1 AS ok');
  return result.rows[0]?.ok === 1;
}

async function close() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = {
  connectionConfig,
  getPool,
  migrate,
  ping,
  close
};
