'use strict';

require('../backend/core/env');

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Client } = require('pg');

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'database', 'data');
const PROTECTED = new Set([
  'services',
  'service-options-v2',
  'service-options-v3-l6',
  'service-index-v5',
  'service-expansion-175',
  'service-readiness-v1'
]);

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function fail(code, message) {
  const error = new Error(message || code);
  error.code = code;
  throw error;
}
function parseArgs(args) {
  const apply = args.includes('--apply');
  const names = args.filter(arg => arg !== '--apply' && arg !== '--help');
  if (args.includes('--help')) {
    console.log('Usage: node scripts/repository-postgres-import-v2.js [--apply] collection-a collection-b ...');
    console.log('Default is dry-run. Apply requires DATABASE_DRIVER=postgres and OWM_ALLOW_JSON_IMPORT=YES.');
    process.exit(0);
  }
  if (!names.length) fail('COLLECTIONS_REQUIRED', 'Pass explicit collection names; automatic full-directory import is disabled.');
  for (const name of names) {
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(name)) fail('INVALID_COLLECTION_NAME', `Invalid collection name: ${name}`);
    if (PROTECTED.has(name)) fail('PROTECTED_CATALOG_COLLECTION', `Catalog/readiness collection is protected: ${name}`);
  }
  if (new Set(names).size !== names.length) fail('DUPLICATE_COLLECTION_ARGUMENT');
  return { apply, names };
}
function loadSources(names) {
  return names.map(name => {
    const file = path.join(DATA_DIR, `${name}.json`);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) fail('SOURCE_FILE_MISSING', `Missing JSON source: ${name}.json`);
    const raw = fs.readFileSync(file);
    let value;
    try { value = JSON.parse(raw.toString('utf8')); }
    catch (_) { fail('SOURCE_JSON_INVALID', `Invalid JSON source: ${name}.json`); }
    if (!Array.isArray(value)) fail('SOURCE_MUST_BE_ARRAY', `Only JSON arrays can be imported: ${name}.json`);
    return { name, file, raw, value, checksum: sha256(raw) };
  });
}
async function importOne(client, source) {
  await client.query('BEGIN');
  try {
    await client.query('SELECT pg_advisory_xact_lock($1, hashtext($2))', [741923, source.name]);
    const prior = await client.query(
      'SELECT source_sha256, item_count FROM one_world_json_import_ledger WHERE collection=$1',
      [source.name]
    );
    if (prior.rowCount) {
      const row = prior.rows[0];
      if (row.source_sha256 === source.checksum && Number(row.item_count) === source.value.length) {
        await client.query('COMMIT');
        return { collection: source.name, status: 'ALREADY_IMPORTED', count: source.value.length };
      }
      fail('IMPORT_SOURCE_CHANGED', `A prior import exists for ${source.name}; automatic replacement is forbidden.`);
    }

    const [state, records] = await Promise.all([
      client.query('SELECT item_count FROM one_world_collection_state_v2 WHERE collection=$1', [source.name]),
      client.query('SELECT COUNT(*)::bigint AS count FROM one_world_collection_records_v2 WHERE collection=$1', [source.name])
    ]);
    const storedCount = Number(records.rows[0].count);
    if (storedCount !== 0 || (state.rowCount && Number(state.rows[0].item_count) !== 0)) {
      fail('TARGET_COLLECTION_NOT_EMPTY', `Target collection ${source.name} already contains data; no overwrite was attempted.`);
    }

    for (let position = 0; position < source.value.length; position += 1) {
      const item = source.value[position];
      const payload = JSON.stringify(item);
      if (payload === undefined) fail('UNSERIALIZABLE_SOURCE_RECORD', `Record ${position} in ${source.name} is not JSON serializable.`);
      await client.query(
        `INSERT INTO one_world_collection_records_v2(collection,position,record_id,payload)
         VALUES($1,$2,$3,$4::jsonb)`,
        [source.name, position, item && item.id != null ? String(item.id) : null, payload]
      );
    }
    await client.query(
      `INSERT INTO one_world_collection_state_v2(collection,item_count,updated_at)
       VALUES($1,$2,NOW())
       ON CONFLICT(collection) DO UPDATE SET item_count=EXCLUDED.item_count,updated_at=NOW()`,
      [source.name, source.value.length]
    );
    await client.query(
      `INSERT INTO one_world_json_import_ledger(collection,source_sha256,item_count,importer_version)
       VALUES($1,$2,$3,'v2-safe-20261119')`,
      [source.name, source.checksum, source.value.length]
    );
    await client.query('COMMIT');
    return { collection: source.name, status: 'IMPORTED', count: source.value.length };
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  }
}

async function main() {
  const { apply, names } = parseArgs(process.argv.slice(2));
  const sources = loadSources(names);
  console.log(JSON.stringify({
    status: apply ? 'IMPORT_APPLY_REQUESTED' : 'DRY_RUN_ONLY',
    databaseDriver: String(process.env.DATABASE_DRIVER || 'json').toLowerCase(),
    collections: sources.map(s => ({ collection: s.name, count: s.value.length, sha256: s.checksum })),
    databaseChanged: false
  }, null, 2));

  if (!apply) return;
  if (String(process.env.DATABASE_DRIVER || '').toLowerCase() !== 'postgres') fail('POSTGRES_DRIVER_REQUIRED');
  if (!String(process.env.DATABASE_URL || '').trim()) fail('DATABASE_URL_REQUIRED');
  if (process.env.OWM_ALLOW_JSON_IMPORT !== 'YES') fail('IMPORT_APPROVAL_REQUIRED', 'Set OWM_ALLOW_JSON_IMPORT=YES only after backup and explicit approval.');

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    const migration = await client.query(
      "SELECT 1 FROM _one_world_migrations WHERE id='20261119_001_repository_v2_hardening'"
    );
    if (!migration.rowCount) fail('IMPORT_SCHEMA_MIGRATION_REQUIRED', 'Apply the reviewed migrations before importing.');
    const results = [];
    for (const source of sources) results.push(await importOne(client, source));
    console.log(JSON.stringify({ status: 'IMPORT_COMPLETED', results }, null, 2));
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch(error => {
  console.error(JSON.stringify({
    status: 'IMPORT_BLOCKED_OR_FAILED',
    code: error.code || 'IMPORT_ERROR',
    message: error.message,
    databaseChanged: error.code === 'IMPORT_SOURCE_CHANGED' || error.code === 'TARGET_COLLECTION_NOT_EMPTY' ? false : undefined
  }, null, 2));
  process.exitCode = 1;
});
