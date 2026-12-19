'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function sha256(file) {
  return crypto.createHash('sha256')
    .update(fs.readFileSync(file))
    .digest('hex');
}

function report(name, status, details = {}) {
  console.log(JSON.stringify({ check: name, status, ...details }));
}

let failures = 0;
let warnings = 0;

function check(name, condition, details = {}) {
  if (condition) report(name, 'PASS', details);
  else {
    failures++;
    report(name, 'FAIL', details);
  }
}

function warn(name, details = {}) {
  warnings++;
  report(name, 'WARNING', details);
}

function exists(relative) {
  return fs.existsSync(path.join(ROOT, relative));
}

function main() {
  const migrationDir = path.join(ROOT, 'database/migrations');
  const migrationFiles = fs.readdirSync(migrationDir)
    .filter(name => /^\d+_.+\.sql$/.test(name))
    .sort();

  check('MIGRATION_FILES_FOUND', migrationFiles.length > 0, {
    count: migrationFiles.length,
    files: migrationFiles
  });

  const migrationData = migrationFiles.map(filename => {
    const file = path.join(migrationDir, filename);
    return {
      id: filename.replace(/\.sql$/, ''),
      filename,
      checksum: sha256(file),
      bytes: fs.statSync(file).size
    };
  });

  check('MIGRATION_FILES_NONEMPTY',
    migrationData.every(item => item.bytes > 0));

  const manifestFile = path.join(migrationDir, 'manifest.json');

  if (!fs.existsSync(manifestFile)) {
    warn('MIGRATION_MANIFEST_MISSING');
  } else {
    try {
      const manifest = readJSON(manifestFile);
      const entries = Array.isArray(manifest.migrations)
        ? manifest.migrations : [];

      const manifestIds = entries.map(item =>
        String(item.id || '')
      ).sort();

      const diskIds = migrationData.map(item => item.id).sort();

      const idsMatch =
        JSON.stringify(manifestIds) === JSON.stringify(diskIds);

      const checksumsMatch = migrationData.every(item => {
        const entry = entries.find(x => x.id === item.id);
        return entry && entry.checksum === item.checksum;
      });

      check('MANIFEST_MIGRATION_IDS_MATCH', idsMatch, {
        manifestCount: entries.length,
        diskCount: migrationData.length
      });

      check('MANIFEST_CHECKSUMS_MATCH', checksumsMatch);
    } catch (error) {
      check('MANIFEST_VALID_JSON', false, {
        error: error.message
      });
    }
  }

  const seedFile = path.join(
    ROOT, 'database/data/service-readiness-v1.json'
  );

  if (fs.existsSync(seedFile)) {
    try {
      const seed = readJSON(seedFile);
      const services = Array.isArray(seed.services) ? seed.services : [];
      const ids = services.map(row => row.serviceId);
      const unique = new Set(ids);

      check('READINESS_SEED_COUNT', services.length === 620, {
        count: services.length
      });

      check('READINESS_SEED_UNIQUE_IDS',
        ids.length === unique.size && ids.every(Boolean), {
          total: ids.length,
          unique: unique.size
        });

      report('READINESS_SEED_SHA256', 'INFO', {
        checksum: sha256(seedFile)
      });
    } catch (error) {
      check('READINESS_SEED_VALID', false, {
        error: error.message
      });
    }
  } else {
    check('READINESS_SEED_EXISTS', false);
  }

  const v2File = path.join(
    migrationDir, '20261115_001_repository_v2.sql'
  );

  const paymentFile = path.join(
    migrationDir, '20261118_001_payment_webhook_idempotency.sql'
  );

  if (fs.existsSync(v2File) && fs.existsSync(paymentFile)) {
    const v2 = fs.readFileSync(v2File, 'utf8');
    const payment = fs.readFileSync(paymentFile, 'utf8');

    check('V2_SCHEMA_HAS_BIGINT_POSITION',
      /position\s+BIGINT/i.test(v2));

    check('V2_SCHEMA_HAS_UPDATED_AT',
      /updated_at\s+TIMESTAMPTZ/i.test(v2));

    const paymentPosition = payment.match(
      /position\s+(INTEGER|BIGINT)/i
    );

    const paymentCount = payment.match(
      /item_count\s+(INTEGER|BIGINT)/i
    );

    if (paymentPosition || paymentCount) {
      warn('V2_MIGRATION_SOURCE_DRIFT', {
        paymentPositionType: paymentPosition
          ? paymentPosition[1].toUpperCase() : 'NOT_DECLARED',
        paymentCountType: paymentCount
          ? paymentCount[1].toUpperCase() : 'NOT_DECLARED'
      });
    }
  }

  for (const file of [
    'backend/core/postgres.js',
    'backend/core/repository.js',
    'backend/core/postgres-cutover-gate.js',
    'scripts/database-migrate.js',
    'scripts/phase1-apply-migrations.js',
    'scripts/repository-postgres-import.js'
  ]) {
    check('SOURCE_FILE_' + file.replace(/[^a-z0-9]/gi, '_'),
      exists(file));
  }

  try {
    const pg = require('pg');
    check('PG_DRIVER_AVAILABLE', !!pg.Pool, {
      version: require('pg/package.json').version
    });
  } catch (_) {
    check('PG_DRIVER_AVAILABLE', false);
  }

  report('DATABASE_ENVIRONMENT', 'INFO', {
    driver: String(process.env.DATABASE_DRIVER || 'json')
      .trim().toLowerCase(),
    databaseUrl: process.env.DATABASE_URL ? 'SET' : 'NOT_SET',
    databaseChanged: false
  });

  report('AUDIT_SUMMARY', failures ? 'FAIL' : 'PASS', {
    failures,
    warnings,
    migrationCount: migrationData.length,
    databaseChanged: false
  });

  if (failures) process.exitCode = 1;
}

main();
