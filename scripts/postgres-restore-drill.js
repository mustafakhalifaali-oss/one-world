const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const backup = String(process.env.POSTGRES_BACKUP_FILE || '').trim();
const targetUrl = String(process.env.RESTORE_DRILL_DATABASE_URL || '').trim();
if (!backup || !targetUrl) {
  console.error('POSTGRES_BACKUP_FILE and RESTORE_DRILL_DATABASE_URL are required');
  process.exit(1);
}
if (!fs.existsSync(backup)) {
  console.error(`Backup file not found: ${backup}`);
  process.exit(1);
}
const r = spawnSync('pg_restore', [
  '--clean', '--if-exists', '--no-owner', '--no-privileges', '--exit-on-error', '--dbname', targetUrl, backup
], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status || 1);

const query = spawnSync('psql', [targetUrl, '--tuples-only', '--no-align', '-c',
  `SELECT count(*) FROM one_world_collection_records;`
], { encoding: 'utf8' });
if (query.status !== 0) process.exit(query.status || 1);
const rows = Number(String(query.stdout || '').trim());
if (!Number.isFinite(rows)) {
  console.error('Unable to verify restored row count');
  process.exit(1);
}
console.log(JSON.stringify({ status: 'PASS', restoredCollectionRecords: rows }, null, 2));
