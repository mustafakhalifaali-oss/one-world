const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const failures = [];
const checks = [];

function check(name, ok, detail) {
  checks.push({ name, ok, detail });
  if (!ok) failures.push(`${name}: ${detail}`);
}

check('node_version', Number(process.versions.node.split('.')[0]) >= 18, process.version);
check('env_example', fs.existsSync(path.join(root, '.env.example')), '.env.example present');
check('gitignore_env', fs.readFileSync(path.join(root, '.gitignore'), 'utf8').includes('.env'), '.env ignored');
check('backup_script', fs.existsSync(path.join(root, 'scripts/backup-production.sh')), 'backup script present');
check('restore_script', fs.existsSync(path.join(root, 'scripts/restore-production.sh')), 'restore script present');
check('readiness_route', fs.existsSync(path.join(root, 'backend/routes/readiness.js')), 'readiness route present');
check('production_core', fs.existsSync(path.join(root, 'backend/core/production.js')), 'production runtime present');
check('api_contracts', fs.existsSync(path.join(root, 'backend/api/contracts.js')), 'API contract registry present');
check('api_v1_router', fs.existsSync(path.join(root, 'backend/routes/v1.js')), 'versioned API router present');
check('database_core', fs.existsSync(path.join(root, 'backend/core/database.js')), 'database capability layer present');
check('database_migration', fs.existsSync(path.join(root, 'database/migrations/001_initial.sql')), 'initial database migration present');
check('database_preflight', fs.existsSync(path.join(root, 'scripts/database-preflight.js')), 'database preflight present');

for (const dir of ['backend', 'scripts']) {
  const base = path.join(root, dir);
  function walk(folder) {
    for (const name of fs.readdirSync(folder)) {
      const full = path.join(folder, name);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) walk(full);
      else if (name.endsWith('.js')) {
        try {
          execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
        } catch (error) {
          failures.push(`syntax: ${path.relative(root, full)}`);
        }
      }
    }
  }
  walk(base);
}

check('syntax', !failures.some(x => x.startsWith('syntax:')), 'backend/scripts syntax sweep');

console.log(JSON.stringify({
  status: failures.length ? 'FAIL' : 'PASS',
  checks,
  failures
}, null, 2));

process.exit(failures.length ? 1 : 0);
