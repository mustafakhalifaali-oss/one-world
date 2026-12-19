'use strict';

// Additive Wave 03–08 application layer. It extends the existing Matrix identity,
// tenancy, marketplace and PostgreSQL repository without replacing legacy routes.
const crypto = require('crypto');
const identity = require('./identity');
const { withContext } = require('./db');
const { id } = require('./security');
const { requirePermission } = require('./access');

const BASE = '/api/platform/expansion';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fail(message, status = 400) { throw Object.assign(new Error(message), { status }); }
function text(value, max = 2000) { return String(value == null ? '' : value).trim().slice(0, max); }
function uuid(value, field = 'identifier') { const valueText = String(value || ''); if (!UUID_RE.test(valueText)) fail(`A valid ${field} is required.`); return valueText; }
function send(res, status, payload) {
  if (res.writableEnded || res.destroyed) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(payload));
}
async function readBody(req) {
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 512 * 1024) fail('Request body exceeds 512 KB.', 413);
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  let parsed;
  try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch (_) { fail('Request body must contain valid JSON.', 400); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) fail('Request body must be a JSON object.', 400);
  return parsed;
}
async function requireAccount(req) {
  const account = await identity.authenticate(req);
  if (!account) fail('Authentication required.', 401);
  return account;
}
function limit(value, fallback = 40, max = 100) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.max(1, Math.min(number, max)) : fallback;
}
function reference(prefix) { return `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`; }
function safeUrl(value) {
  if (!value) return null;
  try { const url = new URL(String(value)); return url.protocol === 'https:' ? url.href.slice(0, 500) : null; }
  catch (_) { return null; }
}
async function notify(client, accountId, type, title, body, actionUrl = null) {
  if (!accountId) return;
  await client.query(
    `INSERT INTO matrix_notifications(id,account_id,notification_type,title,body,action_url)
     VALUES($1,$2,$3,$4,$5,$6)`,
    [id(), accountId, text(type, 60), text(title, 160), text(body, 600), safeAction(actionUrl)]
  );
}
function safeAction(value) {
  const action = text(value, 240);
  return action.startsWith('/platform/') ? action : null;
}
async function requireTenantPermission(account, tenantId, permission) {
  const validTenant = uuid(tenantId, 'workspace identifier');
  if (!await requirePermission(account.id, validTenant, permission)) fail('Workspace permission is required.', 403);
  return validTenant;
}
async function getOrderForCustomer(account, orderId) {
  return withContext({ accountId: account.id }, async client => {
    const result = await client.query('SELECT * FROM matrix_orders WHERE id=$1 AND customer_account_id=$2', [orderId, account.id]);
    return result.rows[0] || null;
  });
}

const CAPABILITIES = Object.freeze([
  { wave: '03', module: 'Identity & Business', state: 'implemented', features: ['Account profiles', 'Workspace membership', 'Tenant roles', 'Consent records'] },
  { wave: '04', module: 'Marketplace', state: 'implemented', features: ['Favorites', 'Verified-transaction review submissions', 'Quote requests', 'Listing reputation'] },
  { wave: '05', module: 'Orders & Fulfillment', state: 'implemented', features: ['Order lifecycle', 'Seller fulfillment updates', 'Order event history'] },
  { wave: '06', module: 'Commerce & Finance', state: 'foundation_ready', features: ['Payment intents', 'Invoices', 'Subscriptions', 'Ledger schema', 'Provider activation required for money movement'] },
  { wave: '07', module: 'Communications & AI', state: 'foundation_ready', features: ['Conversations', 'Messages', 'Notifications', 'Support tickets', 'AI task orchestration awaiting provider'] },
  { wave: '08', module: 'Trust & Integration Operations', state: 'foundation_ready', features: ['Reports', 'Verification cases', 'Connector registry', 'Webhook event store', 'Outbox and idempotency foundation'] }
]);

async function handle(req, res, url) {
  if (!url.pathname.startsWith(`${BASE}/`) && url.pathname !== BASE) return false;
  const route = url.pathname.slice(BASE.length) || '/';
  try {
    if (req.method === 'GET' && route === '/capabilities') {
      return send(res, 200, { platform: 'One World Matrix', build: 'Wave 03–08', capabilities: CAPABILITIES, paymentsLive: false, aiProviderLive: false, externalProvidersActivated: false });
    }

    const account = await requireAccount(req);

    // Wave 03 — identity, account profile, consent and unified dashboard.
    if (req.method === 'GET' && route === '/account/profile') {
      const profile = await withContext({ accountId: account.id }, async client => {
        await client.query('INSERT INTO matrix_account_profiles(account_id) VALUES($1) ON CONFLICT(account_id) DO NOTHING', [account.id]);
        const result = await client.query(
          `SELECT a.id,a.email,a.display_name,a.country_code,a.email_verified_at,a.created_at,
                  p.phone_e164,p.headline,p.bio,p.locale,p.timezone,p.avatar_url,p.country_code AS profile_country_code,p.updated_at
           FROM matrix_accounts a JOIN matrix_account_profiles p ON p.account_id=a.id WHERE a.id=$1`, [account.id]);
        return result.rows[0] || null;
      });
      return send(res, 200, { profile });
    }
    if (req.method === 'PUT' && route === '/account/profile') {
      const body = await readBody(req);
      const locale = ['en','ar','fr','es','de','pt','zh','hi'].includes(String(body.locale || '')) ? String(body.locale) : 'en';
      const timezone = body.timezone ? text(body.timezone, 80) : null;
      const phone = text(body.phoneE164, 24);
      if (phone && !/^\+[1-9]\d{6,14}$/.test(phone)) fail('Phone number must use international E.164 format.', 400);
      const name = text(body.displayName, 100);
      if (name && name.length < 2) fail('Display name must contain at least two characters.', 400);
      const country = text(body.countryCode, 2).toUpperCase();
      if (country && !/^[A-Z]{2}$/.test(country)) fail('Country code must be ISO alpha-2.', 400);
      const avatar = safeUrl(body.avatarUrl);
      if (body.avatarUrl && !avatar) fail('Avatar URL must use HTTPS.', 400);
      const result = await withContext({ accountId: account.id }, async client => {
        await client.query('INSERT INTO matrix_account_profiles(account_id) VALUES($1) ON CONFLICT(account_id) DO NOTHING', [account.id]);
        if (name) await client.query('UPDATE matrix_accounts SET display_name=$1, country_code=COALESCE($2,country_code), updated_at=NOW() WHERE id=$3', [name, country || null, account.id]);
        const updated = await client.query(
          `UPDATE matrix_account_profiles SET phone_e164=$1,headline=$2,bio=$3,locale=$4,timezone=COALESCE($5,timezone),
             avatar_url=COALESCE($6,avatar_url),country_code=COALESCE($7,country_code),updated_at=NOW()
           WHERE account_id=$8 RETURNING *`,
          [phone || null, text(body.headline, 160), text(body.bio, 1600), locale, timezone, avatar, country || null, account.id]);
        await client.query(
          `INSERT INTO matrix_audit_events(id,account_id,event_type,entity_type,entity_id,details)
           VALUES($1,$2,'account.profile.updated','account',$2,$3::jsonb)`,
          [id(), account.id, JSON.stringify({ fields: ['profile'] })]);
        return updated.rows[0];
      });
      return send(res, 200, { success: true, profile: result });
    }
    if (req.method === 'POST' && route === '/account/consents') {
      const body = await readBody(req);
      const type = String(body.consentType || '');
      if (!['terms','privacy','marketing','analytics'].includes(type)) fail('Unsupported consent type.', 400);
      const version = text(body.version, 40);
      if (!version || typeof body.granted !== 'boolean') fail('Consent version and an explicit granted value are required.', 400);
      const result = await withContext({ accountId: account.id }, async client => {
        const saved = await client.query(
          `INSERT INTO matrix_account_consents(id,account_id,consent_type,version,granted)
           VALUES($1,$2,$3,$4,$5) ON CONFLICT(account_id,consent_type,version)
           DO UPDATE SET granted=EXCLUDED.granted,captured_at=NOW() RETURNING *`,
          [id(), account.id, type, version, body.granted]);
        return saved.rows[0];
      });
      return send(res, 200, { consent: result });
    }
    if (req.method === 'GET' && route === '/dashboard') {
      const data = await withContext({ accountId: account.id }, async client => {
        const [orders, unread, conversations, tickets, favorites, tasks] = await Promise.all([
          client.query('SELECT COUNT(*)::int AS total FROM matrix_orders WHERE customer_account_id=$1', [account.id]),
          client.query('SELECT COUNT(*)::int AS total FROM matrix_notifications WHERE account_id=$1 AND read_at IS NULL', [account.id]),
          client.query('SELECT COUNT(*)::int AS total FROM matrix_conversations WHERE customer_account_id=$1', [account.id]),
          client.query("SELECT COUNT(*)::int AS total FROM matrix_support_tickets WHERE account_id=$1 AND status NOT IN ('resolved','closed')", [account.id]),
          client.query('SELECT COUNT(*)::int AS total FROM matrix_favorites WHERE account_id=$1', [account.id]),
          client.query('SELECT COUNT(*)::int AS total FROM matrix_ai_tasks WHERE account_id=$1', [account.id])
        ]);
        return { orders: orders.rows[0].total, unreadNotifications: unread.rows[0].total, conversations: conversations.rows[0].total, openSupportTickets: tickets.rows[0].total, favorites: favorites.rows[0].total, assistantTasks: tasks.rows[0].total };
      });
      return send(res, 200, { account, metrics: data, workspaces: await identity.workspaces(account.id) });
    }

    // Wave 04 — user-saved listings, verified-purchase reviews and quote workflow.
    if (req.method === 'GET' && route === '/favorites') {
      const rows = await withContext({ accountId: account.id }, async client => (await client.query(
        `SELECT f.created_at,l.id AS listing_id,l.slug,s.title AS service_title,o.title AS offer_title,
                o.price_type,o.amount_minor,o.currency,t.display_name AS seller_name
         FROM matrix_favorites f JOIN matrix_listings l ON l.id=f.listing_id
         JOIN matrix_services s ON s.id=l.service_id JOIN matrix_offers o ON o.id=l.offer_id
         JOIN matrix_tenants t ON t.id=l.tenant_id
         WHERE f.account_id=$1 ORDER BY f.created_at DESC LIMIT 100`, [account.id])).rows);
      return send(res, 200, { data: rows });
    }
    if (req.method === 'POST' && route === '/favorites') {
      const body = await readBody(req); const listingId = uuid(body.listingId, 'listing identifier');
      const saved = await withContext({ accountId: account.id }, async client => {
        const listing = await client.query("SELECT id FROM matrix_listings WHERE id=$1 AND status='published'", [listingId]);
        if (!listing.rowCount) fail('Published listing not found.', 404);
        await client.query('INSERT INTO matrix_favorites(account_id,listing_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [account.id, listingId]);
        return true;
      });
      return send(res, 201, { success: saved, listingId });
    }
    const favoriteDelete = route.match(/^\/favorites\/([0-9a-f-]+)$/i);
    if (req.method === 'DELETE' && favoriteDelete) {
      const listingId = uuid(favoriteDelete[1], 'listing identifier');
      await withContext({ accountId: account.id }, client => client.query('DELETE FROM matrix_favorites WHERE account_id=$1 AND listing_id=$2', [account.id, listingId]));
      return send(res, 200, { success: true });
    }
    const reviewsForListing = route.match(/^\/listings\/([0-9a-f-]+)\/reviews$/i);
    if (req.method === 'GET' && reviewsForListing) {
      const listingId = uuid(reviewsForListing[1], 'listing identifier');
      const rows = await withContext({ accountId: account.id }, async client => (await client.query(
        `SELECT r.id,r.rating,r.title,r.body,r.created_at,a.display_name AS reviewer_name
         FROM matrix_reviews r JOIN matrix_accounts a ON a.id=r.customer_account_id
         WHERE r.listing_id=$1 AND r.status='published' ORDER BY r.created_at DESC LIMIT 100`, [listingId])).rows);
      return send(res, 200, { data: rows, total: rows.length });
    }
    if (req.method === 'POST' && route === '/reviews') {
      const body = await readBody(req); const bookingId = uuid(body.bookingId, 'completed booking identifier');
      const rating = Number(body.rating); if (!Number.isInteger(rating) || rating < 1 || rating > 5) fail('Rating must be an integer from 1 to 5.', 400);
      const review = await withContext({ accountId: account.id }, async client => {
        const booking = await client.query("SELECT id,listing_id,seller_tenant_id FROM matrix_bookings WHERE id=$1 AND customer_account_id=$2 AND status='completed'", [bookingId, account.id]);
        if (!booking.rowCount) fail('A completed booking is required before submitting a review.', 409);
        const b = booking.rows[0];
        const result = await client.query(
          `INSERT INTO matrix_reviews(id,listing_id,booking_id,customer_account_id,seller_tenant_id,rating,title,body,status)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8,'pending') RETURNING id,rating,title,body,status,created_at`,
          [id(), b.listing_id, bookingId, account.id, b.seller_tenant_id, rating, text(body.title, 120), text(body.body, 2000)]);
        await notifySeller(client, b.seller_tenant_id, 'review.submitted', 'New review submitted', 'A customer submitted a review for your listing.', '/platform/control-center.html');
        return result.rows[0];
      });
      return send(res, 201, { review, moderation: 'pending' });
    }
    if (req.method === 'POST' && route === '/quotes') {
      const body = await readBody(req); const listingId = uuid(body.listingId, 'listing identifier');
      const message = text(body.message, 3000); if (message.length < 10) fail('Please describe the request in at least 10 characters.', 400);
      const desiredAt = body.desiredAt ? new Date(body.desiredAt) : null;
      if (desiredAt && Number.isNaN(desiredAt.getTime())) fail('Desired date is invalid.', 400);
      let budget = null; if (body.budgetMinor !== undefined && body.budgetMinor !== null && body.budgetMinor !== '') { try { budget = BigInt(String(body.budgetMinor)); } catch (_) { fail('Budget amount must be a whole number in minor currency units.', 400); } if (budget < 0n || budget > 9000000000000000n) fail('Budget amount is invalid.', 400); }
      const currency = text(body.currency, 3).toUpperCase(); if (budget !== null && !/^[A-Z]{3}$/.test(currency)) fail('A three-letter currency is required with the budget.', 400);
      const result = await withContext({ accountId: account.id }, async client => {
        const listing = await client.query(
          `SELECT l.id,l.tenant_id,l.offer_id FROM matrix_listings l WHERE l.id=$1 AND l.status='published'`, [listingId]);
        if (!listing.rowCount) fail('Published listing not found.', 404);
        const row = listing.rows[0];
        const saved = await client.query(
          `INSERT INTO matrix_quote_requests(id,customer_account_id,seller_tenant_id,listing_id,offer_id,message,desired_at,budget_minor,currency)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,status,created_at`,
          [id(), account.id, row.tenant_id, row.id, row.offer_id, message, desiredAt, budget === null ? null : budget.toString(), budget === null ? null : currency]);
        await notifySeller(client, row.tenant_id, 'quote.new', 'New quote request', 'A customer has requested a quote for your listing.', '/platform/control-center.html');
        return saved.rows[0];
      });
      return send(res, 201, { quote: result });
    }
    if (req.method === 'GET' && route === '/quotes') {
      const tenantId = url.searchParams.get('tenantId');
      let rows;
      if (tenantId) {
        const tenant = await requireTenantPermission(account, tenantId, 'booking:view');
        rows = await withContext({ accountId: account.id, tenantId: tenant }, async client => (await client.query(
          `SELECT q.*,a.display_name AS customer_name,s.title AS service_title
           FROM matrix_quote_requests q JOIN matrix_accounts a ON a.id=q.customer_account_id
           JOIN matrix_services s ON s.id=(SELECT service_id FROM matrix_listings WHERE id=q.listing_id)
           WHERE q.seller_tenant_id=$1 ORDER BY q.created_at DESC LIMIT 100`, [tenant])).rows);
      } else {
        rows = await withContext({ accountId: account.id }, async client => (await client.query(
          `SELECT q.*,s.title AS service_title FROM matrix_quote_requests q
           JOIN matrix_services s ON s.id=(SELECT service_id FROM matrix_listings WHERE id=q.listing_id)
           WHERE q.customer_account_id=$1 ORDER BY q.created_at DESC LIMIT 100`, [account.id])).rows);
      }
      return send(res, 200, { data: rows });
    }
    const quotePatch = route.match(/^\/quotes\/([0-9a-f-]+)$/i);
    if (req.method === 'PATCH' && quotePatch) {
      const body = await readBody(req); const quoteId = uuid(quotePatch[1], 'quote identifier');
      const tenantId = await requireTenantPermission(account, body.tenantId, 'booking:manage');
      const status = String(body.status || 'responded');
      if (!['responded','accepted','declined','closed'].includes(status)) fail('Unsupported quote status.', 400);
      const response = text(body.sellerResponse, 3000);
      const updated = await withContext({ accountId: account.id, tenantId }, async client => {
        const row = await client.query(
          `UPDATE matrix_quote_requests SET status=$1,seller_response=$2,updated_at=NOW()
           WHERE id=$3 AND seller_tenant_id=$4 RETURNING id,customer_account_id,status,seller_response`,
          [status, response, quoteId, tenantId]);
        if (!row.rowCount) fail('Quote request not found in this workspace.', 404);
        await notify(client, row.rows[0].customer_account_id, 'quote.updated', 'Quote request updated', 'The service provider responded to your quote request.', '/platform/control-center.html');
        return row.rows[0];
      });
      return send(res, 200, { quote: updated });
    }

    // Wave 05 — order lifecycle and seller fulfillment. Orders are not proof of payment.
    if (req.method === 'POST' && route === '/orders') {
      const body = await readBody(req); const listingId = uuid(body.listingId, 'listing identifier'); const offerId = uuid(body.offerId, 'offer identifier');
      const quantity = Number(body.quantity || 1); if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) fail('Quantity must be between 1 and 99.', 400);
      const customerNote = text(body.customerNote, 1200);
      const created = await withContext({ accountId: account.id }, async client => {
        const source = await client.query(
          `SELECT l.id,l.tenant_id,o.id AS offer_id,o.price_type,o.amount_minor,o.currency,o.title AS offer_title
           FROM matrix_listings l JOIN matrix_offers o ON o.id=l.offer_id
           WHERE l.id=$1 AND o.id=$2 AND l.status='published' AND o.status='active'`, [listingId, offerId]);
        if (!source.rowCount) fail('Active published listing and offer were not found.', 404);
        const row = source.rows[0];
        if (row.price_type === 'quote' || row.price_type === 'from') fail('This offer requires a quote request before checkout.', 409);
        const unit = BigInt(String(row.amount_minor || 0)); const total = unit * BigInt(quantity);
        if (total > 9000000000000000n) fail('Order total exceeds the supported amount.', 400);
        const orderId = id(); const ref = reference('OWM');
        const result = await client.query(
          `INSERT INTO matrix_orders(id,order_reference,customer_account_id,seller_tenant_id,listing_id,offer_id,quantity,unit_amount_minor,total_minor,currency,status,payment_status,fulfillment_status,customer_note)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'placed',$11,'pending',$12)
           RETURNING id,order_reference,status,payment_status,fulfillment_status,total_minor,currency,created_at`,
          [orderId, ref, account.id, row.tenant_id, listingId, offerId, quantity, unit.toString(), total.toString(), row.currency || 'USD', total === 0n ? 'not_started' : 'awaiting_provider', customerNote]);
        await client.query(
          `INSERT INTO matrix_order_events(id,order_id,actor_account_id,event_type,details)
           VALUES($1,$2,$3,'order.created',$4::jsonb)`, [id(), orderId, account.id, JSON.stringify({ quantity, source: 'platform' })]);
        await notifySeller(client, row.tenant_id, 'order.new', 'New order received', 'A new order has been placed. Payment is not confirmed until a payment provider settles it.', '/platform/control-center.html');
        return result.rows[0];
      });
      return send(res, 201, { order: created, payment: { state: created.total_minor === '0' ? 'not_required' : 'provider_activation_required' } });
    }
    if (req.method === 'GET' && route === '/orders') {
      const tenantId = url.searchParams.get('tenantId');
      const rows = tenantId
        ? await (async () => { const tenant = await requireTenantPermission(account, tenantId, 'booking:view'); return withContext({ accountId: account.id, tenantId: tenant }, async client => (await client.query(
            `SELECT o.*,s.title AS service_title,off.title AS offer_title,a.display_name AS customer_name
             FROM matrix_orders o JOIN matrix_listings l ON l.id=o.listing_id JOIN matrix_services s ON s.id=l.service_id
             JOIN matrix_offers off ON off.id=o.offer_id JOIN matrix_accounts a ON a.id=o.customer_account_id
             WHERE o.seller_tenant_id=$1 ORDER BY o.created_at DESC LIMIT 100`, [tenant])).rows); })()
        : await withContext({ accountId: account.id }, async client => (await client.query(
            `SELECT o.*,s.title AS service_title,off.title AS offer_title,t.display_name AS seller_name
             FROM matrix_orders o JOIN matrix_listings l ON l.id=o.listing_id JOIN matrix_services s ON s.id=l.service_id
             JOIN matrix_offers off ON off.id=o.offer_id JOIN matrix_tenants t ON t.id=o.seller_tenant_id
             WHERE o.customer_account_id=$1 ORDER BY o.created_at DESC LIMIT 100`, [account.id])).rows);
      return send(res, 200, { data: rows });
    }
    const cancelOrder = route.match(/^\/orders\/([0-9a-f-]+)\/cancel$/i);
    if (req.method === 'POST' && cancelOrder) {
      const orderId = uuid(cancelOrder[1], 'order identifier');
      const result = await withContext({ accountId: account.id }, async client => {
        const order = await client.query('SELECT id,status,payment_status FROM matrix_orders WHERE id=$1 AND customer_account_id=$2 FOR UPDATE', [orderId, account.id]);
        if (!order.rowCount) fail('Order not found.', 404);
        if (order.rows[0].payment_status === 'paid' || order.rows[0].payment_status === 'refunded') fail('Paid orders require the refund and dispute workflow.', 409);
        if (['fulfilled','cancelled','closed'].includes(order.rows[0].status)) fail('This order can no longer be cancelled.', 409);
        const updated = await client.query("UPDATE matrix_orders SET status='cancelled',fulfillment_status='cancelled',updated_at=NOW() WHERE id=$1 RETURNING id,status,fulfillment_status", [orderId]);
        await client.query(`INSERT INTO matrix_order_events(id,order_id,actor_account_id,event_type) VALUES($1,$2,$3,'order.cancelled')`, [id(), orderId, account.id]);
        return updated.rows[0];
      });
      return send(res, 200, { order: result });
    }
    const fulfillOrder = route.match(/^\/orders\/([0-9a-f-]+)\/fulfillment$/i);
    if (req.method === 'POST' && fulfillOrder) {
      const body = await readBody(req); const orderId = uuid(fulfillOrder[1], 'order identifier');
      const tenantId = await requireTenantPermission(account, body.tenantId, 'booking:manage');
      const next = String(body.status || 'processing');
      if (!['processing','fulfilled','cancelled'].includes(next)) fail('Unsupported fulfillment status.', 400);
      const updated = await withContext({ accountId: account.id, tenantId }, async client => {
        const order = await client.query('SELECT id,customer_account_id,status FROM matrix_orders WHERE id=$1 AND seller_tenant_id=$2 FOR UPDATE', [orderId, tenantId]);
        if (!order.rowCount) fail('Order not found in this workspace.', 404);
        if (order.rows[0].status === 'cancelled') fail('Cancelled orders cannot be fulfilled.', 409);
        const status = next === 'fulfilled' ? 'fulfilled' : next === 'cancelled' ? 'cancelled' : 'processing';
        const result = await client.query('UPDATE matrix_orders SET status=$1,fulfillment_status=$2,updated_at=NOW() WHERE id=$3 RETURNING id,status,fulfillment_status', [status, next, orderId]);
        await client.query('INSERT INTO matrix_order_events(id,order_id,actor_account_id,event_type,details) VALUES($1,$2,$3,$4,$5::jsonb)', [id(), orderId, account.id, `fulfillment.${next}`, JSON.stringify({ note: text(body.note, 500) })]);
        await notify(client, order.rows[0].customer_account_id, 'order.fulfillment', 'Order status updated', `Your order status is now ${next}.`, '/platform/control-center.html');
        return result.rows[0];
      });
      return send(res, 200, { order: updated });
    }
    const paymentIntent = route.match(/^\/orders\/([0-9a-f-]+)\/payment-intents$/i);
    if (req.method === 'POST' && paymentIntent) {
      const orderId = uuid(paymentIntent[1], 'order identifier'); const body = await readBody(req);
      const clientKey = text(req.headers['idempotency-key'] || body.idempotencyKey, 100) || crypto.randomUUID();
      const key = `${account.id}:${clientKey}`;
      const result = await withContext({ accountId: account.id }, async client => {
        const orderResult = await client.query('SELECT * FROM matrix_orders WHERE id=$1 AND customer_account_id=$2 FOR UPDATE', [orderId, account.id]);
        if (!orderResult.rowCount) fail('Order not found.', 404);
        const order = orderResult.rows[0];
        if (order.status === 'cancelled') fail('Cancelled orders cannot be paid.', 409);
        if (order.payment_status === 'paid') return { alreadyPaid: true, orderId, status: 'paid' };
        if (BigInt(String(order.total_minor)) === 0n) return { noPaymentRequired: true, orderId, status: 'not_required' };
        const prior = await client.query('SELECT id,order_id,status,amount_minor,currency FROM matrix_payment_intents WHERE idempotency_key=$1', [key]);
        if (prior.rowCount) {
          const existing = prior.rows[0];
          if (existing.order_id !== orderId || String(existing.amount_minor) !== String(order.total_minor) || existing.currency !== order.currency) fail('This idempotency key was already used for a different payment request.', 409);
          return { intent: existing, reused: true };
        }
        const intentId = id();
        const created = await client.query(
          `INSERT INTO matrix_payment_intents(id,order_id,provider_code,idempotency_key,amount_minor,currency,status,safe_metadata)
           VALUES($1,$2,NULL,$3,$4,$5,'awaiting_provider_activation',$6::jsonb)
           RETURNING id,order_id,amount_minor,currency,status,created_at`,
          [intentId, orderId, key, String(order.total_minor), order.currency, JSON.stringify({ activationRequired: true, noPaymentCaptured: true })]);
        await client.query("UPDATE matrix_orders SET payment_status='awaiting_provider',updated_at=NOW() WHERE id=$1", [orderId]);
        await client.query("INSERT INTO matrix_order_events(id,order_id,actor_account_id,event_type) VALUES($1,$2,$3,'payment.intent.created')", [id(), orderId, account.id]);
        return { intent: created.rows[0], reused: false };
      });
      return send(res, 201, { ...result, nextStep: 'Activate and configure a payment provider before collecting funds.', fundsCaptured: false });
    }

    // Wave 07 — conversations, inbox notifications, support and AI task routing.
    if (req.method === 'POST' && route === '/conversations') {
      const body = await readBody(req); const listingId = uuid(body.listingId, 'listing identifier');
      const message = text(body.message, 5000); if (message.length < 1) fail('A first message is required.', 400);
      const result = await withContext({ accountId: account.id }, async client => {
        const listing = await client.query("SELECT l.id,l.tenant_id,s.title FROM matrix_listings l JOIN matrix_services s ON s.id=l.service_id WHERE l.id=$1 AND l.status='published'", [listingId]);
        if (!listing.rowCount) fail('Published listing not found.', 404);
        const row = listing.rows[0]; const conversationId = id();
        await client.query('INSERT INTO matrix_conversations(id,customer_account_id,seller_tenant_id,listing_id,subject) VALUES($1,$2,$3,$4,$5)', [conversationId, account.id, row.tenant_id, listingId, text(body.subject || row.title, 160)]);
        await client.query('INSERT INTO matrix_messages(id,conversation_id,sender_account_id,body) VALUES($1,$2,$3,$4)', [id(), conversationId, account.id, message]);
        await client.query('UPDATE matrix_conversations SET last_message_at=NOW() WHERE id=$1', [conversationId]);
        await notifySeller(client, row.tenant_id, 'message.new', 'New customer message', 'A customer sent you a message about a listing.', '/platform/control-center.html');
        return { id: conversationId, sellerTenantId: row.tenant_id, subject: text(body.subject || row.title, 160), createdAt: new Date().toISOString() };
      });
      return send(res, 201, { conversation: result });
    }
    if (req.method === 'GET' && route === '/conversations') {
      const tenantQuery = url.searchParams.get('tenantId');
      const rows = tenantQuery
        ? await (async () => { const tenantId = await requireTenantPermission(account, tenantQuery, 'booking:view'); return withContext({ accountId: account.id, tenantId }, async client => (await client.query(
            `SELECT c.id,c.subject,c.last_message_at,c.created_at,c.customer_account_id,a.display_name AS customer_name,s.title AS listing_title
             FROM matrix_conversations c JOIN matrix_accounts a ON a.id=c.customer_account_id
             LEFT JOIN matrix_listings l ON l.id=c.listing_id LEFT JOIN matrix_services s ON s.id=l.service_id
             WHERE c.seller_tenant_id=$1 ORDER BY c.last_message_at DESC LIMIT 100`, [tenantId])).rows); })()
        : await withContext({ accountId: account.id }, async client => (await client.query(
            `SELECT c.id,c.subject,c.last_message_at,c.created_at,c.seller_tenant_id,t.display_name AS seller_name,s.title AS listing_title
             FROM matrix_conversations c JOIN matrix_tenants t ON t.id=c.seller_tenant_id
             LEFT JOIN matrix_listings l ON l.id=c.listing_id LEFT JOIN matrix_services s ON s.id=l.service_id
             WHERE c.customer_account_id=$1 ORDER BY c.last_message_at DESC LIMIT 100`, [account.id])).rows);
      return send(res, 200, { data: rows });
    }
    const conversationMessages = route.match(/^\/conversations\/([0-9a-f-]+)\/messages$/i);
    if (conversationMessages && (req.method === 'GET' || req.method === 'POST')) {
      const conversationId = uuid(conversationMessages[1], 'conversation identifier');
      const body = req.method === 'POST' ? await readBody(req) : {};
      const tenantId = body.tenantId || url.searchParams.get('tenantId');
      const context = tenantId ? { accountId: account.id, tenantId: await requireTenantPermission(account, tenantId, 'booking:view') } : { accountId: account.id };
      const result = await withContext(context, async client => {
        const conversation = await client.query('SELECT * FROM matrix_conversations WHERE id=$1 AND (customer_account_id=$2 OR seller_tenant_id=$3)', [conversationId, account.id, context.tenantId || null]);
        if (!conversation.rowCount) fail('Conversation not found or access denied.', 404);
        if (req.method === 'GET') return (await client.query(
          `SELECT m.id,m.sender_account_id,m.body,m.created_at,a.display_name AS sender_name
           FROM matrix_messages m JOIN matrix_accounts a ON a.id=m.sender_account_id
           WHERE m.conversation_id=$1 ORDER BY m.created_at ASC LIMIT 300`, [conversationId])).rows;
        const message = text(body.message, 5000); if (!message) fail('Message cannot be empty.', 400);
        const inserted = await client.query('INSERT INTO matrix_messages(id,conversation_id,sender_account_id,body) VALUES($1,$2,$3,$4) RETURNING id,sender_account_id,body,created_at', [id(), conversationId, account.id, message]);
        await client.query('UPDATE matrix_conversations SET last_message_at=NOW() WHERE id=$1', [conversationId]);
        const c = conversation.rows[0];
        if (c.customer_account_id === account.id) await notifySeller(client, c.seller_tenant_id, 'message.new', 'New message', 'A customer sent a new message.', '/platform/control-center.html');
        else await notify(client, c.customer_account_id, 'message.new', 'New message', 'A provider sent you a new message.', '/platform/control-center.html');
        return inserted.rows[0];
      });
      return send(res, req.method === 'GET' ? 200 : 201, req.method === 'GET' ? { data: result } : { message: result });
    }
    if (req.method === 'GET' && route === '/notifications') {
      const rows = await withContext({ accountId: account.id }, async client => (await client.query(
        'SELECT id,notification_type,title,body,action_url,read_at,created_at FROM matrix_notifications WHERE account_id=$1 ORDER BY created_at DESC LIMIT $2',
        [account.id, limit(url.searchParams.get('limit'), 40, 100)])).rows);
      return send(res, 200, { data: rows, unread: rows.filter(row => !row.read_at).length });
    }
    const notificationRead = route.match(/^\/notifications\/([0-9a-f-]+)\/read$/i);
    if (req.method === 'POST' && notificationRead) {
      const notificationId = uuid(notificationRead[1], 'notification identifier');
      await withContext({ accountId: account.id }, client => client.query('UPDATE matrix_notifications SET read_at=COALESCE(read_at,NOW()) WHERE id=$1 AND account_id=$2', [notificationId, account.id]));
      return send(res, 200, { success: true });
    }
    if (req.method === 'POST' && route === '/support/tickets') {
      const body = await readBody(req); const subject = text(body.subject, 180); const message = text(body.message, 5000);
      if (subject.length < 4 || message.length < 10) fail('A subject and a message of at least 10 characters are required.', 400);
      const category = ['account','orders','payments','safety','technical','general'].includes(String(body.category)) ? String(body.category) : 'general';
      const result = await withContext({ accountId: account.id }, async client => {
        const ticketId = id(); const ticketRef = reference('SUP');
        const ticket = await client.query('INSERT INTO matrix_support_tickets(id,ticket_reference,account_id,subject,category) VALUES($1,$2,$3,$4,$5) RETURNING id,ticket_reference,subject,category,status,created_at', [ticketId, ticketRef, account.id, subject, category]);
        await client.query("INSERT INTO matrix_support_messages(id,ticket_id,sender_account_id,sender_type,body) VALUES($1,$2,$3,'customer',$4)", [id(), ticketId, account.id, message]);
        await client.query("INSERT INTO matrix_outbox_jobs(id,topic,aggregate_type,aggregate_id,payload) VALUES($1,'support.ticket.created','support_ticket',$2,$3::jsonb)", [id(), ticketId, JSON.stringify({ ticketReference: ticketRef, category })]);
        return ticket.rows[0];
      });
      return send(res, 201, { ticket: result, supportQueue: 'created' });
    }
    if (req.method === 'GET' && route === '/support/tickets') {
      const rows = await withContext({ accountId: account.id }, async client => (await client.query(
        'SELECT id,ticket_reference,subject,category,priority,status,created_at,updated_at FROM matrix_support_tickets WHERE account_id=$1 ORDER BY created_at DESC LIMIT 100', [account.id])).rows);
      return send(res, 200, { data: rows });
    }
    const supportMessages = route.match(/^\/support\/tickets\/([0-9a-f-]+)\/messages$/i);
    if (supportMessages && (req.method === 'GET' || req.method === 'POST')) {
      const ticketId = uuid(supportMessages[1], 'support ticket identifier');
      const result = await withContext({ accountId: account.id }, async client => {
        const ticket = await client.query('SELECT id FROM matrix_support_tickets WHERE id=$1 AND account_id=$2', [ticketId, account.id]);
        if (!ticket.rowCount) fail('Support ticket not found.', 404);
        if (req.method === 'GET') return (await client.query('SELECT id,sender_type,body,created_at FROM matrix_support_messages WHERE ticket_id=$1 ORDER BY created_at ASC LIMIT 300', [ticketId])).rows;
        const body = await readBody(req); const message = text(body.message, 5000); if (message.length < 1) fail('Message cannot be empty.', 400);
        await client.query("INSERT INTO matrix_support_messages(id,ticket_id,sender_account_id,sender_type,body) VALUES($1,$2,$3,'customer',$4)", [id(), ticketId, account.id, message]);
        await client.query("UPDATE matrix_support_tickets SET status='open',updated_at=NOW() WHERE id=$1", [ticketId]);
        return (await client.query('SELECT id,sender_type,body,created_at FROM matrix_support_messages WHERE ticket_id=$1 ORDER BY created_at ASC LIMIT 300', [ticketId])).rows;
      });
      return send(res, 200, { data: result });
    }
    if (req.method === 'POST' && route === '/assistant/tasks') {
      const body = await readBody(req); const prompt = text(body.prompt, 5000);
      if (prompt.length < 10) fail('Please provide a task description of at least 10 characters.', 400);
      const taskType = ['general','business','career','service','research','travel','education'].includes(String(body.taskType)) ? String(body.taskType) : 'general';
      const tenantId = body.tenantId ? uuid(body.tenantId, 'workspace identifier') : null;
      if (tenantId) await requireTenantPermission(account, tenantId, 'workspace:manage');
      const result = await withContext({ accountId: account.id, tenantId }, async client => {
        const inserted = await client.query(
          `INSERT INTO matrix_ai_tasks(id,account_id,tenant_id,task_type,prompt,context,status)
           VALUES($1,$2,$3,$4,$5,$6::jsonb,'awaiting_ai_provider_activation') RETURNING id,task_type,status,created_at`,
          [id(), account.id, tenantId, taskType, prompt, JSON.stringify({ channel: 'platform', providerActivationRequired: true })]);
        await client.query("INSERT INTO matrix_outbox_jobs(id,topic,aggregate_type,aggregate_id,payload) VALUES($1,'assistant.task.created','ai_task',$2,$3::jsonb)", [id(), inserted.rows[0].id, JSON.stringify({ taskType })]);
        return inserted.rows[0];
      });
      return send(res, 202, { task: result, message: 'Task saved. Connect and activate an AI provider to execute it.', generatedAnswer: false });
    }
    if (req.method === 'GET' && route === '/assistant/tasks') {
      const rows = await withContext({ accountId: account.id }, async client => (await client.query(
        'SELECT id,task_type,status,created_at,updated_at FROM matrix_ai_tasks WHERE account_id=$1 ORDER BY created_at DESC LIMIT 100', [account.id])).rows);
      return send(res, 200, { data: rows });
    }

    // Wave 08 — trust reports, verification submissions and safe connector visibility.
    if (req.method === 'POST' && route === '/trust/reports') {
      const body = await readBody(req); const targetType = String(body.targetType || '');
      if (!['listing','business','provider','account','message','review'].includes(targetType)) fail('Unsupported report target type.', 400);
      const targetId = text(body.targetId, 120); if (!targetId) fail('Target identifier is required.', 400);
      const reason = String(body.reasonCode || '');
      if (!['fraud','misleading','unsafe','harassment','spam','copyright','other'].includes(reason)) fail('Unsupported report reason.', 400);
      const result = await withContext({ accountId: account.id }, async client => {
        const saved = await client.query(
          `INSERT INTO matrix_trust_reports(id,reporter_account_id,target_type,target_id,reason_code,details)
           VALUES($1,$2,$3,$4,$5,$6) RETURNING id,status,created_at`,
          [id(), account.id, targetType, targetId, reason, text(body.details, 2000)]);
        await client.query("INSERT INTO matrix_outbox_jobs(id,topic,aggregate_type,aggregate_id,payload) VALUES($1,'trust.report.created','trust_report',$2,$3::jsonb)", [id(), saved.rows[0].id, JSON.stringify({ targetType, reasonCode: reason })]);
        return saved.rows[0];
      });
      return send(res, 201, { report: result, moderation: 'queued_for_review' });
    }
    if (req.method === 'POST' && route === '/verification/cases') {
      const body = await readBody(req); const tenantId = await requireTenantPermission(account, body.tenantId, 'profile:manage');
      const subjectType = String(body.subjectType || ''); if (!['business','provider'].includes(subjectType)) fail('Verification subject must be a business or provider.', 400);
      const metadata = body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata) ? body.metadata : {};
      const allowed = ['legalName','registrationCountry','registrationNumberLast4','website','businessCategory','professionalNumberLast4'];
      const safeMetadata = {};
      for (const key of allowed) if (metadata[key] !== undefined) safeMetadata[key] = text(metadata[key], 240);
      const result = await withContext({ accountId: account.id, tenantId }, async client => {
        const inserted = await client.query(
          `INSERT INTO matrix_verification_cases(id,tenant_id,submitted_by,subject_type,payload,status)
           VALUES($1,$2,$3,$4,$5::jsonb,'submitted') RETURNING id,subject_type,status,created_at`,
          [id(), tenantId, account.id, subjectType, JSON.stringify(safeMetadata)]);
        const profileTable = subjectType === 'business' ? 'matrix_business_profiles' : 'matrix_provider_profiles';
        await client.query(`UPDATE ${profileTable} SET verification_status='pending',updated_at=NOW() WHERE tenant_id=$1 AND owner_account_id=$2`, [tenantId, account.id]);
        await client.query("INSERT INTO matrix_outbox_jobs(id,topic,aggregate_type,aggregate_id,payload) VALUES($1,'verification.case.submitted','verification_case',$2,$3::jsonb)", [id(), inserted.rows[0].id, JSON.stringify({ tenantId, subjectType })]);
        return inserted.rows[0];
      });
      return send(res, 201, { verificationCase: result, statusMeaning: 'Pending human review. Submission does not imply approval.' });
    }
    if (req.method === 'GET' && route === '/verification/cases') {
      const tenantId = await requireTenantPermission(account, url.searchParams.get('tenantId'), 'profile:manage');
      const rows = await withContext({ accountId: account.id, tenantId }, async client => (await client.query(
        'SELECT id,subject_type,status,reviewer_note,created_at,updated_at FROM matrix_verification_cases WHERE tenant_id=$1 ORDER BY created_at DESC LIMIT 50', [tenantId])).rows);
      return send(res, 200, { data: rows });
    }
    if (req.method === 'GET' && route === '/integrations/registry') {
      const rows = await withContext({ accountId: account.id }, async client => (await client.query(
        'SELECT provider_code,display_name,category,adapter_key,status,commercial_gate,capabilities,updated_at FROM matrix_integration_registry ORDER BY category,display_name')).rows);
      return send(res, 200, { data: rows, secretValuesExposed: false, activationRequiresSeparateApproval: true });
    }
    if (req.method === 'GET' && route === '/readiness') {
      return send(res, 200, { build: 'Wave 03–08', state: 'installed_foundation', payments: 'provider_activation_required', ai: 'provider_activation_required', verification: 'human_review_required', externalIntegrations: 'not_activated', productionAssurance: 'paused_by_build_policy' });
    }

    return send(res, 404, { error: 'Expansion endpoint not found.' });
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status : error.code === '23505' ? 409 : error.code === '23503' ? 400 : 500;
    if (status >= 500) console.error(JSON.stringify({ event: 'matrix_expansion_error', code: error.code || 'INTERNAL_ERROR', path: route, message: String(error.message || '').slice(0, 160) }));
    return send(res, status, { error: status >= 500 ? 'Platform operation failed.' : error.message || 'Request failed.' });
  }
}

async function notifySeller(client, tenantId, type, title, body, actionUrl) {
  // Expand this transaction's tenant scope only for recipient lookup; notifications
  // themselves remain readable only by each recipient account.
  await client.query("SELECT set_config('matrix.tenant_id',$1,true)", [tenantId]);
  const members = await client.query("SELECT account_id FROM matrix_memberships WHERE tenant_id=$1 AND status='active'", [tenantId]);
  for (const member of members.rows) await notify(client, member.account_id, type, title, body, actionUrl);
}

module.exports = { handle, CAPABILITIES };
