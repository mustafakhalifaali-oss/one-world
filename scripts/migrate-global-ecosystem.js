'use strict';

require('../backend/core/env');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getPool } = require('../backend/core/postgres');

async function migrate() {
  const schemaPath = path.join(__dirname, '..', 'backend', 'platform', 'matrix', 'global-ecosystem', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const checksum = crypto.createHash('sha256').update(sql).digest('hex');
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`CREATE TABLE IF NOT EXISTS matrix_global_schema_migrations (
      id TEXT PRIMARY KEY, checksum CHAR(64) NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const migrationId = 'global-ecosystem-initial';
    const prior = await client.query('SELECT checksum FROM matrix_global_schema_migrations WHERE id=$1', [migrationId]);
    if (prior.rowCount) {
      if (prior.rows[0].checksum !== checksum) {
        const error = new Error('Installed global ecosystem schema differs from this package. Keep the installed migration immutable and add a new migration.');
        error.code = 'GLOBAL_SCHEMA_CHECKSUM_MISMATCH';
        throw error;
      }
      await client.query('COMMIT');
      console.log('GLOBAL_ECOSYSTEM_SCHEMA=ALREADY_APPLIED');
      return;
    }
    await client.query(sql);
    await client.query('INSERT INTO matrix_global_schema_migrations(id,checksum) VALUES($1,$2)', [migrationId, checksum]);
    await client.query('COMMIT');
    console.log('GLOBAL_ECOSYSTEM_SCHEMA=APPLIED');
    console.log('EXISTING_TABLES_AND_RECORDS=PRESERVED');
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

migrate().catch(error => {
  console.error(`GLOBAL_ECOSYSTEM_MIGRATION_FAILED: ${error.code || 'ERROR'}: ${error.message}`);
  process.exitCode = 1;
});
