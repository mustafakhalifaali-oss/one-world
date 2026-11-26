'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const BACKEND = path.join(ROOT, 'backend');
const EXCLUDED_DIRS = new Set(['node_modules', '.git', 'reports']);
function jsFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) { if (!EXCLUDED_DIRS.has(entry.name)) jsFiles(path.join(dir, entry.name), out); }
    else if (entry.isFile() && entry.name.endsWith('.js')) out.push(path.join(dir, entry.name));
  }
  return out;
}
function configuredDriver() { return String(process.env.DATABASE_DRIVER || 'json').trim().toLowerCase(); }
function inspectConsumers() {
  const files = jsFiles(BACKEND); const directStore = []; const legacyReadWrite = []; const atomicMutate = [];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(BACKEND, file).split(path.sep).join('/');
    // repository.js is the sanctioned adapter boundary; only consumers outside it count.
    if (rel !== 'core/repository.js' && (/require\s*\(\s*['"][^'"]*core\/store['"]\s*\)/.test(text) || /require\s*\(\s*['"]\.\/store['"]\s*\)/.test(text))) directStore.push(rel);
    if (/await\s+write\s*\(/.test(text) && /await\s+read\s*\(/.test(text)) legacyReadWrite.push(rel);
    if (/await\s+mutate\s*\(/.test(text) || /await\s+transaction\s*\(/.test(text)) atomicMutate.push(rel);
  }
  return { scannedFiles: files.length, directStore, legacyReadWrite, atomicMutate };
}
function postgresCutoverStatus() {
  const driver = configuredDriver(); const scan = inspectConsumers();
  const storeReady = scan.directStore.length === 0;
  // Conservative by design: this is a candidate list, not AST proof that all
  // mutations were migrated. Do not approve cutover while candidates remain.
  const atomicReady = scan.legacyReadWrite.length === 0;
  const explicitApproval = String(process.env.POSTGRES_CUTOVER_APPROVED || '').toLowerCase() === 'true';
  const cutoverReady = driver === 'postgres' && storeReady && atomicReady && explicitApproval;
  const reasons = [];
  if (!storeReady) reasons.push('Direct store consumers remain outside the repository adapter.');
  if (!atomicReady) reasons.push('Potential read/write mutation candidates remain; each route requires semantic review and conversion.');
  if (!explicitApproval) reasons.push('POSTGRES_CUTOVER_APPROVED=true has not been explicitly set after validation.');
  return { driver, storeReady, atomicReady, cutoverReady, ...scan, reason: reasons.join(' ') };
}
function assertPostgresCutoverSafe() {
  const status = postgresCutoverStatus();
  if (status.driver === 'postgres' && !status.cutoverReady) {
    const error = new Error(status.reason || 'PostgreSQL cutover is not approved.');
    error.code = 'POSTGRES_CUTOVER_BLOCKED_DATA_ACCESS'; error.details = status; throw error;
  }
  return status;
}
module.exports = { postgresCutoverStatus, assertPostgresCutoverSafe, inspectConsumers };
