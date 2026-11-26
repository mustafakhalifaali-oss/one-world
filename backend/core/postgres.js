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

function connectionConfig(connectionString = process.env.DATABASE_URL, sslSetting = process.env.DATABASE_SSL) {
  const url = String(connectionString || '').trim();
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
    ssl: String(sslSetting || 'false').toLowerCase() === 'true'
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

function migrationConnectionString() {
  return String(process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL || '').trim();
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

// Validate the complete, ordered migration set before opening a database connection.
function loadMigrationPlan(root) {
  const dir = path.join(root, 'database', 'migrations');
  const manifestPath = path.join(dir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.engine !== 'postgresql' || !Array.isArray(manifest.migrations) || !manifest.migrations.length) {
    const error = new Error('Invalid PostgreSQL migration manifest');
    error.code = 'INVALID_MIGRATION_MANIFEST';
    throw error;
  }

  const diskFiles = fs.readdirSync(dir).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
  const entries = manifest.migrations;
  const seen = new Set();
  if (entries.length !== diskFiles.length) {
    const error = new Error('Migration manifest does not cover the exact SQL file set');
    error.code = 'MIGRATION_MANIFEST_FILE_SET_MISMATCH';
    throw error;
  }

  const plan = [];
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (!entry || typeof entry.file !== 'string' || path.basename(entry.file) !== entry.file ||
        entry.file !== diskFiles[i] || entry.id !== entry.file.replace(/\.sql$/, '') ||
        seen.has(entry.file) || !/^[a-f0-9]{64}$/.test(entry.checksum || '')) {
      const error = new Error('Invalid or unordered migration manifest entry');
      error.code = 'INVALID_MIGRATION_MANIFEST_ENTRY';
      throw error;
    }
    seen.add(entry.file);
    const sql = fs.readFileSync(path.join(dir, entry.file), 'utf8');
    const checksum = sha256(sql);
    if (checksum !== entry.checksum) {
      const error = new Error(`Migration checksum mismatch before database access: ${entry.id}`);
      error.code = 'MIGRATION_CHECKSUM_MISMATCH';
      throw error;
    }
    plan.push({ id: entry.id, filename: entry.file, checksum, sql });
  }
  return plan;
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

// Adopt the old Phase-1 registry only when its checksum and its complete 620-row seed agree.
async function adoptLegacyPhase1(client, plan, applied) {
  const migration = plan.find(item => item.id === '20261103_001_service_readiness');
  if (!migration || applied.has(migration.id)) return;
  const exists = await client.query("SELECT to_regclass('owm_schema_migrations') AS table_name");
  if (!exists.rows[0].table_name) return;

  const legacy = await client.query(
    'SELECT checksum FROM owm_schema_migrations WHERE id = $1',
    [migration.id]
  );
  if (!legacy.rowCount) return;
  if (legacy.rows[0].checksum !== migration.checksum) {
    const error = new Error('Legacy Phase-1 migration checksum does not match the current manifest');
    error.code = 'LEGACY_MIGRATION_CHECKSUM_MISMATCH';
    throw error;
  }

  const readinessTable = await client.query("SELECT to_regclass('owm_service_readiness') AS table_name");
  if (!readinessTable.rows[0].table_name) {
    const error = new Error('Legacy Phase-1 registry exists but its readiness table is missing');
    error.code = 'LEGACY_PHASE1_STATE_INCOMPLETE';
    throw error;
  }
  const count = await client.query('SELECT COUNT(*)::bigint AS count FROM owm_service_readiness');
  if (String(count.rows[0].count) !== '620') {
    const error = new Error('Legacy Phase-1 seed count is not the expected 620; manual reconciliation is required');
    error.code = 'LEGACY_PHASE1_SEED_COUNT_MISMATCH';
    throw error;
  }

  await client.query(
    'INSERT INTO _one_world_migrations (id, filename, checksum) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
    [migration.id, migration.filename, migration.checksum]
  );
  applied.set(migration.id, { id: migration.id, filename: migration.filename, checksum: migration.checksum });
}

async function migrate({ root = path.join(__dirname, '..', '..') } = {}) {
  // All local manifest/file/checksum checks happen before opening a database connection.
  const plan = loadMigrationPlan(root);
  const migrationUrl = migrationConnectionString();
  let migrationPool = null;
  let ownsMigrationPool = false;
  if (migrationUrl && migrationUrl !== String(process.env.DATABASE_URL || '').trim()) {
    const { Pool } = loadPg();
    migrationPool = new Pool({
      ...connectionConfig(migrationUrl, process.env.DATABASE_MIGRATION_SSL || process.env.DATABASE_SSL),
      max: 2
    });
    ownsMigrationPool = true;
  } else {
    migrationPool = getPool();
  }
  let client = null;
  let locked = false;
  try {
    client = await migrationPool.connect();
    await client.query('SELECT pg_advisory_lock($1, $2)', [741923, 1]);
    locked = true;
    await ensureMigrationTable(client);
    const applied = new Map((await client.query(
      'SELECT id, filename, checksum FROM _one_world_migrations ORDER BY id'
    )).rows.map(row => [row.id, row]));

    for (const [id, existing] of applied) {
      const expected = plan.find(item => item.id === id);
      if (!expected || existing.checksum !== expected.checksum || existing.filename !== expected.filename) {
        const error = new Error(`Applied migration is absent from or differs from manifest: ${id}`);
        error.code = 'APPLIED_MIGRATION_MANIFEST_DRIFT';
        throw error;
      }
    }

    await adoptLegacyPhase1(client, plan, applied);
    const completed = [];
    for (const migration of plan) {
      if (applied.has(migration.id)) continue;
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
    return { applied: completed, pending: 0, lock: 'acquired', manifestVerified: true };
  } finally {
    if (locked) {
      try { await client.query('SELECT pg_advisory_unlock($1, $2)', [741923, 1]); } catch (_) {}
    }
    if (client) client.release();
    if (ownsMigrationPool && migrationPool) await migrationPool.end();
  }
}

async function ping() {
  const result = await getPool().query('SELECT 1 AS ok');
  return result.rows[0]?.ok === 1;
}

async function close() {
  if (pool) { const current = pool; pool = null; await current.end(); }
}

module.exports = { connectionConfig, migrationConnectionString, getPool, migrate, ping, close, loadMigrationPlan };
