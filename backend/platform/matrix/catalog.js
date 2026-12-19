'use strict';

const { id, slugify } = require('./security');
const { withContext } = require('./db');
const { requirePermission } = require('./access');

function validCurrency(value) { return typeof value === 'string' && /^[A-Z]{3}$/.test(value); }
function priceFields(payload) {
  const type = String(payload.priceType || 'quote');
  if (!['fixed','from','quote','free'].includes(type)) throw Object.assign(new Error('Unsupported pricing model.'), { status: 400 });
  if (type === 'fixed' || type === 'from') {
    const amount = Number(payload.amountMinor);
    const currency = String(payload.currency || '').toUpperCase();
    if (!Number.isSafeInteger(amount) || amount < 0 || !validCurrency(currency)) {
      throw Object.assign(new Error('A valid amount in minor currency units and ISO currency code are required.'), { status: 400 });
    }
    return { priceType: type, amountMinor: amount, currency };
  }
  return { priceType: type, amountMinor: null, currency: null };
}

async function listDomains() {
  return withContext({}, async client => (await client.query(
    'SELECT id,slug,name_en,name_ar,sort_order FROM matrix_categories WHERE is_active=TRUE ORDER BY sort_order,id'
  )).rows);
}

async function discover(filters = {}) {
  const q = String(filters.q || '').trim().slice(0, 100);
  const category = String(filters.category || '').trim().slice(0, 100);
  const country = String(filters.country || '').toUpperCase().slice(0, 2);
  const serviceType = String(filters.serviceType || '').trim().toLowerCase();
  if (serviceType && !['service', 'product', 'opportunity', 'event'].includes(serviceType)) {
    throw Object.assign(new Error('Unsupported service type filter.'), { status: 400 });
  }
  const limit = Math.min(Math.max(Number.parseInt(filters.limit || '24', 10) || 24, 1), 60);
  return withContext({}, async client => {
    const values = [];
    const where = ["l.status='published'", "s.status='published'", "o.status='active'"];
    if (q) { values.push(`%${q}%`); where.push(`(s.title ILIKE $${values.length} OR s.description ILIKE $${values.length} OR o.title ILIKE $${values.length})`); }
    if (category) { values.push(category); where.push(`s.category_id=$${values.length}`); }
    if (country) { values.push(country); where.push(`(s.country_code=$${values.length} OR s.country_code IS NULL)`); }
    if (serviceType) { values.push(serviceType); where.push(`s.service_type=$${values.length}`); }
    values.push(limit);
    const result = await client.query(
      `SELECT s.id AS service_id,s.title AS service_title,s.slug AS service_slug,s.description AS service_description,
              s.category_id,s.country_code,s.city,s.service_type,
              o.id AS offer_id,o.title AS offer_title,o.description AS offer_description,
              o.price_type,o.amount_minor,o.currency,o.duration_minutes,
              l.id AS listing_id,l.slug AS listing_slug,
              t.id AS seller_tenant_id,t.tenant_type,t.display_name AS seller_name,
              COALESCE(pp.verification_status,bp.verification_status,'unverified') AS verification_status,
              COALESCE(pp.public_slug,bp.public_slug) AS seller_slug
       FROM matrix_listings l
       JOIN matrix_services s ON s.id=l.service_id
       JOIN matrix_offers o ON o.id=l.offer_id
       JOIN matrix_tenants t ON t.id=l.tenant_id
       LEFT JOIN matrix_provider_profiles pp ON pp.tenant_id=t.id
       LEFT JOIN matrix_business_profiles bp ON bp.tenant_id=t.id
       WHERE ${where.join(' AND ')}
       ORDER BY l.published_at DESC NULLS LAST,s.created_at DESC
       LIMIT $${values.length}`,
      values
    );
    return result.rows;
  });
}

async function createService(account, payload) {
  const tenantId = String(payload.tenantId || '');
  const categoryId = String(payload.categoryId || '');
  const title = String(payload.title || '').trim();
  if (!tenantId || !categoryId || title.length < 3 || title.length > 180) throw Object.assign(new Error('Workspace, category and a 3–180 character service title are required.'), { status: 400 });
  if (!await requirePermission(account.id, tenantId, 'service:create')) throw Object.assign(new Error('You do not have permission to create services in this workspace.'), { status: 403 });
  const serviceId = id();
  const slug = `${slugify(title)}-${serviceId.slice(0, 8)}`;
  return withContext({ accountId: account.id, tenantId }, async client => {
    const category = await client.query('SELECT id FROM matrix_categories WHERE id=$1 AND is_active=TRUE', [categoryId]);
    if (!category.rowCount) throw Object.assign(new Error('Selected category does not exist.'), { status: 400 });
    const result = await client.query(
      `INSERT INTO matrix_services
       (id,tenant_id,category_id,created_by,title,slug,description,service_type,country_code,city,status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'draft')
       RETURNING *`,
      [serviceId, tenantId, categoryId, account.id, title,
        slug, String(payload.description || '').trim().slice(0, 6000),
        ['service','product','opportunity','event'].includes(payload.serviceType) ? payload.serviceType : 'service',
        payload.countryCode ? String(payload.countryCode).toUpperCase().slice(0,2) : null,
        String(payload.city || '').trim().slice(0,120) || null]
    );
    await client.query(
      `INSERT INTO matrix_audit_events (id,tenant_id,account_id,event_type,entity_type,entity_id)
       VALUES ($1,$2,$3,'service.created','service',$4)`, [id(), tenantId, account.id, serviceId]
    );
    return result.rows[0];
  });
}

async function createOffer(account, serviceId, payload) {
  const tenantId = String(payload.tenantId || '');
  if (!tenantId || !await requirePermission(account.id, tenantId, 'offer:manage')) throw Object.assign(new Error('Workspace permission is required.'), { status: 403 });
  const title = String(payload.title || '').trim();
  if (title.length < 3 || title.length > 180) throw Object.assign(new Error('Offer title must contain 3–180 characters.'), { status: 400 });
  const price = priceFields(payload);
  const offerId = id();
  const listingId = id();
  const listingSlug = `${slugify(title)}-${listingId.slice(0,8)}`;
  return withContext({ accountId: account.id, tenantId }, async client => {
    const service = await client.query('SELECT id FROM matrix_services WHERE id=$1 AND tenant_id=$2 AND status <> \'archived\'', [serviceId, tenantId]);
    if (!service.rowCount) throw Object.assign(new Error('Service not found in this workspace.'), { status: 404 });
    const offer = await client.query(
      `INSERT INTO matrix_offers (id,tenant_id,service_id,created_by,title,description,price_type,amount_minor,currency,duration_minutes,status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'draft') RETURNING *`,
      [offerId, tenantId, serviceId, account.id, title,
        String(payload.description || '').trim().slice(0, 4000), price.priceType, price.amountMinor, price.currency,
        Number.isInteger(Number(payload.durationMinutes)) && Number(payload.durationMinutes) > 0 ? Number(payload.durationMinutes) : null]
    );
    const listing = await client.query(
      `INSERT INTO matrix_listings (id,tenant_id,service_id,offer_id,slug,status)
       VALUES ($1,$2,$3,$4,$5,'draft') RETURNING *`,
      [listingId, tenantId, serviceId, offerId, listingSlug]
    );
    await client.query(
      `INSERT INTO matrix_audit_events (id,tenant_id,account_id,event_type,entity_type,entity_id)
       VALUES ($1,$2,$3,'offer.created','offer',$4)`, [id(), tenantId, account.id, offerId]
    );
    return { offer: offer.rows[0], listing: listing.rows[0] };
  });
}

async function publishListing(account, listingId, tenantId) {
  if (!tenantId || !await requirePermission(account.id, tenantId, 'listing:publish')) throw Object.assign(new Error('You do not have permission to publish listings in this workspace.'), { status: 403 });
  return withContext({ accountId: account.id, tenantId }, async client => {
    const check = await client.query(
      `SELECT l.id,l.service_id,l.offer_id FROM matrix_listings l
       JOIN matrix_services s ON s.id=l.service_id JOIN matrix_offers o ON o.id=l.offer_id
       WHERE l.id=$1 AND l.tenant_id=$2 AND s.tenant_id=$2 AND o.tenant_id=$2
         AND s.status <> 'archived' AND o.status <> 'archived' FOR UPDATE OF l`, [listingId, tenantId]
    );
    if (!check.rowCount) throw Object.assign(new Error('Listing not found in this workspace.'), { status: 404 });
    await client.query("UPDATE matrix_services SET status='published',updated_at=NOW() WHERE id=$1 AND tenant_id=$2", [check.rows[0].service_id, tenantId]);
    await client.query("UPDATE matrix_offers SET status='active',updated_at=NOW() WHERE id=$1 AND tenant_id=$2", [check.rows[0].offer_id, tenantId]);
    const listing = await client.query(
      "UPDATE matrix_listings SET status='published',published_at=COALESCE(published_at,NOW()),updated_at=NOW() WHERE id=$1 AND tenant_id=$2 RETURNING *",
      [listingId, tenantId]
    );
    await client.query(
      `INSERT INTO matrix_audit_events (id,tenant_id,account_id,event_type,entity_type,entity_id)
       VALUES ($1,$2,$3,'listing.published','listing',$4)`, [id(), tenantId, account.id, listingId]
    );
    return listing.rows[0];
  });
}

async function addAvailability(account, listingId, payload) {
  const tenantId = String(payload.tenantId || '');
  if (!tenantId || !await requirePermission(account.id, tenantId, 'offer:manage')) throw Object.assign(new Error('Workspace permission is required.'), { status: 403 });
  const timezone = String(payload.timezone || '').trim();
  const startsAt = new Date(payload.startsAt);
  const endsAt = new Date(payload.endsAt);
  const capacity = Number(payload.capacity || 1);
  let validTimezone = false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format(new Date()); validTimezone = true; } catch (_) {}
  if (!validTimezone || !Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime()) || startsAt <= new Date() || endsAt <= startsAt || !Number.isInteger(capacity) || capacity < 1 || capacity > 10000) {
    throw Object.assign(new Error('Valid time-zone, start/end times and capacity are required.'), { status: 400 });
  }
  return withContext({ accountId: account.id, tenantId }, async client => {
    const listing = await client.query('SELECT id FROM matrix_listings WHERE id=$1 AND tenant_id=$2', [listingId, tenantId]);
    if (!listing.rowCount) throw Object.assign(new Error('Listing not found.'), { status: 404 });
    const result = await client.query(
      `INSERT INTO matrix_availability (id,tenant_id,listing_id,timezone,starts_at,ends_at,capacity)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [id(), tenantId, listingId, timezone, startsAt, endsAt, capacity]
    );
    return result.rows[0];
  });
}

async function listTenantServices(account, tenantId) {
  if (!tenantId || !await requirePermission(account.id, tenantId, 'service:manage')) throw Object.assign(new Error('Workspace permission is required.'), { status: 403 });
  return withContext({ accountId: account.id, tenantId }, async client => (await client.query(
    `SELECT s.id,s.title,s.slug,s.description,s.category_id,s.status,s.created_at,
            COUNT(DISTINCT o.id)::int AS offers_count,
            COUNT(DISTINCT l.id) FILTER (WHERE l.status='published')::int AS published_listings,
            COALESCE(json_agg(DISTINCT jsonb_build_object('id',l.id,'slug',l.slug,'status',l.status)) FILTER (WHERE l.id IS NOT NULL),'[]'::json) AS listings
     FROM matrix_services s LEFT JOIN matrix_offers o ON o.service_id=s.id
     LEFT JOIN matrix_listings l ON l.service_id=s.id
     WHERE s.tenant_id=$1 GROUP BY s.id ORDER BY s.created_at DESC LIMIT 100`, [tenantId]
  )).rows);
}

async function getListingDetail(identifier) {
  return withContext({}, async client => {
    const result = await client.query(
      `SELECT l.id AS listing_id,l.slug AS listing_slug,l.published_at,
              s.id AS service_id,s.title AS service_title,s.description AS service_description,s.service_type,
              s.category_id,s.country_code,s.city,s.service_type,c.name_en AS category_name_en,c.name_ar AS category_name_ar,
              o.id AS offer_id,o.title AS offer_title,o.description AS offer_description,
              o.price_type,o.amount_minor,o.currency,o.duration_minutes,
              COALESCE(slots.data,'[]'::json) AS availability_slots,
              t.id AS seller_tenant_id,t.tenant_type,t.display_name AS seller_name,
              COALESCE(pp.public_slug,bp.public_slug) AS seller_slug,
              COALESCE(pp.verification_status,bp.verification_status,'unverified') AS verification_status
       FROM matrix_listings l JOIN matrix_services s ON s.id=l.service_id
       JOIN matrix_offers o ON o.id=l.offer_id JOIN matrix_tenants t ON t.id=l.tenant_id
       JOIN matrix_categories c ON c.id=s.category_id
       LEFT JOIN matrix_provider_profiles pp ON pp.tenant_id=t.id
       LEFT JOIN matrix_business_profiles bp ON bp.tenant_id=t.id
       LEFT JOIN LATERAL (SELECT json_agg(json_build_object('id',av.id,'startsAt',av.starts_at,'endsAt',av.ends_at,'timezone',av.timezone,'remaining',av.capacity-av.booked_count) ORDER BY av.starts_at) AS data
         FROM matrix_availability av WHERE av.listing_id=l.id AND av.status='open' AND av.starts_at>NOW() AND av.booked_count<av.capacity) slots ON TRUE
       WHERE (l.slug=$1 OR l.id::text=$1) AND l.status='published' AND s.status='published' AND o.status='active'
       LIMIT 1`, [identifier]
    );
    return result.rows[0] || null;
  });
}

module.exports = { validCurrency, priceFields, listDomains, discover, getListingDetail, createService, createOffer, publishListing, addAvailability, listTenantServices };
