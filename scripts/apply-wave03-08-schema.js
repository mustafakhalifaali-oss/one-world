'use strict';
require('../backend/core/env');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getPool } = require('../backend/core/postgres');

async function apply() {
  if (!process.env.DATABASE_URL) {
    console.log('WAVE03_08_SCHEMA=DEFERRED_NO_DATABASE_URL');
    process.exitCode = 3;
    return;
  }
  const schemaPath = path.join(__dirname, '..', 'database', 'migrations', '20261209_001_wave03_08_expansion.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const checksum = crypto.createHash('sha256').update(sql).digest('hex');
  const pool = getPool();
  let client = null;
  let transaction = false;
  try {
    client = await pool.connect();
    const baseline = await client.query("SELECT to_regclass('public.matrix_accounts') AS matrix_accounts");
    if (!baseline.rows[0].matrix_accounts) {
      const error = new Error('The Matrix identity baseline is not installed. Apply the existing Matrix platform foundation before Wave 03–08 schema.');
      error.code = 'MATRIX_BASELINE_REQUIRED';
      throw error;
    }
    await client.query(`CREATE TABLE IF NOT EXISTS matrix_schema_migrations (
      id TEXT PRIMARY KEY, checksum CHAR(64) NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const migrationId = 'wave03-08-expansion-20261209';
    const prior = await client.query('SELECT checksum FROM matrix_schema_migrations WHERE id=$1', [migrationId]);
    if (prior.rowCount) {
      if (prior.rows[0].checksum !== checksum) {
        const error = new Error('Wave 03–08 schema checksum differs from the installed migration. Create a new additive migration instead of rewriting an applied migration.');
        error.code = 'WAVE03_08_SCHEMA_CHECKSUM_MISMATCH';
        throw error;
      }
      console.log('WAVE03_08_SCHEMA=ALREADY_APPLIED');
      return;
    }
    await client.query('BEGIN');
    transaction = true;
    await client.query(sql);
    await client.query('INSERT INTO matrix_schema_migrations(id,checksum) VALUES($1,$2)', [migrationId, checksum]);
    await client.query('COMMIT');
    transaction = false;
    console.log('WAVE03_08_SCHEMA=APPLIED');
  } catch (error) {
    if (transaction) { try { await client.query('ROLLBACK'); } catch (_) {} }
    console.error(`WAVE03_08_SCHEMA=DEFERRED code=${error.code || 'DATABASE_ERROR'} message=${String(error.message || '').slice(0, 220)}`);
    process.exitCode = 4;
  } finally {
    if (client) client.release();
    await require('../backend/core/postgres').close();
  }
}

apply().catch(error => {
  console.error(`WAVE03_08_SCHEMA=DEFERRED message=${String(error.message || '').slice(0, 220)}`);
  process.exitCode = 4;
});
