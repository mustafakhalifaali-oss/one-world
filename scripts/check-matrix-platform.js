'use strict';

require('../backend/core/env');
const { getPool } = require('../backend/core/postgres');

async function check() {
  const pool = getPool();
  const client = await pool.connect();
  try {
    const domains = await client.query('SELECT COUNT(*)::int AS count FROM matrix_categories WHERE is_active=TRUE');
    const rls = await client.query(
      `SELECT c.relname,c.relrowsecurity,c.relforcerowsecurity
       FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
       WHERE n.nspname=current_schema() AND c.relname = ANY($1::text[])`,
      [['matrix_memberships','matrix_services','matrix_offers','matrix_listings','matrix_bookings','matrix_availability']]
    );
    const required = ['matrix_memberships','matrix_services','matrix_offers','matrix_listings','matrix_bookings','matrix_availability'];
    const secured = new Set(rls.rows.filter(row => row.relrowsecurity && row.relforcerowsecurity).map(row => row.relname));
    if (domains.rows[0].count !== 40) throw new Error(`Expected 40 active domains, found ${domains.rows[0].count}`);
    const missing = required.filter(name => !secured.has(name));
    if (missing.length) throw new Error(`RLS is not enabled and forced for: ${missing.join(', ')}`);
    console.log('MATRIX_PLATFORM_DATABASE_READY');
    console.log(`ACTIVE_DOMAINS=${domains.rows[0].count}`);
    console.log(`RLS_TABLES=${secured.size}/${required.length}`);
  } finally {
    client.release();
  }
}

check().catch(error => {
  console.error(`MATRIX_PLATFORM_CHECK_FAILED: ${error.message}`);
  process.exitCode = 1;
});
