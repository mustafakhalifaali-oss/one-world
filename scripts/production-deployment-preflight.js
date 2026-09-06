const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const strict = process.argv.includes('--strict');
const checks = [];

function check(name, ok, detail) { checks.push({ name, ok, detail }); }
function exists(rel) { return fs.existsSync(path.join(root, rel)); }
function strong(v) { return typeof v === 'string' && v.length >= 24; }

check('dockerfile', exists('infra/Dockerfile'), 'production Dockerfile');
check('secure_compose', exists('infra/docker-compose.production.secure.yml'), 'secure production topology');
check('caddyfile', exists('infra/caddy/Caddyfile'), 'automatic HTTPS reverse proxy');
check('production_env_template', exists('.env.production.example'), 'production environment template');
check('backup_script', exists('scripts/backup-production.sh'), 'database backup script');
check('restore_script', exists('scripts/restore-production.sh'), 'database restore script');
check('database_cutover_gate', exists('backend/core/postgres-cutover-gate.js'), 'PostgreSQL cutover safety gate');

const domain = process.env.ONE_WORLD_DOMAIN || '';
const acmeEmail = process.env.ACME_EMAIL || '';
const pgPassword = process.env.POSTGRES_PASSWORD || '';
const databaseUrl = process.env.DATABASE_URL || '';

check('domain', !!domain && domain !== 'example.com', domain ? `domain=${domain}` : 'ONE_WORLD_DOMAIN not configured');
check('acme_email', !!acmeEmail && acmeEmail.includes('@'), acmeEmail ? 'configured' : 'ACME_EMAIL not configured');
check('postgres_password', strong(pgPassword), strict ? '24+ characters required' : 'not evaluated in non-strict mode');
check('database_url', !!databaseUrl && databaseUrl.startsWith('postgres'), databaseUrl ? 'postgres URL configured' : 'DATABASE_URL not configured');

const failures = checks.filter(x => !x.ok);
const result = {
  status: strict && failures.length ? 'BLOCKED' : 'PASS',
  strict,
  productionDeployReady: failures.length === 0,
  checkId: crypto.randomBytes(8).toString('hex'),
  checks,
  blockers: failures.map(x => x.name)
};
console.log(JSON.stringify(result, null, 2));
process.exit(strict && failures.length ? 1 : 0);
