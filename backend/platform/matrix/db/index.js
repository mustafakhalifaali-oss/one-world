'use strict';

// Reuses OWM's existing lazy PostgreSQL pool. This module never creates its own pool.
function getPool() {
  return require('../../../core/postgres').getPool();
}

async function withContext(context = {}, work) {
  const pool = getPool();
  if (!pool || typeof pool.connect !== 'function') {
    throw new Error('OWM_POSTGRES_POOL_UNAVAILABLE');
  }
  const client = await pool.connect();
  let began = false;
  try {
    await client.query('BEGIN');
    began = true;
    await client.query("SELECT set_config('matrix.account_id', $1, true)", [context.accountId || '']);
    await client.query("SELECT set_config('matrix.tenant_id', $1, true)", [context.tenantId || '']);
    const value = await work(client);
    await client.query('COMMIT');
    began = false;
    return value;
  } catch (error) {
    if (began) {
      try { await client.query('ROLLBACK'); } catch (_) {}
    }
    throw error;
  } finally {
    client.release();
  }
}

async function query(context, sql, params = []) {
  return withContext(context, client => client.query(sql, params));
}

module.exports = { withContext, query, getPool };
