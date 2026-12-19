const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const BACKEND = path.join(ROOT, 'backend');

const SYNC_STORE_CONSUMERS = [
  'routes/business.js', 'routes/commerce.js', 'routes/core.js',
  'routes/marketplace.js', 'routes/monetization.js', 'routes/product.js',
  'routes/provider.js', 'routes/travel.js', 'providers/commerce-orchestrator.js'
];

function configuredDriver() {
  return String(process.env.DATABASE_DRIVER || 'json').trim().toLowerCase();
}

function repositoryAsyncConsumers() {
  return SYNC_STORE_CONSUMERS.filter(rel => {
    const text = fs.readFileSync(path.join(BACKEND, rel), 'utf8');
    return /await\s+read\(/.test(text) || /await\s+write\(/.test(text);
  });
}

function postgresCutoverStatus() {
  const driver = configuredDriver();
  const directStore = SYNC_STORE_CONSUMERS.filter(rel => {
    const text = fs.readFileSync(path.join(BACKEND, rel), 'utf8');
    return /core\/store|\.\.\/core\/store|require\(['"]\.\/store/.test(text);
  });
  const asyncConsumers = repositoryAsyncConsumers();
  const storeReady = directStore.length === 0 && asyncConsumers.length === SYNC_STORE_CONSUMERS.length;
  return {
    driver,
    storeReady,
    cutoverReady: driver === 'postgres' && storeReady,
    directStoreConsumers: directStore,
    asyncRepositoryConsumers: asyncConsumers,
    expectedConsumers: SYNC_STORE_CONSUMERS.length,
    reason: driver === 'postgres' && !storeReady
      ? 'PostgreSQL cutover blocked until all data routes use the async repository boundary.'
      : null
  };
}

function assertPostgresCutoverSafe() {
  const status = postgresCutoverStatus();
  if (status.driver === 'postgres' && !status.storeReady) {
    const error = new Error(status.reason);
    error.code = 'POSTGRES_CUTOVER_BLOCKED_DATA_ACCESS';
    error.details = status;
    throw error;
  }
  return status;
}

module.exports = { postgresCutoverStatus, assertPostgresCutoverSafe, SYNC_STORE_CONSUMERS };
