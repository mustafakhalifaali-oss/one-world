'use strict';

const { id } = require('./security');
const { withContext } = require('./db');
const { requirePermission } = require('./access');

const ASSIGNABLE_ROLES = new Set(['admin','publisher','provider','member']);

async function listMembers(account, tenantId) {
  if (!tenantId || !await requirePermission(account.id, tenantId, 'team:manage')) throw Object.assign(new Error('Team management permission is required.'), { status: 403 });
  return withContext({ accountId: account.id, tenantId }, async client => (await client.query(
    `SELECT m.id,m.account_id,m.role_code,m.status,m.created_at,a.email,a.display_name
     FROM matrix_memberships m JOIN matrix_accounts a ON a.id=m.account_id
     WHERE m.tenant_id=$1 AND m.status <> 'removed' ORDER BY m.created_at ASC`, [tenantId]
  )).rows);
}

async function addMember(account, payload) {
  const tenantId = String(payload.tenantId || '');
  const email = String(payload.email || '').trim().toLowerCase();
  const role = String(payload.roleCode || 'member');
  if (!tenantId || !await requirePermission(account.id, tenantId, 'team:manage')) throw Object.assign(new Error('Team management permission is required.'), { status: 403 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !ASSIGNABLE_ROLES.has(role)) throw Object.assign(new Error('Enter an existing account email and an assignable role.'), { status: 400 });
  return withContext({ accountId: account.id, tenantId }, async client => {
    const actor = await client.query('SELECT role_code FROM matrix_memberships WHERE account_id=$1 AND tenant_id=$2 AND status=\'active\'', [account.id, tenantId]);
    if (!actor.rowCount) throw Object.assign(new Error('Workspace membership not found.'), { status: 403 });
    if (role === 'admin' && actor.rows[0].role_code !== 'owner') throw Object.assign(new Error('Only the workspace owner can assign administrator access.'), { status: 403 });
    const target = await client.query('SELECT id,email,display_name FROM matrix_accounts WHERE email=$1 AND status=\'active\'', [email]);
    if (!target.rowCount) throw Object.assign(new Error('The person must create an account before being added to this workspace.'), { status: 404 });
    if (target.rows[0].id === account.id) throw Object.assign(new Error('You are already a workspace member.'), { status: 409 });
    const inserted = await client.query(
      `INSERT INTO matrix_memberships(id,tenant_id,account_id,role_code,status)
       VALUES($1,$2,$3,$4,'active')
       ON CONFLICT(tenant_id,account_id) DO UPDATE SET role_code=EXCLUDED.role_code,status='active'
       WHERE matrix_memberships.role_code <> 'owner'
       RETURNING id,account_id,role_code,status,created_at`,
      [id(), tenantId, target.rows[0].id, role]
    );
    if (!inserted.rowCount) throw Object.assign(new Error('Owner membership is protected and cannot be reassigned.'), { status: 409 });
    return { ...inserted.rows[0], email: target.rows[0].email, displayName: target.rows[0].display_name };
  });
}

async function changeMember(account, membershipId, payload) {
  const tenantId = String(payload.tenantId || '');
  const role = String(payload.roleCode || '');
  const status = String(payload.status || 'active');
  if (!tenantId || !await requirePermission(account.id, tenantId, 'team:manage')) throw Object.assign(new Error('Team management permission is required.'), { status: 403 });
  if (!ASSIGNABLE_ROLES.has(role) || !['active','suspended','removed'].includes(status)) throw Object.assign(new Error('Invalid role or membership status.'), { status: 400 });
  return withContext({ accountId: account.id, tenantId }, async client => {
    const actor = await client.query('SELECT role_code FROM matrix_memberships WHERE account_id=$1 AND tenant_id=$2 AND status=\'active\'', [account.id, tenantId]);
    if (!actor.rowCount) throw Object.assign(new Error('Workspace membership not found.'), { status: 403 });
    if (role === 'admin' && actor.rows[0].role_code !== 'owner') throw Object.assign(new Error('Only the workspace owner can assign administrator access.'), { status: 403 });
    const target = await client.query('SELECT id,account_id FROM matrix_memberships WHERE id=$1 AND tenant_id=$2 AND status <> \'removed\' FOR UPDATE', [membershipId, tenantId]);
    if (!target.rowCount) throw Object.assign(new Error('Team member not found.'), { status: 404 });
    if (target.rows[0].account_id === account.id) throw Object.assign(new Error('You cannot change your own workspace role here.'), { status: 400 });
    if (target.rows[0].role_code === 'owner') throw Object.assign(new Error('Owner membership is protected. Use a dedicated ownership-transfer operation.'), { status: 409 });
    const result = await client.query(
      'UPDATE matrix_memberships SET role_code=$1,status=$2 WHERE id=$3 AND tenant_id=$4 RETURNING id,account_id,role_code,status',
      [role, status, membershipId, tenantId]
    );
    return result.rows[0];
  });
}

module.exports = { listMembers, addMember, changeMember };
