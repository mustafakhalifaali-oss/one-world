const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { databaseInfo, listJsonCollections, listMigrations } = require('../backend/core/database');

const root = path.join(__dirname, '..');
const failures = [];
function assert(ok, msg) { if (!ok) failures.push(msg); }

assert(fs.existsSync(path.join(root, 'database/migrations/001_initial.sql')), 'postgres schema missing');
assert(fs.existsSync(path.join(root, 'database/migrations/manifest.json')), 'migration manifest missing');
assert(fs.existsSync(path.join(root, 'backend/core/database.js')), 'database capability layer missing');
assert(listMigrations().includes('001_initial.sql'), 'initial migration not registered');
assert(listJsonCollections().length >= 15, `unexpected collection count=${listJsonCollections().length}`);

for (const name of listJsonCollections()) {
  try { JSON.parse(fs.readFileSync(path.join(root, 'database/data', `${name}.json`), 'utf8')); }
  catch { failures.push(`invalid JSON: ${name}`); }
}

const info = databaseInfo();
assert(info.driver === 'json', `unexpected default driver=${info.driver}`);
assert(info.runtimeReady, 'default JSON driver must be runtime ready');

execFileSync(process.execPath, ['--check', path.join(root, 'backend/core/database.js')], { stdio: 'pipe' });
execFileSync(process.execPath, ['--check', path.join(root, 'scripts/database-preflight.js')], { stdio: 'pipe' });

console.log(JSON.stringify({
  status: failures.length ? 'FAIL' : 'PASS',
  driver: info.driver,
  collections: listJsonCollections().length,
  migrations: listMigrations(),
  failures
}, null, 2));
process.exit(failures.length ? 1 : 0);
