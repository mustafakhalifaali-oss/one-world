'use strict';

const {
  id, randomToken, tokenHash, digestIp, normalizeEmail, validEmail,
  validatePassword, hashPassword, verifyPassword, safeAccount, slugify
} = require('./security');
const { withContext } = require('./db');

const SESSION_DAYS = 14;

async function issueSession(client, account, req) {
  const token = randomToken();
  const now = new Date();
  const expiry = new Date(now.getTime() + SESSION_DAYS * 86400000);
  await client.query(
    `INSERT INTO matrix_sessions (id, account_id, token_hash, expires_at, last_seen_at, user_agent, ip_digest)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [id(), account.id, tokenHash(token), expiry, now,
      String(req.headers['user-agent'] || '').slice(0, 400), digestIp(req.socket?.remoteAddress)]
  );
  return { token, expiresAt: expiry.toISOString() };
}

async function register(payload, req) {
  const email = normalizeEmail(payload.email);
  const displayName = String(payload.displayName || payload.name || '').trim();
  const password = payload.password;
  if (!validEmail(email)) throw Object.assign(new Error('Enter a valid email address.'), { status: 400 });
  if (displayName.length < 2 || displayName.length > 100) throw Object.assign(new Error('Display name must contain 2–100 characters.'), { status: 400 });
  if (!validatePassword(password)) throw Object.assign(new Error('Password must contain at least 12 and no more than 128 characters.'), { status: 400 });
  const pass = await hashPassword(password);
  const accountId = id();
  const personalTenantId = id();
  const tenantSlug = `${slugify(displayName)}-${accountId.slice(0, 8)}`;

  return withContext({ accountId }, async client => {
    const inserted = await client.query(
      `INSERT INTO matrix_accounts (id,email,display_name,country_code)
       VALUES ($1,$2,$3,$4)
       RETURNING id,email,display_name,country_code,status,email_verified_at,created_at`,
      [accountId, email, displayName, payload.countryCode ? String(payload.countryCode).toUpperCase().slice(0, 2) : null]
    );
    const account = inserted.rows[0];
    await client.query(
      `INSERT INTO matrix_credentials (account_id,password_hash,password_salt,password_parameters)
       VALUES ($1,$2,$3,$4::jsonb)`,
      [accountId, pass.hash, pass.salt, JSON.stringify(pass.parameters)]
    );
    await client.query(
      `INSERT INTO matrix_tenants (id,tenant_type,display_name,slug,created_by)
       VALUES ($1,'personal',$2,$3,$4)`,
      [personalTenantId, `${displayName}'s Personal Space`, tenantSlug, accountId]
    );
    await client.query(
      `INSERT INTO matrix_memberships (id,tenant_id,account_id,role_code,status)
       VALUES ($1,$2,$3,'owner','active')`,
      [id(), personalTenantId, accountId]
    );
    const session = await issueSession(client, account, req);
    return { account: safeAccount(account), session, defaultTenantId: personalTenantId };
  });
}

async function login(payload, req) {
  const email = normalizeEmail(payload.email);
  if (!validEmail(email) || typeof payload.password !== 'string') {
    throw Object.assign(new Error('Email or password is incorrect.'), { status: 401 });
  }
  const outcome = await withContext({}, async client => {
    const result = await client.query(
      `SELECT a.id,a.email,a.display_name,a.country_code,a.status,a.email_verified_at,a.created_at,
              c.password_hash,c.password_salt,c.password_parameters,c.locked_until
       FROM matrix_accounts a JOIN matrix_credentials c ON c.account_id=a.id
       WHERE a.email=$1 LIMIT 1`, [email]
    );
    const row = result.rows[0];
    if (!row || row.status !== 'active' || (row.locked_until && new Date(row.locked_until) > new Date())) {
      return { invalid: true };
    }
    const valid = await verifyPassword(payload.password, row.password_salt, row.password_hash, row.password_parameters);
    if (!valid) {
      // Return normally so the failed-attempt counter commits; throwing here would roll it back.
      await client.query('UPDATE matrix_credentials SET failed_attempts=LEAST(failed_attempts+1,20), locked_until=CASE WHEN failed_attempts >= 9 THEN NOW() + INTERVAL \'15 minutes\' ELSE locked_until END WHERE account_id=$1', [row.id]);
      return { invalid: true };
    }
    await client.query('UPDATE matrix_credentials SET failed_attempts=0,locked_until=NULL WHERE account_id=$1', [row.id]);
    const session = await issueSession(client, row, req);
    return { account: safeAccount(row), session };
  });
  if (outcome.invalid) throw Object.assign(new Error('Email or password is incorrect.'), { status: 401 });
  return outcome;
}

function bearer(req) {
  const value = String(req.headers.authorization || '');
  return value.startsWith('Bearer ') ? value.slice(7).trim() : null;
}

async function authenticate(req) {
  const token = bearer(req);
  if (!token || token.length < 40 || token.length > 256) return null;
  return withContext({}, async client => {
    const result = await client.query(
      `SELECT a.id,a.email,a.display_name,a.country_code,a.status,a.email_verified_at,a.created_at,s.id AS session_id
       FROM matrix_sessions s JOIN matrix_accounts a ON a.id=s.account_id
       WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>NOW() AND a.status='active'
       LIMIT 1`, [tokenHash(token)]
    );
    const row = result.rows[0];
    if (!row) return null;
    await client.query('UPDATE matrix_sessions SET last_seen_at=NOW() WHERE id=$1', [row.session_id]);
    return safeAccount(row);
  });
}

async function logout(req, account) {
  const token = bearer(req);
  if (!token || !account) return false;
  return withContext({ accountId: account.id }, async client => {
    const result = await client.query(
      'UPDATE matrix_sessions SET revoked_at=NOW() WHERE token_hash=$1 AND account_id=$2 AND revoked_at IS NULL',
      [tokenHash(token), account.id]
    );
    return result.rowCount > 0;
  });
}

async function workspaces(accountId) {
  return withContext({ accountId }, async client => {
    const result = await client.query(
      `SELECT t.id,t.tenant_type,t.display_name,t.slug,m.role_code,m.status AS membership_status,
              pp.id AS provider_profile_id,bp.id AS business_profile_id
       FROM matrix_memberships m JOIN matrix_tenants t ON t.id=m.tenant_id
       LEFT JOIN matrix_provider_profiles pp ON pp.tenant_id=t.id
       LEFT JOIN matrix_business_profiles bp ON bp.tenant_id=t.id
       WHERE m.account_id=$1 AND m.status='active' AND t.status='active'
       ORDER BY t.created_at ASC`, [accountId]
    );
    return result.rows;
  });
}

module.exports = { register, login, authenticate, logout, workspaces, bearer };
