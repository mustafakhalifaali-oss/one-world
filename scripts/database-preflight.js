const fs = require('fs');
const path = require('path');
const { databaseInfo, listJsonCollections, listMigrations, postgresDriverAvailable } = require('../backend/core/database');

const root = path.join(__dirname, '..');
const failures = [];
const warnings = [];
const db = databaseInfo();

if (!['json', 'postgres'].includes(db.driver)) failures.push(`unsupported DATABASE_DRIVER=${db.driver}`);
if (db.driver === 'postgres' && !process.env.DATABASE_URL) failures.push('DATABASE_URL is required for DATABASE_DRIVER=postgres');
if (db.driver === 'postgres' && !postgresDriverAvailable()) failures.push('pg package is required for DATABASE_DRIVER=postgres');

const manifestPath = path.join(root, 'database', 'migrations', 'manifest.json');
const schemaPath = path.join(root, 'database', 'migrations', '001_initial.sql');
if (!fs.existsSync(manifestPath)) failures.push('migration manifest missing');
if (!fs.existsSync(schemaPath)) failures.push('001_initial.sql missing');

const collections = listJsonCollections();
for (const name of collections) {
  const file = path.join(root, 'database', 'data', `${name}.json`);
  try {
    JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    failures.push(`invalid JSON collection: ${name}`);
  }
}

if (db.driver === 'json') warnings.push('JSON driver is development/single-instance storage; use PostgreSQL for production multi-instance deployment');

console.log(JSON.stringify({
  status: failures.length ? 'FAIL' : 'PASS',
  driver: db.driver,
  productionGrade: db.productionGrade,
  runtimeReady: db.runtimeReady,
  collections: collections.length,
  migrations: listMigrations(),
  warnings,
  failures
}, null, 2));

process.exit(failures.length ? 1 : 0);
