const fs = require('fs');
const path = require('path');
const { getPool, migrate } = require('../backend/core/postgres');
const { listJsonCollections } = require('../backend/core/database');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'database', 'data');

async function ensureTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS one_world_collection_records (
      collection TEXT NOT NULL,
      id TEXT NOT NULL,
      payload JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (collection, id)
    )
  `);
  await client.query('CREATE INDEX IF NOT EXISTS idx_ow_records_collection ON one_world_collection_records(collection)');
}

async function run() {
  if (String(process.env.DATABASE_DRIVER || '').trim().toLowerCase() !== 'postgres') {
    throw new Error('Set DATABASE_DRIVER=postgres before running repository-postgres-import.js');
  }
  await migrate({ root: ROOT });
  const pool = getPool();
  const client = await pool.connect();
  const counts = {};
  try {
    await ensureTable(client);
    for (const collection of listJsonCollections()) {
      const file = path.join(DATA_DIR, `${collection}.json`);
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      const values = Array.isArray(parsed) ? parsed : [parsed];
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [collection]);
      await client.query('DELETE FROM one_world_collection_records WHERE collection = $1', [collection]);
      let count = 0;
      for (const value of values) {
        if (!value || typeof value !== 'object') continue;
        const itemId = String(value.id || value.key || `${collection}_${count + 1}`);
        await client.query(
          'INSERT INTO one_world_collection_records (collection, id, payload) VALUES ($1, $2, $3::jsonb)',
          [collection, itemId, JSON.stringify(value)]
        );
        count += 1;
      }
      await client.query('COMMIT');
      counts[collection] = count;
    }
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    throw error;
  } finally {
    client.release();
    await pool.end();
  }

  console.log(JSON.stringify({ status: 'PASS', collections: counts }, null, 2));
}

run().catch(error => {
  console.error('FAIL:', error.message);
  process.exit(1);
});
