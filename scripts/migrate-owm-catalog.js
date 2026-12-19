'use strict';
const fs = require('node:fs');
const path = require('node:path');
let Pool;
try { ({ Pool } = require('pg')); }
catch { console.error('Missing dependency: pg. Use the PostgreSQL driver already used by this project or install pg in the project.'); process.exit(1); }
try { require('dotenv').config({ path: path.join(__dirname, '../.env') }); } catch {}
const connectionString = process.env.OWM_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString) { console.error('Set OWM_DATABASE_URL or DATABASE_URL to the existing PostgreSQL connection string. No database was changed.'); process.exit(1); }
(async () => {
  const pool = new Pool({ connectionString, ssl: process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: true } : undefined, max: 2 });
  try {
    const sql = fs.readFileSync(path.join(__dirname, '../backend/platform/catalog/db/schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('OWM catalog schema installed. Existing tables and records were not modified.');
  } catch (error) { console.error('Catalog migration failed:', error.message); process.exitCode = 1; }
  finally { await pool.end(); }
})();
