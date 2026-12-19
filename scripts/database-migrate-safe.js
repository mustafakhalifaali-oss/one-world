'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const MIGRATIONS = path.join(ROOT, 'database', 'migrations');

function fail(code, details) {
  console.error(JSON.stringify({status:'BLOCKED', code, details:details || null}));
  process.exitCode = 2;
}

function verifyManifest() {
  const manifestPath = path.join(MIGRATIONS, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  if (manifest.engine !== 'postgresql' ||
      !Array.isArray(manifest.migrations) ||
      !manifest.migrations.length) {
    throw new Error('INVALID_MIGRATION_MANIFEST');
  }

  const diskFiles = fs.readdirSync(MIGRATIONS)
    .filter(name => /^\d+_.+\.sql$/.test(name))
    .sort();

  const entries = [...manifest.migrations].sort((a,b) =>
    a.file.localeCompare(b.file)
  );

  if (entries.length !== diskFiles.length) {
    throw new Error('MIGRATION_FILE_COUNT_MISMATCH');
  }

  const seen = new Set();

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];

    if (!entry || entry.file !== diskFiles[i] ||
        entry.id !== entry.file.replace(/\.sql$/, '') ||
        seen.has(entry.file) ||
        !/^[a-f0-9]{64}$/.test(entry.checksum || '')) {
      throw new Error('INVALID_MANIFEST_ENTRY');
    }

    seen.add(entry.file);

    const fullPath = path.join(MIGRATIONS, entry.file);
    const actual = crypto.createHash('sha256')
      .update(fs.readFileSync(fullPath))
      .digest('hex');

    if (actual !== entry.checksum) {
      throw new Error('MIGRATION_CHECKSUM_MISMATCH:' + entry.file);
    }
  }

  return {count: entries.length, files: diskFiles};
}

async function main() {
  let manifest;

  try {
    manifest = verifyManifest();
  } catch (error) {
    fail('MIGRATION_PREFLIGHT_FAILED', error.message);
    return;
  }

  const driver = String(process.env.DATABASE_DRIVER || 'json').toLowerCase();

  console.log(JSON.stringify({
    status: 'MIGRATION_PREFLIGHT_PASSED',
    migrationCount: manifest.count,
    driver,
    databaseUrlConfigured: Boolean(process.env.DATABASE_URL)
  }));

  if (driver !== 'postgres') {
    console.log(JSON.stringify({
      status: 'DATABASE_MIGRATION_NOT_RUN',
      reason: 'DATABASE_DRIVER_IS_NOT_POSTGRES',
      databaseChanged: false
    }));
    return;
  }

  if (!process.env.DATABASE_URL) {
    fail('DATABASE_URL_NOT_CONFIGURED');
    return;
  }

  if (process.env.OWM_ALLOW_DATABASE_MIGRATIONS !== 'YES') {
    console.log(JSON.stringify({
      status: 'MIGRATION_BLOCKED_APPROVAL_REQUIRED',
      requiredEnvironmentVariable: 'OWM_ALLOW_DATABASE_MIGRATIONS=YES',
      databaseChanged: false
    }));
    return;
  }

  let postgres;

  try {
    postgres = require(path.join(ROOT, 'backend/core/postgres'));
    await postgres.migrate({root: ROOT});

    console.log(JSON.stringify({
      status: 'POSTGRES_MIGRATIONS_COMPLETED'
    }));
  } catch (error) {
    console.error(JSON.stringify({
      status: 'POSTGRES_MIGRATION_FAILED',
      code: error.code || null,
      message: error.message
    }));
    process.exitCode = 1;
  } finally {
    if (postgres && typeof postgres.close === 'function') {
      await postgres.close().catch(() => {});
    }
  }
}

main().catch(error => {
  fail('UNEXPECTED_MIGRATION_ERROR', error.message);
});
