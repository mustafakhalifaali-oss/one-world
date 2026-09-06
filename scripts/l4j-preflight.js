const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const failures = [];
const files = [
  'backend/api/contracts.js',
  'backend/routes/contracts.js',
  'backend/routes/v1.js',
  'backend/server.js',
  'scripts/phase16-l4j-api-contract-test.js'
];
for (const rel of files) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) { failures.push(`missing:${rel}`); continue; }
  try { execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' }); }
  catch { failures.push(`syntax:${rel}`); }
}
console.log(JSON.stringify({ status: failures.length ? 'FAIL' : 'PASS', failures }, null, 2));
process.exit(failures.length ? 1 : 0);
