const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const DATA_DIR = path.join(ROOT, 'database', 'data');
const MIGRATIONS_DIR = path.join(ROOT, 'database', 'migrations');

function configuredDriver() {
  return String(process.env.DATABASE_DRIVER || 'json').trim().toLowerCase();
}

function databaseInfo() {
  const driver = configuredDriver();
  const info = {
    driver,
    mode: driver === 'postgres' ? 'postgresql' : 'json',
    dataDir: DATA_DIR,
    migrationsDir: MIGRATIONS_DIR,
    configured: true,
    productionGrade: driver === 'postgres',
    runtimeReady: true
  };

  if (driver === 'postgres') {
    info.configured = Boolean(process.env.DATABASE_URL);
    info.runtimeReady = info.configured;
    if (!info.configured) info.reason = 'DATABASE_URL is required for postgres driver';
  } else if (driver !== 'json') {
    info.configured = false;
    info.runtimeReady = false;
    info.reason = `Unsupported DATABASE_DRIVER: ${driver}`;
  }

  return info;
}

function assertDatabaseConfig() {
  const info = databaseInfo();
  if (!info.runtimeReady) {
    const error = new Error(info.reason || 'Database configuration invalid');
    error.code = 'DATABASE_CONFIG_INVALID';
    throw error;
  }
  return info;
}

function listJsonCollections() {
  if (!fs.existsSync(DATA_DIR)) return [];
  return fs.readdirSync(DATA_DIR)
    .filter(name => name.endsWith('.json'))
    .sort()
    .map(name => name.slice(0, -5));
}

function listMigrations() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];
  return fs.readdirSync(MIGRATIONS_DIR)
    .filter(name => name.endsWith('.sql'))
    .sort();
}

function postgresDriverAvailable() {
  try {
    require('pg');
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  configuredDriver,
  databaseInfo,
  assertDatabaseConfig,
  listJsonCollections,
  listMigrations,
  postgresDriverAvailable
};
