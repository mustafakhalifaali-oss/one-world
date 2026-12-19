'use strict';

require('../backend/core/env');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getPool } = require('../backend/core/postgres');

async function migrate() {
  const schemaPath = path.join(__dirname, '..', 'backend', 'platform', 'matrix', 'db', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const checksum = crypto.createHash('sha256').update(sql).digest('hex');
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`CREATE TABLE IF NOT EXISTS matrix_schema_migrations (
      id TEXT PRIMARY KEY, checksum CHAR(64) NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const prior = await client.query('SELECT checksum FROM matrix_schema_migrations WHERE id=$1', ['matrix-platform-global']);
    if (prior.rowCount) {
      if (prior.rows[0].checksum !== checksum) {
        const error = new Error('Matrix platform schema changed after installation; use a new additive migration instead of re-running this baseline.');
        error.code = 'MATRIX_SCHEMA_CHECKSUM_MISMATCH';
        throw error;
      }
      await client.query('COMMIT');
      console.log('Matrix platform schema already installed; no schema changes required.');
      return;
    }
    await client.query(sql);
    await client.query('INSERT INTO matrix_schema_migrations(id,checksum) VALUES($1,$2)', ['matrix-platform-global', checksum]);
    await client.query('COMMIT');
    console.log('Matrix platform schema installed. Existing OWM tables and rows were not altered.');
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

migrate().catch(error => {
  console.error(`MATRIX_MIGRATION_FAILED: ${error.code || 'ERROR'}: ${error.message}`);
  process.exitCode = 1;
});
