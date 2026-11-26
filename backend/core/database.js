'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const DATA_DIR = path.join(ROOT, 'database', 'data');
const MIGRATIONS_DIR = path.join(ROOT, 'database', 'migrations');

function configuredDriver() {
  return String(process.env.DATABASE_DRIVER || 'json')
    .trim()
    .toLowerCase();
}

function postgresDriverAvailable() {
  try {
    require.resolve('pg');
    return true;
  } catch {
    return false;
  }
}

function databaseInfo() {
  const driver = configuredDriver();
  const supported = driver === 'json' || driver === 'postgres';
  const driverAvailable = driver === 'json'
    ? true
    : driver === 'postgres'
      ? postgresDriverAvailable()
      : false;

  const hasDatabaseUrl = Boolean(
    String(process.env.DATABASE_URL || '').trim()
  );

  const configured = driver === 'json'
    ? true
    : driver === 'postgres'
      ? hasDatabaseUrl
      : false;

  // هذا فحص إعدادات محلي فقط، وليس اختبار اتصال فعلي.
  const runtimeReady = driver === 'json'
    ? true
    : false;

  const info = {
    driver,
    mode: driver === 'postgres' ? 'postgresql' : driver,
    dataDir: DATA_DIR,
    migrationsDir: MIGRATIONS_DIR,
    supported,
    configured,
    driverAvailable,
    connectionTested: false,
    runtimeReady,
    productionGrade: false
  };

  if (!supported) {
    info.reason = `Unsupported DATABASE_DRIVER: ${driver}`;
  } else if (driver === 'postgres' && !hasDatabaseUrl) {
    info.reason = 'DATABASE_URL is required for postgres driver';
  } else if (driver === 'postgres' && !driverAvailable) {
    info.reason = 'PostgreSQL package pg is not installed';
  } else if (driver === 'postgres') {
    info.reason = 'Connection has not been tested; use database health check';
  }

  return info;
}

function assertDatabaseConfig() {
  const info = databaseInfo();

  if (!info.supported || !info.configured || !info.driverAvailable) {
    const error = new Error(info.reason || 'DATABASE_CONFIGURATION_INVALID');
    error.code = 'DATABASE_CONFIGURATION_INVALID';
    error.databaseInfo = info;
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

module.exports = {
  configuredDriver,
  databaseInfo,
  assertDatabaseConfig,
  listJsonCollections,
  listMigrations,
  postgresDriverAvailable
};
