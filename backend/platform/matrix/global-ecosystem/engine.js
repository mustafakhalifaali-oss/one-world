'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { id } = require('../security');
const { withContext } = require('../db');
const { requirePermission, requireMembership } = require('../access');
const TAXONOMY = JSON.parse(fs.readFileSync(path.join(__dirname, 'taxonomy.json'), 'utf8'));
const TAXONOMY_IDS = new Set(TAXONOMY.groups.map(item => item.id));

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function clean(value, max = 200) { return String(value ?? '').trim().slice(0, max); }
function validUuid(value) { return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value); }
function reference(prefix) { return `${prefix}-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`; }
function validCurrency(value) { return typeof value === 'string' && /^[A-Z]{3}$/.test(value); }

async function requireProviderWorkspace(accountId, tenantId, permission) {
  const member = await requireMembership(accountId, tenantId);
  if (!member || !['provider','business'].includes(member.tenant_type)) fail('A provider or business workspace is required.', 403);
  if (!await requirePermission(accountId, tenantId, permission)) fail('Workspace permission is required.', 403);
  return member;
}

function taxonomy() { return TAXONOMY; }

async function overview() {
  return withContext({}, async client => {
    const [domains, listings, providers, verified, sources] = await Promise.all([
      client.query('SELECT COUNT(*)::int AS count FROM matrix_categories WHERE is_active=TRUE'),
      client.query("SELECT COUNT(*)::int AS count FROM matrix_listings WHERE status='published'"),
      client.query("SELECT COUNT(*)::int AS count FROM matrix_provider_profiles WHERE status='active' UNION ALL SELECT COUNT(*)::int FROM matrix_business_profiles WHERE status='active'"),
      client.query("SELECT (SELECT COUNT(*) FROM matrix_provider_profiles WHERE status='active' AND verification_status='verified') + (SELECT COUNT(*) FROM matrix_business_profiles WHERE status='active' AND verification_status='verified') AS count"),
      client.query('SELECT COUNT(*)::int AS count FROM matrix_global_sources')
    ]);
    const providerCount = providers.rows.reduce((sum, row) => sum + Number(row.count || 0), 0);
    return {
      platform: 'One World Matrix',
      taxonomyGroups: TAXONOMY.groups.length,
      existingDomains: Number(domains.rows[0]?.count || 0),
      publishedListings: Number(listings.rows[0]?.count || 0),
      activeProvidersAndBusinesses: providerCount,
      verifiedProvidersAndBusinesses: Number(verified.rows[0]?.count || 0),
      registeredDataSources: Number(sources.rows[0]?.count || 0),
      truthPolicy: 'Counts describe records stored in OWM only. They do not imply worldwide coverage or third-party service availability.'
    };
  });
}

async function globalSearch(filters = {}) {
  const query = clean(filters.q, 120);
  const taxonomyId = clean(filters.taxonomyId, 100);
  const country = clean(filters.countryCode, 2).toUpperCase();
  const limit = Math.min(Math.max(Number.parseInt(filters.limit || '24', 10) || 24, 1), 60);
  if (country && !/^[A-Z]{2}$/.test(country)) fail('Use a two-letter ISO country code.');
  let categoryIds = null;
  if (taxonomyId) {
    const group = TAXONOMY.groups.find(item => item.id === taxonomyId);
    if (!group) fail('Choose a valid global service category.');
    const matched = await withContext({}, client => client.query(
      'SELECT id FROM matrix_categories WHERE is_active=TRUE AND (id=ANY($1::text[]) OR slug=ANY($1::text[]))',
      [group.existingDomains || []]
    ));
    categoryIds = matched.rows.map(row => row.id);
    if (!categoryIds.length) return { data: [], count: 0, taxonomyId, message: 'No active legacy catalog category is mapped to this parent category yet.' };
  }
  return withContext({}, async client => {
    const values = [];
    const where = ["l.status='published'", "s.status='published'", "o.status='active'", "t.status='active'"];
    if (query) {
      values.push(`%${query}%`);
      where.push(`(s.title ILIKE $${values.length} OR s.description ILIKE $${values.length} OR o.title ILIKE $${values.length} OR o.description ILIKE $${values.length} OR t.display_name ILIKE $${values.length})`);
    }
    if (categoryIds) { values.push(categoryIds); where.push(`s.category_id=ANY($${values.length}::text[])`); }
    if (country) { values.push(country); where.push(`(s.country_code=$${values.length} OR s.country_code IS NULL)`); }
    values.push(limit);
    const result = await client.query(
      `SELECT l.id AS listing_id,l.slug AS listing_slug,l.published_at,
              s.id AS service_id,s.title AS service_title,s.description AS service_description,
              s.category_id,s.country_code,s.city,s.service_type,
              o.title AS offer_title,o.description AS offer_description,o.price_type,o.amount_minor,o.currency,
              t.id AS seller_tenant_id,t.tenant_type,t.display_name AS seller_name,
              COALESCE(pp.verification_status,bp.verification_status,'unverified') AS verification_status,
              COALESCE(pp.public_slug,bp.public_slug) AS seller_slug,
              (SELECT COUNT(*)::int FROM matrix_service_provenance p WHERE p.service_id=s.id) AS source_records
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
    return { data: result.rows, count: result.rowCount, taxonomyId: taxonomyId || null,
      message: 'Search results include published OWM listings only. No external providers or inventory are fabricated.' };
  });
}

async function addServiceProvenance(account, serviceId, payload) {
  if (!validUuid(serviceId)) fail('Invalid OWM service identifier.');
  const tenantId = clean(payload.tenantId,64);
  const sourceId = clean(payload.sourceId,100);
  const sourceUrl = clean(payload.sourceUrl,600);
  const externalRecordId = clean(payload.externalRecordId,240) || null;
  const sourceUpdatedAt = payload.sourceUpdatedAt ? new Date(payload.sourceUpdatedAt) : null;
  const validUntil = payload.validUntil ? new Date(payload.validUntil) : null;
  const confidence = payload.confidence == null || payload.confidence === '' ? null : Number(payload.confidence);
  const licenseName = clean(payload.licenseName,180) || null;
  const licenseUrl = clean(payload.licenseUrl,500);
  if (!validUuid(tenantId)) fail('A valid provider/business workspace is required.');
  if (!sourceId || !/^https:\/\//i.test(sourceUrl)) fail('Choose a registered source and provide an HTTPS source record URL.');
  if (licenseUrl && !/^https:\/\//i.test(licenseUrl)) fail('License URL must use HTTPS.');
  if (sourceUpdatedAt && Number.isNaN(sourceUpdatedAt.getTime())) fail('Source update timestamp is invalid.');
  if (validUntil && Number.isNaN(validUntil.getTime())) fail('Source validity timestamp is invalid.');
  if (sourceUpdatedAt && validUntil && validUntil <= sourceUpdatedAt) fail('Validity must end after the source update timestamp.');
  if (confidence !== null && (!Number.isFinite(confidence) || confidence < 0 || confidence > 1)) fail('Confidence must be between 0 and 1.');
  await requireProviderWorkspace(account.id,tenantId,'service:manage');
  return withContext({accountId:account.id,tenantId},async client=>{
    const service=await client.query('SELECT id FROM matrix_services WHERE id=$1 AND tenant_id=$2',[serviceId,tenantId]);
    if(!service.rowCount)fail('The selected service does not belong to this workspace.',404);
    const source=await client.query('SELECT id FROM matrix_global_sources WHERE id=$1',[sourceId]);
    if(!source.rowCount)fail('The selected source is not registered.',404);
    const result=await client.query(
      `INSERT INTO matrix_service_provenance(id,service_id,source_id,external_record_id,source_url,source_updated_at,valid_until,verification_state,confidence,license_name,license_url,created_by)
       VALUES($1,$2,$3,$4,$5,$6,$7,'source_linked',$8,$9,$10,$11) RETURNING *`,
      [id(),serviceId,sourceId,externalRecordId,sourceUrl,sourceUpdatedAt,validUntil,confidence,licenseName,licenseUrl||null,account.id]);
    return result.rows[0];
  });
}

async function listServiceProvenance(serviceId) {
  if (!validUuid(serviceId)) fail('Invalid OWM service identifier.');
  return withContext({},async client=>{
    const result=await client.query(
      `SELECT p.id,p.service_id,p.source_id,g.name AS source_name,p.external_record_id,p.source_url,p.collected_at,p.source_updated_at,p.valid_until,p.verification_state,p.confidence,p.license_name,p.license_url
       FROM matrix_service_provenance p JOIN matrix_global_sources g ON g.id=p.source_id
       WHERE p.service_id=$1 ORDER BY p.collected_at DESC LIMIT 100`,[serviceId]);
    return result.rows;
  });
}

async function submitVerificationRecord(account, payload) {
  const tenantId=clean(payload.tenantId,64);
  const type=clean(payload.verificationType,40);
  const evidenceReference=clean(payload.evidenceReference,300);
  const issuingCountry=clean(payload.issuingCountry,2).toUpperCase();
  if(!validUuid(tenantId))fail('A valid provider/business workspace is required.');
  if(!['person_identity','business_registration','professional_license','service_credential','address'].includes(type))fail('Unsupported verification type.');
  if(!/^vault:\/\//i.test(evidenceReference))fail('Evidence must be stored in the secure vault and submitted as a vault reference.');
  if(issuingCountry&&!/^[A-Z]{2}$/.test(issuingCountry))fail('Issuing country must be a two-letter ISO code.');
  const expiresAt=payload.expiresAt?new Date(payload.expiresAt):null;
  if(expiresAt&&Number.isNaN(expiresAt.getTime()))fail('Verification expiry date is invalid.');
  await requireProviderWorkspace(account.id,tenantId,'verification:submit');
  return withContext({accountId:account.id,tenantId},async client=>{
    const result=await client.query(
      `INSERT INTO matrix_verification_records(id,tenant_id,submitted_by,verification_type,evidence_reference,issuing_country,status,expires_at)
       VALUES($1,$2,$3,$4,$5,$6,'submitted',$7) RETURNING id,tenant_id,verification_type,issuing_country,status,expires_at,created_at`,
      [id(),tenantId,account.id,type,evidenceReference,issuingCountry||null,expiresAt]);
    return result.rows[0];
  });
}

async function listSources() {
  return withContext({}, async client => {
    const result = await client.query(
      `SELECT id,name,source_type,base_url,license_name,license_url,access_state,
              attribution_required,redistribution_allowed,notes,updated_at
       FROM matrix_global_sources ORDER BY name`
    );
    return result.rows;
  });
}

async function countryReadiness(countryCode) {
  const country = clean(countryCode, 2).toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) fail('Use a two-letter ISO country code.');
  return withContext({}, async client => {
    const result = await client.query(
      `SELECT country_code,taxonomy_id,readiness_state,legal_review_state,data_sources,languages,
              payment_methods,shipping_methods,provider_count,verified_provider_count,readiness_notes,reviewed_at,updated_at
       FROM matrix_country_readiness
       WHERE country_code=$1 AND is_public=TRUE ORDER BY taxonomy_id`, [country]
    );
    return {
      countryCode: country,
      assessed: result.rowCount > 0,
      domains: result.rows,
      message: result.rowCount ? 'Only published country-readiness records are shown.' : 'No approved country-readiness record is published for this country yet.'
    };
  });
}

async function createRequest(account, payload) {
  const title = clean(payload.title, 180);
  const description = clean(payload.description, 5000);
  const taxonomyId = clean(payload.taxonomyId, 100);
  const clientRequestId = clean(payload.clientRequestId, 64);
  const countryCode = clean(payload.countryCode, 2).toUpperCase();
  const currency = clean(payload.currency, 3).toUpperCase();
  const city = clean(payload.city, 120);
  if (!validUuid(clientRequestId)) fail('A UUID clientRequestId is required for duplicate-safe request submission.');
  if (!TAXONOMY_IDS.has(taxonomyId)) fail('Choose a valid global service category.');
  if (title.length < 3) fail('Request title must contain at least 3 characters.');
  if (!/^[A-Z]{2}$/.test(countryCode)) fail('Use a two-letter country code.');
  if (payload.budgetMinMinor !== undefined && payload.budgetMinMinor !== null && (!Number.isSafeInteger(Number(payload.budgetMinMinor)) || Number(payload.budgetMinMinor) < 0)) fail('Minimum budget is invalid.');
  if (payload.budgetMaxMinor !== undefined && payload.budgetMaxMinor !== null && (!Number.isSafeInteger(Number(payload.budgetMaxMinor)) || Number(payload.budgetMaxMinor) < 0)) fail('Maximum budget is invalid.');
  const min = payload.budgetMinMinor == null || payload.budgetMinMinor === '' ? null : Number(payload.budgetMinMinor);
  const max = payload.budgetMaxMinor == null || payload.budgetMaxMinor === '' ? null : Number(payload.budgetMaxMinor);
  if (min !== null && max !== null && max < min) fail('Maximum budget cannot be less than minimum budget.');
  if ((min !== null || max !== null) && !validCurrency(currency)) fail('A valid three-letter currency is required when entering a budget.');
  const urgency = ['low','normal','high','urgent'].includes(payload.urgency) ? payload.urgency : 'normal';
  const serviceId = payload.serviceId && validUuid(String(payload.serviceId)) ? String(payload.serviceId) : null;
  const requestedStartAt = payload.requestedStartAt ? new Date(payload.requestedStartAt) : null;
  if (requestedStartAt && Number.isNaN(requestedStartAt.getTime())) fail('Requested date/time is invalid.');
  const requestId = id();
  const requestRef = reference('OWM-R');
  return withContext({ accountId: account.id }, async client => {
    if (serviceId) {
      const found = await client.query("SELECT id FROM matrix_services WHERE id=$1 AND status='published'", [serviceId]);
      if (!found.rowCount) fail('The selected service is not currently published.', 404);
    }
    const inserted = await client.query(
      `INSERT INTO matrix_service_requests
       (id,request_reference,customer_account_id,client_request_id,taxonomy_id,service_id,country_code,city,title,description,requested_start_at,budget_min_minor,budget_max_minor,currency,urgency,privacy_level)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       ON CONFLICT (customer_account_id,client_request_id) DO NOTHING RETURNING *`,
      [requestId, requestRef, account.id, clientRequestId, taxonomyId, serviceId, countryCode, city || null,
        title, description, requestedStartAt, min, max, (min !== null || max !== null) ? currency : null,
        urgency, payload.allowProviderMatching === true ? 'provider_opportunity' : 'private']
    );
    if (!inserted.rowCount) {
      const prior = await client.query('SELECT * FROM matrix_service_requests WHERE customer_account_id=$1 AND client_request_id=$2', [account.id, clientRequestId]);
      return { request: prior.rows[0], duplicate: true };
    }
    await client.query(
      `INSERT INTO matrix_request_events(id,request_id,actor_account_id,event_type,to_status,details)
       VALUES($1,$2,$3,'request.submitted','submitted',$4::jsonb)`,
      [id(), requestId, account.id, JSON.stringify({ taxonomyId, countryCode, providerMatching: payload.allowProviderMatching === true })]
    );
    return { request: inserted.rows[0], duplicate: false };
  });
}

async function listRequests(account, { tenantId = '', view = 'mine' } = {}) {
  if (view === 'opportunities') {
    if (!validUuid(tenantId)) fail('Select a valid provider workspace.');
    await requireProviderWorkspace(account.id, tenantId, 'request:respond');
    return withContext({ accountId: account.id, tenantId }, async client => {
      const result = await client.query(
        `SELECT id,request_reference,taxonomy_id,service_id,country_code,city,title,description,
                requested_start_at,budget_min_minor,budget_max_minor,currency,urgency,status,created_at
         FROM matrix_service_requests
         WHERE seller_tenant_id IS NULL AND privacy_level='provider_opportunity' AND status IN ('submitted','quoting')
         ORDER BY CASE urgency WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 ELSE 2 END,created_at DESC LIMIT 100`
      );
      return result.rows;
    });
  }
  return withContext({ accountId: account.id }, async client => {
    const result = await client.query(
      `SELECT r.*,
         (SELECT COUNT(*)::int FROM matrix_request_quotes q WHERE q.request_id=r.id) AS quote_count,
         (SELECT id FROM matrix_global_orders o WHERE o.request_id=r.id LIMIT 1) AS order_id
       FROM matrix_service_requests r WHERE r.customer_account_id=$1 ORDER BY r.created_at DESC LIMIT 100`, [account.id]
    );
    return result.rows;
  });
}

async function getRequest(account, requestId, tenantId = '') {
  if (!validUuid(requestId)) fail('Invalid request identifier.');
  if (tenantId) await requireProviderWorkspace(account.id, tenantId, 'request:respond');
  return withContext({ accountId: account.id, tenantId: tenantId || '' }, async client => {
    const request = await client.query('SELECT * FROM matrix_service_requests WHERE id=$1 LIMIT 1', [requestId]);
    if (!request.rowCount) return null;
    const quotes = await client.query('SELECT q.id,q.seller_tenant_id,t.display_name AS seller_name,q.quote_type,q.amount_minor,q.currency,q.message,q.valid_until,q.status,q.created_at FROM matrix_request_quotes q JOIN matrix_tenants t ON t.id=q.seller_tenant_id WHERE q.request_id=$1 ORDER BY q.created_at', [requestId]);
    return { request: request.rows[0], quotes: quotes.rows };
  });
}

async function createQuote(account, requestId, payload) {
  const tenantId = clean(payload.tenantId, 64);
  if (!validUuid(requestId) || !validUuid(tenantId)) fail('Request and provider workspace identifiers are required.');
  await requireProviderWorkspace(account.id, tenantId, 'request:respond');
  const quoteType = ['fixed','estimate','consultation'].includes(payload.quoteType) ? payload.quoteType : 'fixed';
  const amount = payload.amountMinor == null || payload.amountMinor === '' ? null : Number(payload.amountMinor);
  const currency = clean(payload.currency, 3).toUpperCase();
  if (quoteType === 'consultation') {
    if (amount !== null) fail('Consultation-only quotes must not include an amount.');
  } else if (!Number.isSafeInteger(amount) || amount < 0 || !validCurrency(currency)) fail('Provide a non-negative amount in minor units and a valid ISO currency.');
  const message = clean(payload.message, 2500);
  const validUntil = payload.validUntil ? new Date(payload.validUntil) : null;
  if (validUntil && Number.isNaN(validUntil.getTime())) fail('Quote validity date is invalid.');
  const quoteId = id();
  return withContext({ accountId: account.id, tenantId }, async client => {
    const request = await client.query(
      `SELECT id,status,customer_account_id,seller_tenant_id FROM matrix_service_requests
       WHERE id=$1 AND status IN ('submitted','quoting') FOR UPDATE`, [requestId]
    );
    if (!request.rowCount) fail('This request is not open for quotations.', 404);
    if (request.rows[0].customer_account_id === account.id) fail('You cannot quote your own request.', 403);
    if (request.rows[0].seller_tenant_id && request.rows[0].seller_tenant_id !== tenantId) fail('This request is already assigned to another provider.', 409);
    const quote = await client.query(
      `INSERT INTO matrix_request_quotes(id,request_id,seller_tenant_id,quote_type,amount_minor,currency,message,valid_until)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [quoteId, requestId, tenantId, quoteType, amount, quoteType === 'consultation' ? null : currency, message, validUntil]
    );
    await client.query(
      `INSERT INTO matrix_request_events(id,request_id,actor_account_id,actor_tenant_id,event_type,from_status,to_status)
       VALUES($1,$2,$3,$4,'quote.created',$5,$5)`, [id(), requestId, account.id, tenantId, request.rows[0].status]
    );
    return quote.rows[0];
  });
}

async function decideQuote(account, quoteId, payload) {
  if (!validUuid(quoteId)) fail('Invalid quote identifier.');
  const decision = clean(payload.decision, 12);
  if (!['accept','reject'].includes(decision)) fail('Decision must be accept or reject.');
  return withContext({ accountId: account.id }, async client => {
    const found = await client.query(
      `SELECT q.*,r.id AS request_id,r.customer_account_id,r.status AS request_status,r.request_reference
       FROM matrix_request_quotes q JOIN matrix_service_requests r ON r.id=q.request_id
       WHERE q.id=$1 AND r.customer_account_id=$2 FOR UPDATE OF q,r`, [quoteId, account.id]
    );
    if (!found.rowCount) fail('Quote not found for this account.', 404);
    const quote = found.rows[0];
    if (quote.status !== 'sent' || !['submitted','quoting'].includes(quote.request_status)) fail('This quote can no longer be selected.', 409);
    if (decision === 'reject') {
      await client.query("UPDATE matrix_request_quotes SET status='rejected',updated_at=NOW() WHERE id=$1", [quoteId]);
      await client.query(
        `INSERT INTO matrix_request_events(id,request_id,actor_account_id,event_type,details)
         VALUES($1,$2,$3,'quote.rejected',$4::jsonb)`, [id(), quote.request_id, account.id, JSON.stringify({ quoteId })]
      );
      return { decision, quoteId, order: null };
    }
    const orderId = id();
    const orderRef = reference('OWM-O');
    const requiresPayment = quote.amount_minor !== null && Number(quote.amount_minor) > 0;
    const initialOrderStatus = requiresPayment ? 'awaiting_payment' : 'confirmed';
    const initialPaymentStatus = requiresPayment ? 'not_paid' : 'not_required';
    const order = await client.query(
      `INSERT INTO matrix_global_orders(id,order_reference,request_id,quote_id,customer_account_id,seller_tenant_id,total_minor,currency,status,payment_status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT(request_id) DO NOTHING RETURNING *`,
      [orderId, orderRef, quote.request_id, quoteId, account.id, quote.seller_tenant_id,
        quote.amount_minor, quote.currency, initialOrderStatus, initialPaymentStatus]
    );
    if (!order.rowCount) fail('An order already exists for this request.', 409);
    await client.query("UPDATE matrix_request_quotes SET status=CASE WHEN id=$1 THEN 'accepted' ELSE 'rejected' END,updated_at=NOW() WHERE request_id=$2 AND status='sent'", [quoteId, quote.request_id]);
    await client.query("UPDATE matrix_service_requests SET status='accepted',seller_tenant_id=$2,updated_at=NOW() WHERE id=$1", [quote.request_id, quote.seller_tenant_id]);
    await client.query(
      `INSERT INTO matrix_request_events(id,request_id,actor_account_id,actor_tenant_id,event_type,from_status,to_status,details)
       VALUES($1,$2,$3,$4,'quote.accepted',$5,'accepted',$6::jsonb)`,
      [id(), quote.request_id, account.id, quote.seller_tenant_id, quote.request_status, JSON.stringify({ quoteId, orderId })]
    );
    await client.query(
      `INSERT INTO matrix_global_order_events(id,order_id,actor_account_id,event_type,to_status,details)
       VALUES($1,$2,$3,'order.created',$5,$4::jsonb)`,
      [id(), orderId, account.id, JSON.stringify({ source: 'accepted_quote', paymentStatus: order.rows[0].payment_status }), initialOrderStatus]
    );
    return { decision, quoteId, order: order.rows[0], paymentNotice: order.rows[0].payment_status === 'not_paid' ? 'No payment was processed. A licensed payment integration is required before settlement.' : 'No payment is required for this consultation/free quotation.' };
  });
}

async function listOrders(account, tenantId = '') {
  if (tenantId) await requireProviderWorkspace(account.id, tenantId, 'order:view');
  return withContext({ accountId: account.id, tenantId: tenantId || '' }, async client => {
    const result = tenantId
      ? await client.query('SELECT * FROM matrix_global_orders WHERE seller_tenant_id=$1 ORDER BY created_at DESC LIMIT 100', [tenantId])
      : await client.query('SELECT * FROM matrix_global_orders WHERE customer_account_id=$1 ORDER BY created_at DESC LIMIT 100', [account.id]);
    return result.rows;
  });
}

async function changeOrderStatus(account, orderId, payload) {
  if (!validUuid(orderId)) fail('Invalid order identifier.');
  const tenantId = clean(payload.tenantId, 64);
  const next = clean(payload.status, 30);
  if (!['in_progress','completed','cancelled','disputed'].includes(next)) fail('Unsupported order state transition.');
  const sellerAction = Boolean(tenantId);
  if (sellerAction) await requireProviderWorkspace(account.id, tenantId, 'order:manage');
  return withContext({ accountId: account.id, tenantId: sellerAction ? tenantId : '' }, async client => {
    const found = await client.query('SELECT * FROM matrix_global_orders WHERE id=$1 FOR UPDATE', [orderId]);
    if (!found.rowCount) fail('Order not found.', 404);
    const order = found.rows[0];
    if (sellerAction && order.seller_tenant_id !== tenantId) fail('Order does not belong to this provider workspace.', 403);
    if (!sellerAction && order.customer_account_id !== account.id) fail('Order does not belong to this account.', 403);
    let allowed = false;
    if (!sellerAction && next === 'cancelled') allowed = ['awaiting_payment','confirmed'].includes(order.status);
    if (!sellerAction && next === 'disputed') allowed = ['confirmed','in_progress','completed'].includes(order.status);
    if (sellerAction && next === 'in_progress') allowed = order.status === 'confirmed' && order.payment_status !== 'not_paid' && order.payment_status !== 'failed';
    if (sellerAction && next === 'completed') allowed = order.status === 'in_progress';
    if (sellerAction && next === 'cancelled') allowed = ['awaiting_payment','confirmed','in_progress'].includes(order.status);
    if (!allowed) fail('This transition is not allowed in the current order or payment state.', 409);
    const updated = await client.query('UPDATE matrix_global_orders SET status=$2,updated_at=NOW() WHERE id=$1 RETURNING *', [orderId, next]);
    await client.query(
      `INSERT INTO matrix_global_order_events(id,order_id,actor_account_id,actor_tenant_id,event_type,from_status,to_status)
       VALUES($1,$2,$3,$4,$5,$6,$7)`, [id(), orderId, account.id, sellerAction ? tenantId : null, `order.${next}`, order.status, next]
    );
    if (next === 'completed') await client.query("UPDATE matrix_service_requests SET status='completed',updated_at=NOW() WHERE id=$1", [order.request_id]);
    if (next === 'cancelled') await client.query("UPDATE matrix_service_requests SET status='cancelled',updated_at=NOW() WHERE id=$1", [order.request_id]);
    if (next === 'disputed') await client.query("UPDATE matrix_service_requests SET status='disputed',updated_at=NOW() WHERE id=$1", [order.request_id]);
    if (next === 'in_progress') await client.query("UPDATE matrix_service_requests SET status='in_progress',updated_at=NOW() WHERE id=$1", [order.request_id]);
    return updated.rows[0];
  });
}

async function listMessages(account, requestId, tenantId = '') {
  if (!validUuid(requestId)) fail('Invalid request identifier.');
  if (tenantId) await requireProviderWorkspace(account.id, tenantId, 'request:manage');
  return withContext({ accountId: account.id, tenantId: tenantId || '' }, async client => {
    const allowed = await client.query('SELECT id FROM matrix_service_requests WHERE id=$1 AND (customer_account_id=$2 OR seller_tenant_id=$3)', [requestId, account.id, tenantId || null]);
    if (!allowed.rowCount) fail('Request conversation not found.', 404);
    const messages = await client.query(
      `SELECT m.id,m.sender_account_id,m.sender_tenant_id,a.display_name AS sender_name,m.body,m.created_at
       FROM matrix_request_messages m JOIN matrix_accounts a ON a.id=m.sender_account_id
       WHERE m.request_id=$1 ORDER BY m.created_at ASC LIMIT 300`, [requestId]
    );
    return messages.rows;
  });
}

async function sendMessage(account, requestId, payload) {
  if (!validUuid(requestId)) fail('Invalid request identifier.');
  const tenantId = clean(payload.tenantId, 64);
  const body = clean(payload.body, 5000);
  if (!body) fail('Message cannot be empty.');
  if (tenantId) await requireProviderWorkspace(account.id, tenantId, 'request:manage');
  return withContext({ accountId: account.id, tenantId: tenantId || '' }, async client => {
    const request = await client.query('SELECT id,customer_account_id,seller_tenant_id FROM matrix_service_requests WHERE id=$1', [requestId]);
    if (!request.rowCount) fail('Request conversation not found.', 404);
    const row = request.rows[0];
    if (tenantId ? row.seller_tenant_id !== tenantId : row.customer_account_id !== account.id) fail('You are not a participant in this conversation.', 403);
    const result = await client.query(
      `INSERT INTO matrix_request_messages(id,request_id,sender_account_id,sender_tenant_id,body)
       VALUES($1,$2,$3,$4,$5) RETURNING id,request_id,sender_account_id,sender_tenant_id,body,created_at`,
      [id(), requestId, account.id, tenantId || null, body]
    );
    return result.rows[0];
  });
}

function requirePlatformAdmin(account) {
  const allowed = String(process.env.OWM_PLATFORM_ADMIN_EMAILS || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
  if (!account?.email || !allowed.includes(String(account.email).toLowerCase())) fail('Platform operations access is not enabled for this account.', 403);
}

async function updateSourceAccess(account, sourceId, payload) {
  requirePlatformAdmin(account);
  const accessState = clean(payload.accessState, 40);
  const allowedStates = ['catalog_only','reference_only','standard_only','access_review_required','credentials_required','partner_contract_required','paused'];
  if (!allowedStates.includes(accessState)) fail('Only non-connected source states can be set manually. A connected state requires a verified connector handshake.');
  const notes = clean(payload.notes,1000);
  const licenseName = clean(payload.licenseName,180) || null;
  const licenseUrl = clean(payload.licenseUrl,500);
  if (licenseUrl && !/^https:\/\//i.test(licenseUrl)) fail('License URL must use HTTPS.');
  return withContext({accountId:account.id},async client=>{
    const result=await client.query(
      `UPDATE matrix_global_sources SET access_state=$2,notes=$3,license_name=COALESCE($4,license_name),license_url=COALESCE($5,license_url),updated_at=NOW() WHERE id=$1 RETURNING id,name,access_state,notes,license_name,license_url,updated_at`,
      [clean(sourceId,100),accessState,notes,licenseName,licenseUrl||null]
    );
    if(!result.rowCount)fail('Source record not found.',404);
    await client.query('INSERT INTO matrix_global_admin_events(id,admin_account_id,event_type,target_type,target_id,details) VALUES($1,$2,$3,$4,$5,$6::jsonb)',[id(),account.id,'source.access_updated','source',sourceId,JSON.stringify({accessState})]);
    return result.rows[0];
  });
}

async function updateCountryReadiness(account,payload) {
  requirePlatformAdmin(account);
  const country=clean(payload.countryCode,2).toUpperCase();
  const taxonomyId=clean(payload.taxonomyId,100);
  const readinessState=clean(payload.readinessState,30);
  const legalReviewState=clean(payload.legalReviewState,30);
  const isPublic=payload.isPublic===true;
  const states=['not_assessed','catalog_only','source_available','provider_available','operational','restricted','unavailable'];
  if(!/^[A-Z]{2}$/.test(country))fail('Use a two-letter ISO country code.');
  const group=TAXONOMY.groups.find(item=>item.id===taxonomyId); if(!group)fail('Choose a valid global service category.');
  if(!states.includes(readinessState))fail('Invalid country-readiness state.');
  if(!['not_assessed','pending','approved','restricted'].includes(legalReviewState))fail('Invalid legal review state.');
  const asArray=(value,label,max=30)=>{if(value==null)return[];if(!Array.isArray(value)||value.length>max||value.some(item=>typeof item!=='string'||!item.trim()||item.length>160))fail(`${label} must be a bounded list of strings.`);return [...new Set(value.map(item=>item.trim()))];};
  const dataSources=asArray(payload.dataSources,'Data sources');
  const languages=asArray(payload.languages,'Languages');
  const paymentMethods=asArray(payload.paymentMethods,'Payment methods');
  const shippingMethods=asArray(payload.shippingMethods,'Shipping methods');
  const notes=clean(payload.readinessNotes,2000);
  if(isPublic&&(readinessState==='not_assessed'||legalReviewState!=='approved'))fail('Public country-readiness records require a completed approved legal review.');
  if(readinessState==='operational'&&(!isPublic||legalReviewState!=='approved'||!dataSources.length||!languages.length))fail('Operational readiness requires public approval, an approved legal review, source records and supported languages.');
  return withContext({accountId:account.id},async client=>{
    const categoryRows=await client.query('SELECT id FROM matrix_categories WHERE is_active=TRUE AND (id=ANY($1::text[]) OR slug=ANY($1::text[]))',[group.existingDomains||[]]);
    const categoryIds=categoryRows.rows.map(row=>row.id);
    const sourceRows= dataSources.length ? await client.query('SELECT id FROM matrix_global_sources WHERE id=ANY($1::text[])',[dataSources]) : {rows:[]};
    if(sourceRows.rows.length!==dataSources.length)fail('One or more data sources are not in the OWM source registry.');
    let providerCount=0,verifiedProviderCount=0;
    if(categoryIds.length){
      const counts=await client.query(
        `SELECT COUNT(DISTINCT t.id)::int AS provider_count,
                COUNT(DISTINCT t.id) FILTER (WHERE COALESCE(pp.verification_status,bp.verification_status,'unverified')='verified')::int AS verified_count
         FROM matrix_listings l JOIN matrix_services s ON s.id=l.service_id JOIN matrix_tenants t ON t.id=l.tenant_id
         LEFT JOIN matrix_provider_profiles pp ON pp.tenant_id=t.id LEFT JOIN matrix_business_profiles bp ON bp.tenant_id=t.id
         WHERE l.status='published' AND s.status='published' AND s.category_id=ANY($1::text[])
           AND COALESCE(s.country_code,pp.country_code,bp.country_code)=$2`,[categoryIds,country]);
      providerCount=Number(counts.rows[0]?.provider_count||0);verifiedProviderCount=Number(counts.rows[0]?.verified_count||0);
    }
    if(readinessState==='operational'&&providerCount<1)fail('This vertical has no published OWM provider listing in the selected country.');
    if(verifiedProviderCount>providerCount)fail('Invalid provider counts.');
    const result=await client.query(
      `INSERT INTO matrix_country_readiness(country_code,taxonomy_id,readiness_state,legal_review_state,data_sources,languages,payment_methods,shipping_methods,provider_count,verified_provider_count,readiness_notes,is_public,reviewed_by,reviewed_at,updated_at)
       VALUES($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7::jsonb,$8::jsonb,$9,$10,$11,$12,$13,CASE WHEN $12 THEN NOW() ELSE NULL END,NOW())
       ON CONFLICT(country_code,taxonomy_id) DO UPDATE SET readiness_state=EXCLUDED.readiness_state,legal_review_state=EXCLUDED.legal_review_state,data_sources=EXCLUDED.data_sources,languages=EXCLUDED.languages,payment_methods=EXCLUDED.payment_methods,shipping_methods=EXCLUDED.shipping_methods,provider_count=EXCLUDED.provider_count,verified_provider_count=EXCLUDED.verified_provider_count,readiness_notes=EXCLUDED.readiness_notes,is_public=EXCLUDED.is_public,reviewed_by=EXCLUDED.reviewed_by,reviewed_at=EXCLUDED.reviewed_at,updated_at=NOW() RETURNING *`,
      [country,taxonomyId,readinessState,legalReviewState,JSON.stringify(dataSources),JSON.stringify(languages),JSON.stringify(paymentMethods),JSON.stringify(shippingMethods),providerCount,verifiedProviderCount,notes,isPublic,account.id]);
    await client.query('INSERT INTO matrix_global_admin_events(id,admin_account_id,event_type,target_type,target_id,details) VALUES($1,$2,$3,$4,$5,$6::jsonb)',[id(),account.id,'country_readiness.updated','country_readiness',`${country}:${taxonomyId}`,JSON.stringify({readinessState,legalReviewState,isPublic,providerCount,verifiedProviderCount})]);
    return result.rows[0];
  });
}

async function listVerificationsForAdmin(account,filters={}) {
  requirePlatformAdmin(account);
  const status=clean(filters.status,20);
  return withContext({accountId:account.id},async client=>{
    await client.query("SELECT set_config('matrix.platform_admin','true',true)");
    const result=await client.query(
      `SELECT v.id,v.tenant_id,v.submitted_by,v.verification_type,v.issuing_country,v.status,v.reviewer_account_id,v.reviewer_note,v.expires_at,v.created_at,v.updated_at,t.display_name AS workspace_name,t.tenant_type,a.display_name AS submitter_name
       FROM matrix_verification_records v JOIN matrix_tenants t ON t.id=v.tenant_id JOIN matrix_accounts a ON a.id=v.submitted_by
       WHERE ($1='' OR v.status=$1) ORDER BY v.created_at DESC LIMIT 200`,[status]);
    return result.rows;
  });
}

async function reviewVerification(account,recordId,payload) {
  requirePlatformAdmin(account);
  if(!validUuid(recordId))fail('Invalid verification record identifier.');
  const status=clean(payload.status,20);
  if(!['under_review','verified','rejected','expired'].includes(status))fail('Unsupported verification review status.');
  const note=clean(payload.reviewerNote,2000);
  return withContext({accountId:account.id},async client=>{
    await client.query("SELECT set_config('matrix.platform_admin','true',true)");
    const result=await client.query('UPDATE matrix_verification_records SET status=$2,reviewer_account_id=$3,reviewer_note=$4,updated_at=NOW() WHERE id=$1 RETURNING id,tenant_id,verification_type,status,reviewer_account_id,reviewer_note,expires_at,updated_at',[recordId,status,account.id,note]);
    if(!result.rowCount)fail('Verification record not found.',404);
    await client.query('INSERT INTO matrix_global_admin_events(id,admin_account_id,event_type,target_type,target_id,details) VALUES($1,$2,$3,$4,$5,$6::jsonb)',[id(),account.id,'verification.reviewed','verification',recordId,JSON.stringify({status})]);
    return result.rows[0];
  });
}

async function ensureVerticalService(client, tenantId, serviceId, taxonomyId) {
  if (!validUuid(serviceId)) fail('A valid OWM service identifier is required.');
  const group = TAXONOMY.groups.find(item => item.id === taxonomyId);
  const categories = await client.query(
    'SELECT id FROM matrix_categories WHERE is_active=TRUE AND (id=ANY($1::text[]) OR slug=ANY($1::text[]))',
    [group?.existingDomains || []]
  );
  const ids = categories.rows.map(row => row.id);
  if (!ids.length) fail('This vertical has no active OWM catalog mapping yet.', 409);
  const service = await client.query(
    `SELECT id,tenant_id,category_id FROM matrix_services WHERE id=$1 AND tenant_id=$2 AND category_id=ANY($3::text[])`,
    [serviceId, tenantId, ids]
  );
  if (!service.rowCount) fail('The service must belong to this workspace and the selected vertical.', 404);
}

async function savePropertyRecord(account, payload) {
  const tenantId = clean(payload.tenantId, 64);
  const serviceId = clean(payload.serviceId, 64);
  const propertyType = clean(payload.propertyType, 24);
  const transactionType = clean(payload.transactionType, 24);
  const countryCode = clean(payload.countryCode, 2).toUpperCase();
  const city = clean(payload.city, 120);
  const district = clean(payload.district, 120);
  const price = payload.priceMinor === '' || payload.priceMinor == null ? null : Number(payload.priceMinor);
  const currency = clean(payload.currency, 3).toUpperCase();
  const area = payload.areaValue == null || payload.areaValue === '' ? null : Number(payload.areaValue);
  const latitude = payload.latitude == null || payload.latitude === '' ? null : Number(payload.latitude);
  const longitude = payload.longitude == null || payload.longitude === '' ? null : Number(payload.longitude);
  const bedrooms = payload.bedrooms == null || payload.bedrooms === '' ? null : Number(payload.bedrooms);
  const bathrooms = payload.bathrooms == null || payload.bathrooms === '' ? null : Number(payload.bathrooms);
  const ownershipState = ['not_asserted','supporting_evidence_submitted'].includes(payload.ownershipClaimState) ? payload.ownershipClaimState : 'not_asserted';
  const evidenceRef = ownershipState === 'supporting_evidence_submitted' ? clean(payload.ownershipEvidenceReference, 300) : null;
  if (ownershipState === 'supporting_evidence_submitted' && !/^vault:\/\//i.test(evidenceRef || '')) fail('Evidence must be referenced through the secure vault; raw IDs and file URLs are not accepted.');
  const sourceId = clean(payload.sourceId, 100) || null;
  const sourceUrl = clean(payload.sourceRecordUrl, 500);
  const features = payload.propertyFeatures && typeof payload.propertyFeatures === 'object' && !Array.isArray(payload.propertyFeatures) ? payload.propertyFeatures : {};
  if (!validUuid(tenantId) || !validUuid(serviceId)) fail('A valid provider workspace and service are required.');
  if (!['residential','commercial','office','land','agricultural','warehouse','industrial','hospitality','mixed_use','other'].includes(propertyType)) fail('Unsupported property type.');
  if (!['sale','long_rent','short_stay','commercial_lease'].includes(transactionType)) fail('Unsupported property transaction type.');
  if (!/^[A-Z]{2}$/.test(countryCode) || city.length < 2) fail('A valid country code and city are required.');
  if (price !== null && (!Number.isSafeInteger(price) || price < 0 || !validCurrency(currency))) fail('Property price must use non-negative minor units and a three-letter currency.');
  if (area !== null && (!Number.isFinite(area) || area <= 0 || !['sqm','sqft','acre','hectare'].includes(payload.areaUnit))) fail('Provide a positive area and supported area unit.');
  if (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) fail('Latitude is invalid.');
  if (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) fail('Longitude is invalid.');
  if (bedrooms !== null && (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 100)) fail('Bedroom count is invalid.');
  if (bathrooms !== null && (!Number.isInteger(bathrooms) || bathrooms < 0 || bathrooms > 100)) fail('Bathroom count is invalid.');
  if (ownershipState === 'supporting_evidence_submitted' && !/^vault:\/\/[A-Za-z0-9._:/-]{6,280}$/.test(evidenceRef)) fail('Ownership evidence must be an opaque secure-vault reference.');
  if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) fail('Source URL must use HTTPS.');
  if (payload.rentPeriod && !['day','week','month','year'].includes(payload.rentPeriod)) fail('Unsupported rent period.');
  if (payload.sourceUpdatedAt && Number.isNaN(new Date(payload.sourceUpdatedAt).getTime())) fail('Source update date is invalid.');
  if (JSON.stringify(features).length > 12000) fail('Property features exceed the allowed size.');
  await requireProviderWorkspace(account.id, tenantId, 'service:manage');
  const recordId = id();
  return withContext({ accountId: account.id, tenantId }, async client => {
    await ensureVerticalService(client, tenantId, serviceId, 'real-estate-housing');
    if (sourceId) { const source = await client.query('SELECT id FROM matrix_global_sources WHERE id=$1',[sourceId]); if (!source.rowCount) fail('Unknown data source.'); }
    const result = await client.query(
      `INSERT INTO matrix_property_records
       (id,tenant_id,service_id,property_type,transaction_type,country_code,city,district,price_minor,currency,rent_period,area_value,area_unit,bedrooms,bathrooms,furnished,property_features,latitude,longitude,source_id,source_record_url,source_updated_at,ownership_claim_state,ownership_evidence_reference)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18,$19,$20,$21,$22,$23,$24)
       ON CONFLICT(service_id) DO UPDATE SET property_type=EXCLUDED.property_type,transaction_type=EXCLUDED.transaction_type,country_code=EXCLUDED.country_code,city=EXCLUDED.city,district=EXCLUDED.district,price_minor=EXCLUDED.price_minor,currency=EXCLUDED.currency,rent_period=EXCLUDED.rent_period,area_value=EXCLUDED.area_value,area_unit=EXCLUDED.area_unit,bedrooms=EXCLUDED.bedrooms,bathrooms=EXCLUDED.bathrooms,furnished=EXCLUDED.furnished,property_features=EXCLUDED.property_features,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,source_id=EXCLUDED.source_id,source_record_url=EXCLUDED.source_record_url,source_updated_at=EXCLUDED.source_updated_at,ownership_claim_state=EXCLUDED.ownership_claim_state,ownership_evidence_reference=EXCLUDED.ownership_evidence_reference,updated_at=NOW()
       WHERE matrix_property_records.tenant_id=EXCLUDED.tenant_id RETURNING *`,
      [recordId,tenantId,serviceId,propertyType,transactionType,countryCode,city,district||null,price,price===null?null:currency,
       payload.rentPeriod || null,area,payload.areaUnit || null,bedrooms,bathrooms,typeof payload.furnished==='boolean'?payload.furnished:null,
       JSON.stringify(features),latitude,longitude,sourceId,sourceUrl||null,payload.sourceUpdatedAt?new Date(payload.sourceUpdatedAt):null,ownershipState,evidenceRef||null]
    );
    if (!result.rowCount) fail('Property record belongs to a different workspace.', 409);
    return result.rows[0];
  });
}

async function searchProperties(filters = {}) {
  const country = clean(filters.countryCode,2).toUpperCase();
  const city = clean(filters.city,120);
  const q = clean(filters.q,120);
  const propertyType = clean(filters.propertyType,24);
  const transactionType = clean(filters.transactionType,24);
  return withContext({}, async client => {
    const values = [];
    const where = ["l.status='published'","s.status='published'","t.status='active'"];
    if (country) { if (!/^[A-Z]{2}$/.test(country)) fail('Use a two-letter country code.'); values.push(country); where.push(`p.country_code=$${values.length}`); }
    if (city) { values.push(`%${city}%`); where.push(`p.city ILIKE $${values.length}`); }
    if (propertyType) { values.push(propertyType); where.push(`p.property_type=$${values.length}`); }
    if (transactionType) { values.push(transactionType); where.push(`p.transaction_type=$${values.length}`); }
    if (q) { values.push(`%${q}%`); where.push(`(s.title ILIKE $${values.length} OR s.description ILIKE $${values.length} OR p.city ILIKE $${values.length} OR COALESCE(p.district,'') ILIKE $${values.length})`); }
    values.push(50);
    const result = await client.query(
      `SELECT p.*,s.title AS service_title,s.description AS service_description,l.id AS listing_id,l.slug AS listing_slug,
              t.display_name AS provider_name,COALESCE(pp.verification_status,bp.verification_status,'unverified') AS provider_verification
       FROM matrix_property_records p JOIN matrix_services s ON s.id=p.service_id
       JOIN matrix_listings l ON l.service_id=s.id JOIN matrix_tenants t ON t.id=p.tenant_id
       LEFT JOIN matrix_provider_profiles pp ON pp.tenant_id=t.id LEFT JOIN matrix_business_profiles bp ON bp.tenant_id=t.id
       WHERE ${where.join(' AND ')} ORDER BY l.published_at DESC NULLS LAST LIMIT $${values.length}`,
      values
    );
    return { data: result.rows, count: result.rowCount, message: 'Only published OWM property listings are returned. Ownership is not asserted unless separately established by authorized evidence review.' };
  });
}

async function saveEducationProgram(account, payload) {
  const tenantId = clean(payload.tenantId,64);
  const serviceId = clean(payload.serviceId,64);
  const institutionName = clean(payload.institutionName,180);
  const institutionCountry = clean(payload.institutionCountry,2).toUpperCase();
  const programName = clean(payload.programName,180);
  const degreeLevel = clean(payload.degreeLevel,24);
  const deliveryMode = clean(payload.deliveryMode,24);
  const tuition = payload.tuitionMinor == null || payload.tuitionMinor === '' ? null : Number(payload.tuitionMinor);
  const currency = clean(payload.currency,3).toUpperCase();
  const officialUrl = clean(payload.officialProgramUrl,500);
  const sourceUrl = clean(payload.sourceRecordUrl,500);
  const sourceId = clean(payload.sourceId,100) || null;
  if (!validUuid(tenantId) || !validUuid(serviceId)) fail('A valid provider workspace and service are required.');
  if (institutionName.length < 2 || programName.length < 2 || !/^[A-Z]{2}$/.test(institutionCountry)) fail('Institution, program and country are required.');
  if (!['certificate','diploma','associate','bachelor','master','doctorate','short_course','vocational','other'].includes(degreeLevel)) fail('Unsupported degree or credential level.');
  if (!['on_campus','online','hybrid','distance','work_based'].includes(deliveryMode)) fail('Unsupported delivery mode.');
  if (tuition !== null && (!Number.isSafeInteger(tuition) || tuition < 0 || !validCurrency(currency))) fail('Tuition must use non-negative minor units and a three-letter currency.');
  if (officialUrl && !/^https:\/\//i.test(officialUrl)) fail('Official program URL must use HTTPS.');
  if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) fail('Source URL must use HTTPS.');
  if (payload.feePeriod && !['total','year','semester','month','course'].includes(payload.feePeriod)) fail('Unsupported tuition fee period.');
  if (payload.sourceUpdatedAt && Number.isNaN(new Date(payload.sourceUpdatedAt).getTime())) fail('Source update date is invalid.');
  if (payload.applicationDeadline && !/^\d{4}-\d{2}-\d{2}$/.test(String(payload.applicationDeadline))) fail('Application deadline must use YYYY-MM-DD.');
  const duration = payload.durationMonths == null || payload.durationMonths === '' ? null : Number(payload.durationMonths);
  if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 240)) fail('Program duration is invalid.');
  await requireProviderWorkspace(account.id, tenantId, 'service:manage');
  const programId = id();
  return withContext({ accountId:account.id, tenantId }, async client => {
    await ensureVerticalService(client,tenantId,serviceId,'education-universities-skills');
    if (sourceId) { const source = await client.query('SELECT id FROM matrix_global_sources WHERE id=$1',[sourceId]); if (!source.rowCount) fail('Unknown data source.'); }
    const result = await client.query(
      `INSERT INTO matrix_education_programs
       (id,tenant_id,service_id,institution_name,institution_country,program_name,degree_level,subject_area,delivery_mode,language_code,duration_months,tuition_minor,currency,fee_period,intake_label,application_deadline,official_program_url,source_id,source_record_url,source_updated_at,institution_confirmation_state,qualification_recognition_note)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,'not_confirmed',$21)
       ON CONFLICT(service_id) DO UPDATE SET institution_name=EXCLUDED.institution_name,institution_country=EXCLUDED.institution_country,program_name=EXCLUDED.program_name,degree_level=EXCLUDED.degree_level,subject_area=EXCLUDED.subject_area,delivery_mode=EXCLUDED.delivery_mode,language_code=EXCLUDED.language_code,duration_months=EXCLUDED.duration_months,tuition_minor=EXCLUDED.tuition_minor,currency=EXCLUDED.currency,fee_period=EXCLUDED.fee_period,intake_label=EXCLUDED.intake_label,application_deadline=EXCLUDED.application_deadline,official_program_url=EXCLUDED.official_program_url,source_id=EXCLUDED.source_id,source_record_url=EXCLUDED.source_record_url,source_updated_at=EXCLUDED.source_updated_at,qualification_recognition_note=EXCLUDED.qualification_recognition_note,updated_at=NOW()
       WHERE matrix_education_programs.tenant_id=EXCLUDED.tenant_id RETURNING *`,
      [programId,tenantId,serviceId,institutionName,institutionCountry,programName,degreeLevel,clean(payload.subjectArea,160)||null,deliveryMode,clean(payload.languageCode,12)||null,duration,tuition,tuition===null?null:currency,payload.feePeriod||null,clean(payload.intakeLabel,120)||null,payload.applicationDeadline||null,officialUrl||null,sourceId,sourceUrl||null,payload.sourceUpdatedAt?new Date(payload.sourceUpdatedAt):null,clean(payload.qualificationRecognitionNote,2000)]
    );
    if (!result.rowCount) fail('Education program belongs to a different workspace.',409);
    return result.rows[0];
  });
}

async function searchEducationPrograms(filters = {}) {
  const country=clean(filters.countryCode,2).toUpperCase(), q=clean(filters.q,120), level=clean(filters.degreeLevel,24), mode=clean(filters.deliveryMode,24);
  return withContext({},async client=>{
    const values=[], where=["l.status='published'","s.status='published'","t.status='active'"];
    if(country){if(!/^[A-Z]{2}$/.test(country))fail('Use a two-letter ISO country code.');values.push(country);where.push(`e.institution_country=$${values.length}`);}
    if(level){values.push(level);where.push(`e.degree_level=$${values.length}`);}
    if(mode){values.push(mode);where.push(`e.delivery_mode=$${values.length}`);}
    if(q){values.push(`%${q}%`);where.push(`(e.institution_name ILIKE $${values.length} OR e.program_name ILIKE $${values.length} OR COALESCE(e.subject_area,'') ILIKE $${values.length} OR s.title ILIKE $${values.length})`);}
    values.push(50);
    const result=await client.query(
      `SELECT e.*,s.title AS service_title,l.id AS listing_id,l.slug AS listing_slug,t.display_name AS provider_name,
              COALESCE(pp.verification_status,bp.verification_status,'unverified') AS provider_verification
       FROM matrix_education_programs e JOIN matrix_services s ON s.id=e.service_id
       JOIN matrix_listings l ON l.service_id=s.id JOIN matrix_tenants t ON t.id=e.tenant_id
       LEFT JOIN matrix_provider_profiles pp ON pp.tenant_id=t.id LEFT JOIN matrix_business_profiles bp ON bp.tenant_id=t.id
       WHERE ${where.join(' AND ')} ORDER BY l.published_at DESC NULLS LAST LIMIT $${values.length}`,
      values
    );
    return {data:result.rows,count:result.rowCount,message:'Only published OWM program listings are returned. Institution confirmation and qualification recognition remain separate review states.'};
  });
}

module.exports = {
  taxonomy, overview, globalSearch, listSources, countryReadiness, addServiceProvenance, listServiceProvenance, createRequest, listRequests,
  getRequest, createQuote, decideQuote, listOrders, changeOrderStatus,
  listMessages, sendMessage, savePropertyRecord, searchProperties, saveEducationProgram, searchEducationPrograms,
  updateSourceAccess, updateCountryReadiness, submitVerificationRecord, listVerificationsForAdmin, reviewVerification,
  _taxonomyIds: TAXONOMY_IDS
};
