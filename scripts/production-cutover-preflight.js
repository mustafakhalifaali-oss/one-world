const fs = require('fs');
const path = require('path');
const { databaseInfo, postgresDriverAvailable } = require('../backend/core/database');

const root = path.join(__dirname, '..');
const failures = [];
const warnings = [];
const checks = [];

function check(name, ok, detail) {
  checks.push({ name, ok, detail });
  if (!ok) failures.push(`${name}: ${detail}`);
}
function warn(name, condition, detail) {
  if (condition) warnings.push(`${name}: ${detail}`);
}

check('dockerfile', fs.existsSync(path.join(root, 'infra', 'Dockerfile')), 'Dockerfile present');
check('database_core', fs.existsSync(path.join(root, 'backend', 'core', 'database.js')), 'database layer present');
check('postgres_adapter', fs.existsSync(path.join(root, 'backend', 'core', 'postgres.js')), 'postgres adapter present');
check('migration_runner', fs.existsSync(path.join(root, 'scripts', 'database-migrate.js')), 'migration runner present');
check('backup_script', fs.existsSync(path.join(root, 'scripts', 'backup-production.sh')), 'backup script present');
check('restore_script', fs.existsSync(path.join(root, 'scripts', 'restore-production.sh')), 'restore script present');

const info = databaseInfo();
if (info.driver === 'postgres') {
  check('postgres_url', Boolean(process.env.DATABASE_URL), 'DATABASE_URL configured');
  check('postgres_driver', postgresDriverAvailable(), 'pg module installed');
  check('node_env', process.env.NODE_ENV === 'production', 'NODE_ENV=production');
} else {
  warn('json_mode', true, 'DATABASE_DRIVER=json; safe only for development/single-instance operation');
}

check('backup_dir', Boolean(process.env.BACKUP_DIR || './backups'), 'backup directory configured or defaulted');
check('env_protection', fs.existsSync(path.join(root, '.gitignore')) && fs.readFileSync(path.join(root, '.gitignore'), 'utf8').includes('.env'), '.env ignored');

console.log(JSON.stringify({
  status: failures.length ? 'FAIL' : 'PASS',
  driver: info.driver,
  productionCutoverReady: failures.length === 0 && info.driver === 'postgres',
  checks,
  warnings,
  failures
}, null, 2));
process.exit(failures.length ? 1 : 0);
