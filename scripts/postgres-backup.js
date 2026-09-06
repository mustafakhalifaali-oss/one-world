const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const url = String(process.env.DATABASE_URL || '').trim();
if (!url) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}
if (typeof process.env.PGPASSWORD === 'string' && process.env.PGPASSWORD.length === 0) delete process.env.PGPASSWORD;
const outRoot = path.resolve(process.env.BACKUP_DIR || path.join('database', 'backups', 'postgres'));
fs.mkdirSync(outRoot, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const out = path.join(outRoot, `one-world-${stamp}.dump`);
const args = ['--format=custom', '--no-owner', '--no-privileges', '--file', out, url];
const r = spawnSync('pg_dump', args, { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status || 1);
console.log(JSON.stringify({ status: 'PASS', backupFile: out, bytes: fs.statSync(out).size }, null, 2));
