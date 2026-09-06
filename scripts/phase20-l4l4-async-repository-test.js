const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const files = [
  'backend/routes/business.js','backend/routes/commerce.js','backend/routes/core.js',
  'backend/routes/marketplace.js','backend/routes/monetization.js','backend/routes/product.js',
  'backend/routes/provider.js','backend/routes/travel.js','backend/providers/commerce-orchestrator.js'
];

const direct = [];
const missingAsync = [];
for (const rel of files) {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (/core\/store|\.\.\/core\/store/.test(text)) direct.push(rel);
  if (!/await\s+read\(/.test(text) && !/await\s+write\(/.test(text)) missingAsync.push(rel);
  execFileSync(process.execPath, ['--check', path.join(ROOT, rel)], { stdio: 'inherit' });
}

execFileSync(process.execPath, ['--check', path.join(ROOT, 'backend/core/repository.js')], { stdio: 'inherit' });
execFileSync(process.execPath, ['--check', path.join(ROOT, 'backend/core/postgres-cutover-gate.js')], { stdio: 'inherit' });

if (direct.length || missingAsync.length) {
  console.error(JSON.stringify({ status:'FAIL', directStoreConsumers:direct, missingAsyncRepository:missingAsync }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({
  status:'PASS',
  asyncRepositoryConsumers: files.length,
  directStoreConsumers: 0,
  driver: String(process.env.DATABASE_DRIVER || 'json').trim().toLowerCase()
}, null, 2));
