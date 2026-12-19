'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function loadPg() {
  try { return require('pg'); }
  catch (error) {
    const wrapped = new Error('PostgreSQL driver is not installed. Install pg before enabling PostgreSQL.');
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
  const max = Number(process.env.DATABASE_POOL_MAX || 10);
  const connectionTimeoutMillis = Number(process.env.DATABASE_CONNECT_TIMEOUT_MS || 5000);
  if (!Number.isInteger(max) || max < 1 || max > 50 ||
      !Number.isInteger(connectionTimeoutMillis) || connectionTimeoutMillis < 1000) {
    throw new Error('Invalid PostgreSQL pool configuration');
  }
  return {
    connectionString: url,
    ssl: String(process.env.DATABASE_SSL || 'false').toLowerCase() === 'true'
      ? { rejectUnauthorized: String(process.env.DATABASE_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false' }
      : undefined,
    max,
    idleTimeoutMillis: Number(process.env.DATABASE_IDLE_TIMEOUT_MS || 30000),
    connectionTimeoutMillis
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
  return fs.readdirSync(dir).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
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

async function migrate({ root = path.join(__dirname, '..', '..') } = {}) {
  const client = await getPool().connect();
  let locked = false;
  try {
    await client.query('SELECT pg_advisory_lock($1, $2)', [741923, 1]);
    locked = true;
    await ensureMigrationTable(client);
    const applied = new Map((await client.query(
      'SELECT id, filename, checksum FROM _one_world_migrations ORDER BY id'
    )).rows.map(row => [row.id, row]));
    const pending = [];
    for (const filename of migrationFiles(root)) {
      const id = filename.replace(/\.sql$/, '');
      const sql = fs.readFileSync(path.join(root, 'database', 'migrations', filename), 'utf8');
      const checksum = crypto.createHash('sha256').update(sql).digest('hex');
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
    const completed = [];
    for (const migration of pending) {
      await client.query('BEGIN');
      try {
        await client.query(migration.sql);
        await client.query(
          'INSERT INTO _one_world_migrations (id, filename, checksum) VALUES ($1, $2, $3)',
          [migration.id, migration.filename, migration.checksum]
        );
        await client.query('COMMIT');
        completed.push(migration.id);
      } catch (error) {
        try { await client.query('ROLLBACK'); } catch (_) {}
        throw error;
      }
    }
    return { applied: completed, pending: 0, lock: 'acquired' };
  } finally {
    if (locked) {
      try { await client.query('SELECT pg_advisory_unlock($1, $2)', [741923, 1]); } catch (_) {}
    }
    client.release();
  }
}

async function ping() {
  const result = await getPool().query('SELECT 1 AS ok');
  return result.rows[0]?.ok === 1;
}

async function close() {
  if (pool) { const current = pool; pool = null; await current.end(); }
}

module.exports = { connectionConfig, getPool, migrate, ping, close };
