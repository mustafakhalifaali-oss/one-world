'use strict';

const { id, slugify } = require('./security');
const { withContext } = require('./db');

async function createProfile(account, kind, payload) {
  const name = String(kind === 'provider' ? (payload.displayName || payload.name || '') : (payload.businessName || payload.displayName || '')).trim();
  if (name.length < 2 || name.length > 140) {
    throw Object.assign(new Error('Name must contain 2–140 characters.'), { status: 400 });
  }
  const tenantId = id();
  const profileId = id();
  const baseSlug = slugify(name);
  const slug = `${baseSlug}-${tenantId.slice(0, 8)}`;
  const countryCode = payload.countryCode ? String(payload.countryCode).toUpperCase().slice(0, 2) : null;
  return withContext({ accountId: account.id, tenantId }, async client => {
    await client.query(
      `INSERT INTO matrix_tenants (id,tenant_type,display_name,slug,created_by)
       VALUES ($1,$2,$3,$4,$5)`,
      [tenantId, kind, name, slug, account.id]
    );
    await client.query(
      `INSERT INTO matrix_memberships (id,tenant_id,account_id,role_code,status)
       VALUES ($1,$2,$3,'owner','active')`, [id(), tenantId, account.id]
    );
    if (kind === 'provider') {
      await client.query(
        `INSERT INTO matrix_provider_profiles
         (id,tenant_id,owner_account_id,display_name,public_slug,description,country_code,city,verification_status,status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'unverified','active')`,
        [profileId, tenantId, account.id, name, slug, String(payload.description || '').trim().slice(0, 4000), countryCode, String(payload.city || '').trim().slice(0, 120) || null]
      );
    } else {
      await client.query(
        `INSERT INTO matrix_business_profiles
         (id,tenant_id,owner_account_id,business_name,legal_name,public_slug,description,website_url,country_code,city,verification_status,status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'unverified','active')`,
        [profileId, tenantId, account.id, name, String(payload.legalName || '').trim().slice(0, 180) || null,
          slug, String(payload.description || '').trim().slice(0, 4000),
          String(payload.websiteUrl || '').trim().slice(0, 300) || null, countryCode,
          String(payload.city || '').trim().slice(0, 120) || null]
      );
    }
    await client.query(
      `INSERT INTO matrix_audit_events (id,tenant_id,account_id,event_type,entity_type,entity_id)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [id(), tenantId, account.id, `${kind}.created`, `${kind}_profile`, profileId]
    );
    return { tenantId, profileId, tenantType: kind, name, slug, verificationStatus: 'unverified', status: 'active' };
  });
}

async function getPortal(accountId, tenantId, kind) {
  return withContext({ accountId, tenantId }, async client => {
    const member = await client.query(
      `SELECT t.id,t.tenant_type,t.display_name,t.slug,m.role_code
       FROM matrix_memberships m JOIN matrix_tenants t ON t.id=m.tenant_id
       WHERE m.account_id=$1 AND m.tenant_id=$2 AND m.status='active'`, [accountId, tenantId]
    );
    if (!member.rowCount || member.rows[0].tenant_type !== kind) return null;
    const profileTable = kind === 'provider' ? 'matrix_provider_profiles' : 'matrix_business_profiles';
    const profile = await client.query(`SELECT * FROM ${profileTable} WHERE tenant_id=$1 LIMIT 1`, [tenantId]);
    const [services, offers, bookings] = await Promise.all([
      client.query('SELECT COUNT(*)::int AS count FROM matrix_services WHERE tenant_id=$1', [tenantId]),
      client.query('SELECT COUNT(*)::int AS count FROM matrix_offers WHERE tenant_id=$1', [tenantId]),
      client.query('SELECT COUNT(*)::int AS count FROM matrix_bookings WHERE seller_tenant_id=$1', [tenantId])
    ]);
    return {
      tenant: member.rows[0],
      profile: profile.rows[0] || null,
      metrics: { services: services.rows[0].count, offers: offers.rows[0].count, bookings: bookings.rows[0].count }
    };
  });
}

module.exports = { createProfile, getPortal };
