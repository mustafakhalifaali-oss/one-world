'use strict';
const fs = require('node:fs');
const path = require('node:path');
let Pool;
try { ({ Pool } = require('pg')); }
catch { console.error('Missing dependency: pg. Use the PostgreSQL driver already used by this project or install pg in the project.'); process.exit(1); }
try { require('dotenv').config({ path: path.join(__dirname, '../.env') }); } catch {}
const connectionString = process.env.OWM_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString) { console.error('Set OWM_DATABASE_URL or DATABASE_URL. No database was changed.'); process.exit(1); }
(async () => {
  const pool = new Pool({ connectionString, ssl: process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: true } : undefined, max: 2 });
  try {
    const domains = JSON.parse(fs.readFileSync(path.join(__dirname, '../backend/platform/catalog/catalog-domain-seed.json'), 'utf8'));
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const d of domains) {
        await client.query(
          `INSERT INTO owm_catalog_categories (id, slug, names, sort_order, status)
           VALUES ($1,$2,$3::jsonb,$4,'active')
           ON CONFLICT DO NOTHING`,
          [d.id, d.slug, JSON.stringify(d.names), d.sortOrder]);
      }
      await client.query('COMMIT');
      console.log(`Seed complete: ${domains.length} domain rows inserted when absent; existing category records were preserved.`);
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  } catch (error) { console.error('Catalog seed failed:', error.message); process.exitCode = 1; }
  finally { await pool.end(); }
})();
