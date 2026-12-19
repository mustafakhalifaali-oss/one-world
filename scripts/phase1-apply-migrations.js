'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createRequire } = require('module');
const ROOT = path.resolve(__dirname, '..');
const MIGRATION_ID = '20261103_001_service_readiness';
const MIGRATION_FILE = path.join(ROOT, 'database/migrations/20261103_001_service_readiness.sql');
function hash(s) { return crypto.createHash('sha256').update(s).digest('hex'); }
async function main() {
  if (!process.env.DATABASE_URL) {
    console.log('MIGRATION_PENDING: DATABASE_URL is not present in this process. No database was changed.');
    process.exitCode = 2;
    return;
  }
  let Client;
  try { ({ Client } = createRequire(path.join(ROOT, 'package.json'))('pg')); }
  catch (_) {
    console.log('MIGRATION_PENDING: PostgreSQL client package is unavailable. No database was changed.');
    process.exitCode = 2;
    return;
  }
  const sql = fs.readFileSync(MIGRATION_FILE, 'utf8');
  const checksum = hash(sql);
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    await client.query('BEGIN');
    await client.query(`CREATE TABLE IF NOT EXISTS owm_schema_migrations (id TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
    const prior = await client.query('SELECT checksum FROM owm_schema_migrations WHERE id = $1', [MIGRATION_ID]);
    if (prior.rows.length) {
      if (prior.rows[0].checksum !== checksum) throw new Error('MIGRATION_CHECKSUM_MISMATCH');
      await client.query('COMMIT');
      console.log('MIGRATION_ALREADY_APPLIED: ' + MIGRATION_ID);
      return;
    }
    await client.query(sql);
    const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'database/data/service-readiness-v1.json'), 'utf8'));
    for (const row of registry.services) {
      const stage = ['CATALOG_ONLY','DISCOVERABLE','EXTERNAL_LINK','VERIFIED_PROVIDER','CONTACTABLE','REQUEST_ENABLED','BOOKABLE','TRANSACTABLE','COMPLETED'].includes(row.operationalStage) ? row.operationalStage : 'CATALOG_ONLY';
      const globalState = ['UNVERIFIED','PARTIALLY_VERIFIED','VERIFIED','NOT_AVAILABLE'].includes(row.globalAvailabilityState) ? row.globalAvailabilityState : 'UNVERIFIED';
      const verification = ['UNVERIFIED','PENDING_REVIEW','VERIFIED','EXPIRED'].includes(row.verificationState) ? row.verificationState : 'UNVERIFIED';
      await client.query('INSERT INTO owm_service_readiness (service_id,lifecycle_stage,global_availability_state,provenance,country_readiness,verification_state) VALUES ($1,$2,$3,$4::jsonb,$5::jsonb,$6) ON CONFLICT (service_id) DO NOTHING', [row.serviceId, stage, globalState, JSON.stringify(row.provenance || {}), JSON.stringify(row.countryReadiness || []), verification]);
    }
    await client.query('INSERT INTO owm_schema_migrations (id, checksum) VALUES ($1, $2)', [MIGRATION_ID, checksum]);
    await client.query('COMMIT');
    console.log('MIGRATION_APPLIED: ' + MIGRATION_ID + ' (service readiness seeded without overwriting existing rows)');
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    console.error('MIGRATION_FAILED: ' + (e && e.code ? e.code : 'DATABASE_ERROR') + '. Existing tables were not dropped or rewritten.');
    process.exitCode = 1;
  } finally {
    try { await client.end(); } catch (_) {}
  }
}
main().catch(e => { console.error('MIGRATION_FAILED: ' + (e && e.code ? e.code : 'UNEXPECTED_ERROR')); process.exitCode = 1; });
