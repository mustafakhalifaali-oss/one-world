'use strict';

const { withContext } = require('./db');

async function requirePermission(accountId, tenantId, permission) {
  if (!accountId || !tenantId) return false;
  return withContext({ accountId, tenantId }, async client => {
    const result = await client.query(
      `SELECT 1
       FROM matrix_memberships m
       JOIN matrix_role_permissions rp ON rp.role_code=m.role_code
       WHERE m.account_id=$1 AND m.tenant_id=$2 AND m.status='active' AND rp.permission_code=$3
       LIMIT 1`, [accountId, tenantId, permission]
    );
    return result.rowCount > 0;
  });
}

async function requireMembership(accountId, tenantId) {
  if (!accountId || !tenantId) return null;
  return withContext({ accountId, tenantId }, async client => {
    const result = await client.query(
      `SELECT m.id,m.role_code,m.status,t.tenant_type,t.display_name
       FROM matrix_memberships m JOIN matrix_tenants t ON t.id=m.tenant_id
       WHERE m.account_id=$1 AND m.tenant_id=$2 AND m.status='active' AND t.status='active' LIMIT 1`,
      [accountId, tenantId]
    );
    return result.rows[0] || null;
  });
}

module.exports = { requirePermission, requireMembership };
