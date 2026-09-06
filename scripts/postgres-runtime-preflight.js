const { spawnSync } = require('child_process');

const failures = [];
const warnings = [];
const driver = String(process.env.DATABASE_DRIVER || 'json').trim().toLowerCase();
const url = String(process.env.DATABASE_URL || '').trim();

function commandExists(name) {
  const r = spawnSync(name, ['--version'], { stdio: 'ignore' });
  return r.status === 0;
}

if (driver === 'postgres') {
  if (!url) failures.push('DATABASE_URL is required when DATABASE_DRIVER=postgres');
  if (!url.includes('postgres')) failures.push('DATABASE_URL does not look like a PostgreSQL URL');
  if (!commandExists('psql')) warnings.push('psql CLI not found; API-level PostgreSQL checks still require node pg');
} else if (driver !== 'json') {
  failures.push(`unsupported DATABASE_DRIVER=${driver}`);
} else {
  warnings.push('DATABASE_DRIVER=json; PostgreSQL runtime is not active');
}

const result = {
  status: failures.length ? 'FAIL' : 'PASS',
  driver,
  runtimeConfigured: driver === 'postgres' && Boolean(url),
  checks: {
    databaseUrlConfigured: Boolean(url),
    psqlAvailable: commandExists('psql')
  },
  warnings,
  failures
};
console.log(JSON.stringify(result, null, 2));
if (failures.length) process.exit(1);
