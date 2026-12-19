#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'database', 'data');
const MIGRATION_DIR = path.join(ROOT, 'database', 'migrations');
const ENV_FILE = path.join(ROOT, '.env');
const REPORT_DIR = path.join(ROOT, 'reports');
const BACKUP_ROOT = path.join(ROOT, 'backups');
require('../backend/core/env');
const TERMUX_PREFIX = process.env.PREFIX || '/data/data/com.termux/files/usr';
const SERVICE_DIR = path.join(TERMUX_PREFIX, 'var', 'service', 'one-world');
const API_BASE = `http://127.0.0.1:${process.env.PORT || 3000}`;

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = canonical(value[key]);
    return out;
  }
  return value;
}

function canonicalHash(value) {
  return sha256(Buffer.from(JSON.stringify(canonical(value)), 'utf8'));
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  fs.renameSync(temp, file);
  try { fs.chmodSync(file, 0o600); } catch (_) {}
}

function verifyManifest() {
  const file = path.join(MIGRATION_DIR, 'manifest.json');
  if (!fs.existsSync(file)) throw new Error('MIGRATION_MANIFEST_MISSING');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (manifest.engine !== 'postgresql' || !Array.isArray(manifest.migrations) || !manifest.migrations.length) {
    throw new Error('MIGRATION_MANIFEST_INVALID');
  }
  const disk = fs.readdirSync(MIGRATION_DIR).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
  const entries = [...manifest.migrations].sort((a, b) => a.file.localeCompare(b.file));
  if (entries.length !== disk.length) throw new Error('MIGRATION_FILE_COUNT_MISMATCH');
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (!entry || entry.file !== disk[i] || entry.id !== entry.file.replace(/\.sql$/, '') || !/^[a-f0-9]{64}$/.test(entry.checksum || '')) {
      throw new Error(`MIGRATION_MANIFEST_ENTRY_INVALID:${disk[i] || i}`);
    }
    const actual = sha256(fs.readFileSync(path.join(MIGRATION_DIR, entry.file)));
    if (actual !== entry.checksum) throw new Error(`MIGRATION_CHECKSUM_MISMATCH:${entry.file}`);
  }
  return { count: entries.length, files: disk };
}

function inspectSourceGate() {
  const gateFile = path.join(ROOT, 'backend', 'core', 'postgres-cutover-gate.js');
  if (!fs.existsSync(gateFile)) throw new Error('POSTGRES_CUTOVER_GATE_MISSING');
  const gate = require(gateFile);
  const scan = gate.inspectConsumers();
  if (scan.directStore.length) throw new Error(`DIRECT_STORE_CONSUMERS_REMAIN:${scan.directStore.join(',')}`);
  if (scan.legacyReadWrite.length) throw new Error(`LEGACY_READ_WRITE_CANDIDATES_REMAIN:${scan.legacyReadWrite.join(',')}`);
  return scan;
}

function loadJsonCollections() {
  if (!fs.existsSync(DATA_DIR)) throw new Error('JSON_DATA_DIRECTORY_MISSING');
  const names = fs.readdirSync(DATA_DIR).filter(name => name.endsWith('.json')).sort();
  const collections = [];
  const skipped = [];
  for (const filename of names) {
    const base = filename.slice(0, -5);
    if (!/^[A-Za-z0-9_-]{1,120}$/.test(base)) throw new Error(`INVALID_COLLECTION_FILENAME:${filename}`);
    const full = path.join(DATA_DIR, filename);
    const stat = fs.lstatSync(full);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`UNSAFE_DATA_FILE:${filename}`);
    const bytes = fs.readFileSync(full);
    let value;
    try { value = JSON.parse(bytes.toString('utf8')); }
    catch (error) { throw new Error(`INVALID_JSON:${filename}:${error.message}`); }
    if (!Array.isArray(value)) {
      skipped.push({ file: filename, reason: 'top-level JSON is not a collection array' });
      continue;
    }
    collections.push({ name: base, filename, bytes, rows: value, sourceSha256: sha256(bytes), canonicalSha256: canonicalHash(value) });
  }
  if (!collections.length) throw new Error('NO_JSON_COLLECTION_ARRAYS_FOUND');
  return { collections, skipped };
}

function validateWebhookEvents(collections) {
  const events = collections.find(x => x.name === 'payment_webhook_events');
  if (!events) return;
  const seen = new Set();
  for (const row of events.rows) {
    const provider = row && row.provider != null ? String(row.provider) : '';
    const eventId = row && row.eventId != null ? String(row.eventId) : '';
    if (!provider || !eventId) continue;
    const key = `${provider}\u0000${eventId}`;
    if (seen.has(key)) throw new Error('DUPLICATE_PAYMENT_WEBHOOK_PROVIDER_EVENT_ID');
    seen.add(key);
  }
}

function inspectServiceReadinessRegistry() {
  const file = path.join(DATA_DIR, 'service-readiness-v1.json');
  if (!fs.existsSync(file)) return { found: false, services: 0 };
  const bytes = fs.readFileSync(file);
  const registry = JSON.parse(bytes.toString('utf8'));
  if (!registry || !Array.isArray(registry.services)) throw new Error('SERVICE_READINESS_REGISTRY_INVALID');
  const seen = new Set();
  for (const row of registry.services) {
    const serviceId = row && row.serviceId != null ? String(row.serviceId).trim() : '';
    if (!serviceId) throw new Error('SERVICE_READINESS_SERVICE_ID_MISSING');
    if (seen.has(serviceId)) throw new Error(`DUPLICATE_SERVICE_READINESS_ID:${serviceId}`);
    seen.add(serviceId);
  }
  return { found: true, services: registry.services.length, sha256: sha256(bytes) };
}

function preflight() {
  const manifest = verifyManifest();
  const sourceGate = inspectSourceGate();
  const data = loadJsonCollections();
  validateWebhookEvents(data.collections);
  const serviceReadinessRegistry = inspectServiceReadinessRegistry();
  let pgAvailable = false;
  try { require.resolve('pg', { paths: [ROOT] }); pgAvailable = true; } catch (_) {}
  return {
    project: ROOT,
    node: process.version,
    migrationCount: manifest.count,
    migrationFiles: manifest.files,
    scannedBackendFiles: sourceGate.scannedFiles,
    directStoreConsumers: sourceGate.directStore.length,
    legacyReadWriteCandidates: sourceGate.legacyReadWrite.length,
    jsonCollections: data.collections.length,
    totalJsonRecords: data.collections.reduce((sum, x) => sum + x.rows.length, 0),
    emptyCollections: data.collections.filter(x => x.rows.length === 0).length,
    skippedNonArrayJson: data.skipped,
    serviceReadinessRegistry,
    pgDriverAvailable: pgAvailable,
    databaseUrlConfigured: Boolean(process.env.DATABASE_URL),
    migrationUrlConfigured: Boolean(process.env.DATABASE_MIGRATION_URL),
    currentDriver: String(process.env.DATABASE_DRIVER || 'json').trim().toLowerCase(),
    readyForStaging: pgAvailable && sourceGate.directStore.length === 0 && sourceGate.legacyReadWrite.length === 0
  };
}

function promptHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
      reject(new Error('DATABASE_URL_NOT_CONFIGURED: add it to .env before running --run'));
      return;
    }
    process.stdout.write(question);
    let value = '';
    const wasRaw = Boolean(process.stdin.isRaw);
    const finish = (error) => {
      process.stdin.removeListener('data', onData);
      try { process.stdin.setRawMode(wasRaw); } catch (_) {}
      process.stdin.pause();
      process.stdout.write('\n');
      if (error) reject(error); else resolve(value.trim());
    };
    const onData = buffer => {
      const input = String(buffer);
      for (const ch of input) {
        if (ch === '\u0003') return finish(new Error('CANCELLED'));
        if (ch === '\r' || ch === '\n') return finish();
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else if (ch >= ' ') value += ch;
      }
    };
    try { process.stdin.setRawMode(true); } catch (error) { finish(error); return; }
    process.stdin.resume();
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', onData);
  });
}

function validateDatabaseUrl(value) {
  let parsed;
  try { parsed = new URL(value); } catch (_) { throw new Error('DATABASE_URL_INVALID'); }
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !parsed.hostname) throw new Error('DATABASE_URL_INVALID');
  if (/\s/.test(value) || /[\r\n]/.test(value)) throw new Error('DATABASE_URL_CONTAINS_WHITESPACE');
  return parsed;
}

function sslForHost(parsed) {
  const host = parsed.hostname.toLowerCase();
  return !(host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]');
}

function makeBackup() {
  const stamp = new Date().toISOString().replace(/[-:.]/g, '').replace('T', '-').replace('Z', 'Z');
  const dir = path.join(BACKUP_ROOT, `owm-postgres-cutover-${stamp}`);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.chmodSync(dir, 0o700);
  const dataBackup = path.join(dir, 'database', 'data');
  fs.mkdirSync(path.dirname(dataBackup), { recursive: true, mode: 0o700 });
  fs.cpSync(DATA_DIR, dataBackup, { recursive: true, errorOnExist: true });
  if (fs.existsSync(ENV_FILE)) {
    fs.copyFileSync(ENV_FILE, path.join(dir, '.env.before'));
    fs.chmodSync(path.join(dir, '.env.before'), 0o600);
  }
  const fileSummary = fs.readdirSync(DATA_DIR).filter(x => x.endsWith('.json')).sort().map(filename => {
    const bytes = fs.readFileSync(path.join(DATA_DIR, filename));
    return { file: filename, bytes: bytes.length, sha256: sha256(bytes) };
  });
  writeJson(path.join(dir, 'backup-manifest.json'), {
    createdAt: new Date().toISOString(),
    project: ROOT,
    jsonFiles: fileSummary,
    databaseDriverBefore: String(process.env.DATABASE_DRIVER || 'json').trim().toLowerCase()
  });
  return dir;
}

function envWithValues(original, values) {
  const lines = original ? original.split(/\r?\n/) : [];
  const replacements = new Map(Object.entries(values));
  const out = [];
  const written = new Set();
  for (const line of lines) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (match && replacements.has(match[1])) {
      if (!written.has(match[1])) {
        out.push(`${match[1]}=${replacements.get(match[1])}`);
        written.add(match[1]);
      }
    } else out.push(line);
  }
  for (const [key, value] of replacements) {
    if (!written.has(key)) out.push(`${key}=${value}`);
  }
  return `${out.join('\n').replace(/\n+$/, '')}\n`;
}

function atomicWriteEnv(values) {
  const original = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8') : '';
  const next = envWithValues(original, values);
  const temp = `${ENV_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(temp, next, { mode: 0o600 });
  fs.chmodSync(temp, 0o600);
  fs.renameSync(temp, ENV_FILE);
  fs.chmodSync(ENV_FILE, 0o600);
  return { existed: fs.existsSync(ENV_FILE), original };
}

function restoreEnv(snapshot) {
  if (snapshot.existedBefore) {
    const temp = `${ENV_FILE}.${process.pid}.rollback`;
    fs.writeFileSync(temp, snapshot.original, { mode: 0o600 });
    fs.chmodSync(temp, 0o600);
    fs.renameSync(temp, ENV_FILE);
  } else {
    try { fs.unlinkSync(ENV_FILE); } catch (_) {}
  }
}

function findSv() {
  const candidates = [process.env.PREFIX && path.join(process.env.PREFIX, 'bin', 'sv'), '/data/data/com.termux/files/usr/bin/sv', 'sv'];
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (candidate === 'sv') {
      const result = spawnSync('sh', ['-lc', 'command -v sv'], { encoding: 'utf8' });
      if (result.status === 0 && result.stdout.trim()) return result.stdout.trim();
    } else if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function runSv(action) {
  const sv = findSv();
  if (!sv || !SERVICE_DIR || !fs.existsSync(SERVICE_DIR)) return { available: false, status: 'SERVICE_SUPERVISOR_NOT_FOUND' };
  const result = spawnSync(sv, [action, SERVICE_DIR], { encoding: 'utf8', timeout: 15000 });
  if (result.error || result.status !== 0) {
    return { available: true, ok: false, error: result.error ? result.error.message : (result.stderr || result.stdout || `sv_exit_${result.status}`).trim() };
  }
  return { available: true, ok: true, output: (result.stdout || result.stderr || '').trim() };
}

function serviceState() {
  const sv = findSv();
  if (!sv || !SERVICE_DIR || !fs.existsSync(SERVICE_DIR)) return 'unavailable';
  const result = spawnSync(sv, ['status', SERVICE_DIR], { encoding: 'utf8', timeout: 5000 });
  const output = `${result.stdout || ''} ${result.stderr || ''}`.trim();
  if (/\brun:/.test(output)) return 'run';
  if (/\bdown:/.test(output)) return 'down';
  return 'unknown';
}

async function waitForServiceState(expected, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let last = 'unknown';
  while (Date.now() < deadline) {
    last = serviceState();
    if (last === expected) return last;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error(`SERVICE_STATE_TIMEOUT:expected_${expected}_actual_${last}`);
}

async function waitForPostgresHealth() {
  const deadline = Date.now() + 25000;
  let last = null;
  while (Date.now() < deadline) {
    try {
      const dbResponse = await fetch(`${API_BASE}/api/database/status`, { signal: AbortSignal.timeout(3500) });
      const dbBody = await dbResponse.json().catch(() => null);
      const healthResponse = await fetch(`${API_BASE}/api/v1/health`, { signal: AbortSignal.timeout(3500) });
      const healthBody = await healthResponse.json().catch(() => null);
      last = { databaseHttp: dbResponse.status, database: dbBody?.database || null, healthHttp: healthResponse.status, health: healthBody };
      if (dbResponse.status === 200 && dbBody?.database?.driver === 'postgres' && dbBody?.database?.runtimeReady === true && healthResponse.status === 200 && healthBody?.services === 620) return last;
    } catch (error) {
      last = { error: error.message };
    }
    await new Promise(resolve => setTimeout(resolve, 700));
  }
  throw new Error(`POSTGRES_RUNTIME_HEALTH_FAILED:${JSON.stringify(last)}`);
}

async function smokeApi() {
  const checks = [
    ['/api/v1/health', 200],
    ['/api/database/status', 200],
    ['/api/services', 200],
    ['/api/business/plans', 200],
    ['/api/payments/status', 200],
    ['/api/marketplace/search?limit=5', 200],
    ['/api/me', 401],
    ['/api/business/profile', 401]
  ];
  const results = [];
  for (const [pathname, expected] of checks) {
    const response = await fetch(`${API_BASE}${pathname}`, { signal: AbortSignal.timeout(8000) });
    const body = await response.text();
    const ok = response.status === expected;
    results.push({ path: pathname, expected, actual: response.status, ok, responseBytes: body.length });
    if (!ok) throw new Error(`API_SMOKE_FAILED:${pathname}:expected_${expected}_got_${response.status}`);
    if (pathname === '/api/database/status') {
      const data = JSON.parse(body);
      if (data?.database?.driver !== 'postgres' || data?.database?.runtimeReady !== true) throw new Error('DATABASE_STATUS_DID_NOT_CONFIRM_POSTGRES');
    }
    if (pathname === '/api/v1/health') {
      const data = JSON.parse(body);
      if (data?.services !== 620) throw new Error(`SERVICE_CATALOG_COUNT_CHANGED:${data?.services}`);
    }
  }
  return results;
}

async function importCollections(pool, collections) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock($1, $2)', [741923, 2]);
    await client.query(`CREATE TABLE IF NOT EXISTS owm_json_import_ledger (
      collection TEXT PRIMARY KEY,
      source_file TEXT NOT NULL,
      source_sha256 TEXT NOT NULL,
      canonical_sha256 TEXT NOT NULL,
      item_count BIGINT NOT NULL CHECK (item_count >= 0),
      imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);

    const ledger = (await client.query('SELECT collection, source_sha256, canonical_sha256, item_count FROM owm_json_import_ledger ORDER BY collection')).rows;
    const stateCount = Number((await client.query('SELECT COUNT(*)::bigint AS count FROM one_world_collection_state_v2')).rows[0].count);
    const recordCount = Number((await client.query('SELECT COUNT(*)::bigint AS count FROM one_world_collection_records_v2')).rows[0].count);
    const legacyTableNames = [
      'one_world_collection_records', 'users', 'sessions', 'providers', 'businesses',
      'business_listings', 'requests', 'orders', 'saved', 'notifications',
      'business_plans', 'business_subscriptions', 'leads', 'invoices',
      'commission_rules', 'revenue_records', 'payouts', 'platform_meta'
    ];
    const legacyTableCounts = [];
    for (const table of legacyTableNames) {
      const count = Number((await client.query(`SELECT COUNT(*)::bigint AS count FROM ${table}`)).rows[0].count);
      if (count > 0) legacyTableCounts.push({ table, count });
    }
    if (legacyTableCounts.length) {
      throw new Error(`LEGACY_POSTGRES_TABLES_CONTAIN_DATA:${JSON.stringify(legacyTableCounts)}`);
    }

    if (ledger.length) {
      if (ledger.length !== collections.length) throw new Error('IMPORT_LEDGER_COLLECTION_SET_MISMATCH');
      const map = new Map(ledger.map(row => [row.collection, row]));
      for (const item of collections) {
        const row = map.get(item.name);
        if (!row || row.source_sha256 !== item.sourceSha256 || row.canonical_sha256 !== item.canonicalSha256 || Number(row.item_count) !== item.rows.length) {
          throw new Error(`IMPORT_SOURCE_CHANGED_AFTER_PRIOR_IMPORT:${item.name}`);
        }
      }
      if (stateCount !== collections.length) throw new Error('IMPORT_LEDGER_STATE_COUNT_MISMATCH');
      await client.query('COMMIT');
      return { mode: 'already_imported', collections: collections.length, records: recordCount };
    }

    if (stateCount !== 0 || recordCount !== 0) throw new Error('POSTGRES_REPOSITORY_NOT_EMPTY; refusing to overwrite or merge existing collections');

    for (const item of collections) {
      const batchSize = 250;
      for (let start = 0; start < item.rows.length; start += batchSize) {
        const batch = item.rows.slice(start, start + batchSize);
        const values = [];
        const parameters = [];
        for (let i = 0; i < batch.length; i += 1) {
          const row = batch[i];
          const base = parameters.length;
          parameters.push(item.name, start + i, row && row.id != null ? String(row.id) : null, JSON.stringify(row));
          values.push(`($${base + 1},$${base + 2},$${base + 3},$${base + 4}::jsonb)`);
        }
        await client.query(
          `INSERT INTO one_world_collection_records_v2(collection,position,record_id,payload) VALUES ${values.join(',')}`,
          parameters
        );
      }
      await client.query(
        'INSERT INTO one_world_collection_state_v2(collection,item_count,updated_at) VALUES($1,$2,NOW())',
        [item.name, item.rows.length]
      );
      await client.query(
        `INSERT INTO owm_json_import_ledger(collection,source_file,source_sha256,canonical_sha256,item_count)
         VALUES($1,$2,$3,$4,$5)`,
        [item.name, item.filename, item.sourceSha256, item.canonicalSha256, item.rows.length]
      );
    }
    await client.query('COMMIT');
    return { mode: 'imported', collections: collections.length, records: collections.reduce((sum, item) => sum + item.rows.length, 0) };
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

async function seedServiceReadiness(pool) {
  const registryFile = path.join(DATA_DIR, 'service-readiness-v1.json');
  if (!fs.existsSync(registryFile)) return { status: 'NOT_PRESENT', seeded: 0 };
  const registry = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
  if (!registry || !Array.isArray(registry.services)) throw new Error('SERVICE_READINESS_REGISTRY_INVALID');
  const migrationId = '20261103_001_service_readiness';
  const migrationFile = path.join(MIGRATION_DIR, `${migrationId}.sql`);
  const migrationSql = fs.readFileSync(migrationFile, 'utf8');
  const migrationChecksum = sha256(Buffer.from(migrationSql, 'utf8'));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`CREATE TABLE IF NOT EXISTS owm_schema_migrations (
      id TEXT PRIMARY KEY,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const prior = await client.query('SELECT checksum FROM owm_schema_migrations WHERE id=$1', [migrationId]);
    const countBefore = Number((await client.query('SELECT COUNT(*)::bigint AS count FROM owm_service_readiness')).rows[0].count);
    if (prior.rows.length) {
      if (prior.rows[0].checksum !== migrationChecksum) throw new Error('SERVICE_READINESS_MIGRATION_CHECKSUM_MISMATCH');
      if (countBefore !== registry.services.length) throw new Error(`SERVICE_READINESS_SEED_COUNT_MISMATCH:expected_${registry.services.length}_actual_${countBefore}`);
      await client.query('COMMIT');
      return { status: 'ALREADY_APPLIED', seeded: countBefore, sourceServices: registry.services.length };
    }
    if (countBefore !== 0) throw new Error(`SERVICE_READINESS_DATA_WITHOUT_LEDGER:actual_${countBefore}`);

    // Idempotent additive SQL: the main migration runner may have created this table already.
    await client.query(migrationSql);
    const stageValues = new Set(['CATALOG_ONLY','DISCOVERABLE','EXTERNAL_LINK','VERIFIED_PROVIDER','CONTACTABLE','REQUEST_ENABLED','BOOKABLE','TRANSACTABLE','COMPLETED']);
    const globalValues = new Set(['UNVERIFIED','PARTIALLY_VERIFIED','VERIFIED','NOT_AVAILABLE']);
    const verificationValues = new Set(['UNVERIFIED','PENDING_REVIEW','VERIFIED','EXPIRED']);
    for (const row of registry.services) {
      const stage = stageValues.has(row.operationalStage) ? row.operationalStage : 'CATALOG_ONLY';
      const globalState = globalValues.has(row.globalAvailabilityState) ? row.globalAvailabilityState : 'UNVERIFIED';
      const verification = verificationValues.has(row.verificationState) ? row.verificationState : 'UNVERIFIED';
      await client.query(
        `INSERT INTO owm_service_readiness
         (service_id,lifecycle_stage,global_availability_state,provenance,country_readiness,verification_state)
         VALUES ($1,$2,$3,$4::jsonb,$5::jsonb,$6)
         ON CONFLICT (service_id) DO NOTHING`,
        [String(row.serviceId).trim(), stage, globalState, JSON.stringify(row.provenance || {}), JSON.stringify(row.countryReadiness || []), verification]
      );
    }
    const countAfter = Number((await client.query('SELECT COUNT(*)::bigint AS count FROM owm_service_readiness')).rows[0].count);
    if (countAfter !== registry.services.length) throw new Error(`SERVICE_READINESS_SEED_COUNT_MISMATCH:expected_${registry.services.length}_actual_${countAfter}`);
    await client.query('INSERT INTO owm_schema_migrations (id,checksum) VALUES ($1,$2)', [migrationId, migrationChecksum]);
    await client.query('COMMIT');
    return { status: 'SEEDED', seeded: countAfter, sourceServices: registry.services.length };
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

async function verifyImportedData(pool, collections) {
  const client = await pool.connect();
  try {
    const results = [];
    for (const item of collections) {
      const state = await client.query('SELECT item_count FROM one_world_collection_state_v2 WHERE collection=$1', [item.name]);
      if (state.rows.length !== 1 || Number(state.rows[0].item_count) !== item.rows.length) throw new Error(`POSTGRES_COLLECTION_COUNT_MISMATCH:${item.name}`);
      const records = await client.query('SELECT position,payload FROM one_world_collection_records_v2 WHERE collection=$1 ORDER BY position ASC', [item.name]);
      if (records.rows.length !== item.rows.length) throw new Error(`POSTGRES_COLLECTION_RECORD_COUNT_MISMATCH:${item.name}`);
      for (let i = 0; i < records.rows.length; i += 1) {
        if (Number(records.rows[i].position) !== i) throw new Error(`POSTGRES_COLLECTION_POSITION_GAP:${item.name}:${i}`);
      }
      const dbHash = canonicalHash(records.rows.map(row => row.payload));
      if (dbHash !== item.canonicalSha256) throw new Error(`POSTGRES_COLLECTION_CONTENT_MISMATCH:${item.name}`);
      results.push({ collection: item.name, records: records.rows.length, parity: true });
    }
    const ledgerRows = Number((await client.query('SELECT COUNT(*)::bigint AS count FROM owm_json_import_ledger')).rows[0].count);
    if (ledgerRows !== collections.length) throw new Error('POSTGRES_IMPORT_LEDGER_COUNT_MISMATCH');
    return results;
  } finally {
    client.release();
  }
}

async function run() {
  const report = { startedAt: new Date().toISOString(), stage: 'preflight' };
  let backupDir = null;
  let pool = null;
  let envSnapshot = null;
  let serviceWasDown = false;
  try {
    const pre = preflight();
    report.preflight = pre;
    if (!pre.readyForStaging) throw new Error('POSTGRES_SOURCE_PREFLIGHT_BLOCKED');

    let databaseUrl = String(process.env.DATABASE_URL || '').trim();
    if (!databaseUrl) databaseUrl = await promptHidden('PostgreSQL connection URL (hidden input; will not be printed): ');
    const parsed = validateDatabaseUrl(databaseUrl);
    let migrationUrl = String(process.env.DATABASE_MIGRATION_URL || '').trim();
    if (!migrationUrl) {
      migrationUrl = await promptHidden('Direct PostgreSQL migration URL (press Enter to reuse runtime URL; hidden): ').catch(error => {
        if (error.message === 'DATABASE_URL_NOT_CONFIGURED') return '';
        throw error;
      });
    }
    if (!migrationUrl) migrationUrl = databaseUrl;
    if (/pooler/i.test(parsed.hostname) && migrationUrl === databaseUrl) {
      throw new Error('DIRECT_MIGRATION_URL_REQUIRED_FOR_POOLED_RUNTIME_ENDPOINT');
    }
    const migrationParsed = validateDatabaseUrl(migrationUrl);
    if (/pooler/i.test(migrationParsed.hostname)) {
      throw new Error('MIGRATION_ENDPOINT_MUST_BE_DIRECT_NOT_POOLER');
    }
    const runtimeSsl = process.env.DATABASE_SSL
      ? String(process.env.DATABASE_SSL).toLowerCase() === 'true'
      : sslForHost(parsed);
    const migrationSsl = process.env.DATABASE_MIGRATION_SSL
      ? String(process.env.DATABASE_MIGRATION_SSL).toLowerCase() === 'true'
      : sslForHost(migrationParsed);

    process.env.DATABASE_URL = databaseUrl;
    process.env.DATABASE_MIGRATION_URL = migrationUrl;
    process.env.DATABASE_SSL = String(runtimeSsl);
    process.env.DATABASE_MIGRATION_SSL = String(migrationSsl);
    if (!process.env.DATABASE_SSL_REJECT_UNAUTHORIZED) process.env.DATABASE_SSL_REJECT_UNAUTHORIZED = 'true';

    const { Pool } = require('pg');
    pool = new Pool({
      connectionString: databaseUrl,
      ssl: runtimeSsl ? { rejectUnauthorized: String(process.env.DATABASE_SSL_REJECT_UNAUTHORIZED).toLowerCase() !== 'false' } : undefined,
      max: 3,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 10000
    });
    const runtimeIdentityResult = await pool.query('SELECT current_database() AS database, current_user AS user');
    const runtimeIdentity = runtimeIdentityResult.rows[0] || {};
    if (migrationUrl !== databaseUrl) {
      const migrationPool = new Pool({
        connectionString: migrationUrl,
        ssl: migrationSsl ? { rejectUnauthorized: String(process.env.DATABASE_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false' } : undefined,
        max: 1,
        connectionTimeoutMillis: 10000,
        idleTimeoutMillis: 5000
      });
      try {
        const migrationIdentityResult = await migrationPool.query('SELECT current_database() AS database, current_user AS user');
        const migrationIdentity = migrationIdentityResult.rows[0] || {};
        if (runtimeIdentity.database !== migrationIdentity.database || runtimeIdentity.user !== migrationIdentity.user) {
          throw new Error('RUNTIME_AND_MIGRATION_ENDPOINT_IDENTITY_MISMATCH');
        }
      } finally { await migrationPool.end(); }
    }
    report.databaseIdentity = { database: runtimeIdentity.database, user: runtimeIdentity.user };
    report.stage = 'connection_verified';

    // Stop the JSON writer before taking the backup or snapshot so no writes
    // can land in the source after the PostgreSQL import snapshot is taken.
    report.stage = 'quiesce_json_service';
    const down = runSv('down');
    if (!down.available || (!down.ok && serviceState() !== 'down')) throw new Error(`SERVICE_STOP_FAILED:${down.error || down.status}`);
    serviceWasDown = true;
    await waitForServiceState('down');

    const frozenData = loadJsonCollections();
    validateWebhookEvents(frozenData.collections);
    backupDir = makeBackup();
    report.backupDirectory = backupDir;
    report.frozenJsonCollections = frozenData.collections.length;
    report.frozenJsonRecords = frozenData.collections.reduce((sum, x) => sum + x.rows.length, 0);
    report.skippedNonArrayJson = frozenData.skipped;
    report.serviceReadinessRegistry = inspectServiceReadinessRegistry();

    report.stage = 'schema_migrations';
    const postgresModule = require('../backend/core/postgres');
    let migrationResult;
    try {
      migrationResult = await postgresModule.migrate({ root: ROOT });
    } finally {
      await postgresModule.close().catch(() => {});
    }
    report.migrations = migrationResult;

    report.stage = 'service_readiness_seed';
    report.serviceReadinessSeed = await seedServiceReadiness(pool);

    report.stage = 'json_import';
    report.import = await importCollections(pool, frozenData.collections);

    report.stage = 'data_parity';
    report.parity = await verifyImportedData(pool, frozenData.collections);
    await pool.end();
    pool = null;

    // Re-evaluate the source gate under the approved PostgreSQL runtime settings.
    process.env.DATABASE_DRIVER = 'postgres';
    process.env.POSTGRES_CUTOVER_APPROVED = 'true';
    const gate = require('../backend/core/postgres-cutover-gate');
    const gateStatus = gate.postgresCutoverStatus();
    report.cutoverGate = gateStatus;
    if (!gateStatus.cutoverReady) throw new Error(`POSTGRES_CUTOVER_GATE_BLOCKED:${gateStatus.reason}`);

    report.stage = 'activate_postgres';

    const priorEnv = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8') : '';
    envSnapshot = { existedBefore: fs.existsSync(ENV_FILE), original: priorEnv };
    atomicWriteEnv({
      DATABASE_DRIVER: 'postgres',
      DATABASE_URL: databaseUrl,
      DATABASE_MIGRATION_URL: migrationUrl,
      DATABASE_SSL: String(runtimeSsl),
      DATABASE_MIGRATION_SSL: String(migrationSsl),
      DATABASE_SSL_REJECT_UNAUTHORIZED: String(process.env.DATABASE_SSL_REJECT_UNAUTHORIZED).toLowerCase() !== 'false' ? 'true' : 'false',
      POSTGRES_CUTOVER_APPROVED: 'true'
    });

    if (serviceWasDown) {
      const up = runSv('up');
      if (!up.available || !up.ok) throw new Error(`SERVICE_START_FAILED:${up.error || up.status}`);
      await waitForServiceState('run');
      serviceWasDown = false;
    }

    report.stage = 'runtime_verification';
    report.runtime = await waitForPostgresHealth();
    report.apiSmoke = await smokeApi();
    // Never mark cutover successful when the smoke suite is empty or reports failures.
    const apiSmokeFailures = !Array.isArray(report.apiSmoke) || report.apiSmoke.length === 0
      ? ['API smoke suite returned no checks or an invalid result']
      : report.apiSmoke.filter((item) => {
          if (item === false) return true;
          if (typeof item === 'string') return /^(FAIL|FAILED|ERROR|TIMEOUT)\b/i.test(item.trim());
          if (!item || typeof item !== 'object') return false;
          if (['ok', 'passed', 'success', 'result'].some((key) => item[key] === false)) return true;
          if (item.error) return true;
          const actual = item.statusCode ?? item.httpStatus ?? item.response?.status;
          const expected = item.expectedStatus ?? item.expectedStatusCode;
          if (Number.isFinite(actual) && Number.isFinite(expected)) return actual !== expected;
          if (Number.isFinite(actual)) return actual >= 500;
          return typeof item.status === 'string' && /^(fail|failed|error|timeout)$/i.test(item.status.trim());
        });
    if (apiSmokeFailures.length) {
      const smokeError = new Error('Post-cutover API smoke validation failed; refusing success status.');
      smokeError.code = 'POSTGRES_CUTOVER_API_SMOKE_FAILED';
      smokeError.details = apiSmokeFailures.slice(0, 10);
      throw smokeError;
    }
    report.stage = 'completed';
    report.completedAt = new Date().toISOString();
    report.status = 'POSTGRES_CUTOVER_SUCCESS';
    fs.mkdirSync(REPORT_DIR, { recursive: true });
    writeJson(path.join(REPORT_DIR, 'postgres-cutover-latest.json'), report);
    console.log(JSON.stringify({
      status: report.status,
      driver: 'postgres',
      migrationsApplied: migrationResult.applied || [],
      importedCollections: report.import.collections,
      importedRecords: report.import.records,
      serviceReadinessSeed: report.serviceReadinessSeed,
      parityChecksPassed: report.parity.length,
      apiSmokeChecks: report.apiSmoke.length,
      apiSmokeFailures: 0,
      serviceCatalogCount: 620,
      backupDirectory: backupDir,
      report: path.join(REPORT_DIR, 'postgres-cutover-latest.json')
    }, null, 2));
  } catch (error) {
    report.status = 'POSTGRES_CUTOVER_FAILED';
    report.error = error && error.message ? error.message : String(error);
    report.failedAt = new Date().toISOString();

    try {
      if (envSnapshot) restoreEnv(envSnapshot);
      if (serviceWasDown) {
        const restored = runSv('up');
        if (restored.ok) await waitForServiceState('run');
        serviceWasDown = false;
        report.environmentRollback = restored.ok
          ? 'ORIGINAL_CONFIG_RESTORED_AND_SERVICE_RESTARTED'
          : `CONFIG_RESTORED_SERVICE_START_FAILED:${restored.error || restored.status}`;
      } else if (envSnapshot) {
        const restarted = runSv('restart');
        if (restarted.ok) await waitForServiceState('run');
        report.environmentRollback = restarted.ok
          ? 'ORIGINAL_CONFIG_RESTORED_AND_SERVICE_RESTARTED'
          : 'CONFIG_RESTORED_SERVICE_RESTART_REQUIRED';
      } else {
        report.environmentRollback = 'NOT_REQUIRED';
      }
    } catch (rollbackError) {
      report.environmentRollback = `FAILED:${rollbackError.message}`;
    }
    try {
      fs.mkdirSync(REPORT_DIR, { recursive: true });
      writeJson(path.join(REPORT_DIR, 'postgres-cutover-latest.json'), report);
    } catch (_) {}
    console.error(JSON.stringify({
      status: report.status,
      stage: report.stage,
      error: report.error,
      environmentRollback: report.environmentRollback || 'NOT_NEEDED',
      backupDirectory: backupDir,
      report: path.join(REPORT_DIR, 'postgres-cutover-latest.json'),
      note: 'The JSON source files were not modified or deleted. PostgreSQL schema migrations already committed before an import error may remain additive; DATABASE_DRIVER remains/restores JSON unless activation completed.'
    }, null, 2));
    process.exitCode = 1;
  } finally {
    if (pool) await pool.end().catch(() => {});
  }
}

if (process.argv.includes('--preflight')) {
  try {
    console.log(JSON.stringify({ status: 'PREFLIGHT', ...preflight() }, null, 2));
  } catch (error) {
    console.error(JSON.stringify({ status: 'PREFLIGHT_BLOCKED', error: error.message }, null, 2));
    process.exitCode = 1;
  }
} else if (process.argv.includes('--run')) {
  run().catch(error => {
    console.error(JSON.stringify({ status: 'FATAL', error: error.message }, null, 2));
    process.exitCode = 1;
  });
} else {
  console.log('Usage: node scripts/postgres-cutover.js --preflight | --run');
  process.exitCode = 2;
}
