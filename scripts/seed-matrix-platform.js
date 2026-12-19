'use strict';

require('../backend/core/env');
const fs = require('fs');
const path = require('path');
const { getPool } = require('../backend/core/postgres');

async function seed() {
  const file = path.join(__dirname, '..', 'backend', 'platform', 'matrix', 'domains.json');
  const domains = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(domains) || domains.length !== 40) throw new Error('Expected the approved 40-domain taxonomy.');
  const pool = getPool();
  const client = await pool.connect();
  let inserted = 0;
  try {
    await client.query('BEGIN');
    for (const domain of domains) {
      const result = await client.query(
        `INSERT INTO matrix_categories(id,slug,name_en,name_ar,sort_order)
         VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO NOTHING`,
        [domain.id, domain.slug, domain.names.en, domain.names.ar, domain.sortOrder]
      );
      inserted += result.rowCount;
    }
    await client.query('COMMIT');
    console.log(`Matrix domain seed complete: ${inserted} new rows; ${domains.length - inserted} already existed and were preserved.`);
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  } finally {
    client.release();
  }
}

seed().catch(error => {
  console.error(`MATRIX_SEED_FAILED: ${error.code || 'ERROR'}: ${error.message}`);
  process.exitCode = 1;
});
