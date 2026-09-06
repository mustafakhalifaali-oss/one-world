const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'database', 'data');
const failures = [];

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.keys(value).sort().reduce((acc, key) => {
      acc[key] = canonical(value[key]);
      return acc;
    }, {});
  }
  return value;
}
function hash(value) {
  return crypto.createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
}
function run(cmd, args) {
  return spawnSync(cmd, args, { encoding: 'utf8' });
}

const driver = String(process.env.DATABASE_DRIVER || 'json').trim().toLowerCase();
if (driver !== 'postgres') {
  console.log(JSON.stringify({ status: 'SKIPPED', reason: 'DATABASE_DRIVER is not postgres; no destructive cutover performed' }, null, 2));
  process.exit(0);
}

if (!process.env.DATABASE_URL) {
  console.error(JSON.stringify({ status: 'FAIL', failures: ['DATABASE_URL is required'] }, null, 2));
  process.exit(1);
}

if (!process.env.POSTGRES_EXPECTED_MANIFEST) {
  console.error(JSON.stringify({ status: 'FAIL', failures: ['POSTGRES_EXPECTED_MANIFEST is required'] }, null, 2));
  process.exit(1);
}

const manifestPath = path.resolve(ROOT, process.env.POSTGRES_EXPECTED_MANIFEST);
if (!fs.existsSync(manifestPath)) {
  console.error(JSON.stringify({ status: 'FAIL', failures: [`manifest not found: ${manifestPath}`] }, null, 2));
  process.exit(1);
}
const expectedManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const dbQuery = run('psql', [process.env.DATABASE_URL, '--tuples-only', '--no-align', '-c',
  `SELECT collection, count(*) FROM one_world_collection_records GROUP BY collection ORDER BY collection;`
]);
if (dbQuery.status !== 0) {
  console.error(dbQuery.stderr || 'psql failed');
  process.exit(dbQuery.status || 1);
}
const actualCounts = {};
for (const line of String(dbQuery.stdout || '').trim().split('\n').filter(Boolean)) {
  const [collection, count] = line.split('|');
  actualCounts[collection] = Number(count);
}
for (const file of fs.readdirSync(DATA_DIR).filter(x => x.endsWith('.json'))) {
  const collection = path.basename(file, '.json');
  const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
  const arr = Array.isArray(raw) ? raw : [raw];
  const expectedCount = arr.filter(x => x && typeof x === 'object').length;
  if (actualCounts[collection] !== expectedCount) {
    failures.push(`${collection}: expected=${expectedCount} actual=${actualCounts[collection] ?? 0}`);
  }
}

const result = {
  status: failures.length ? 'FAIL' : 'PASS',
  expectedMigrationVersion: expectedManifest.version,
  collectionsChecked: Object.keys(actualCounts).length,
  actualCounts,
  failures
};
console.log(JSON.stringify(result, null, 2));
if (failures.length) process.exit(1);
