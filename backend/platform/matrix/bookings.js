'use strict';

const { id } = require('./security');
const { withContext } = require('./db');
const { requirePermission } = require('./access');

async function createBooking(account, payload) {
  const listingId = String(payload.listingId || '');
  if (!listingId) throw Object.assign(new Error('A listing is required.'), { status: 400 });
  const publicListing = await withContext({ accountId: account.id }, async client => {
    const result = await client.query(
      `SELECT l.id,l.tenant_id,l.offer_id,l.service_id,o.price_type,o.amount_minor,o.currency,o.status AS offer_status
       FROM matrix_listings l JOIN matrix_offers o ON o.id=l.offer_id
       JOIN matrix_services s ON s.id=l.service_id
       WHERE l.id=$1 AND l.status='published' AND o.status='active' AND s.status='published' LIMIT 1`, [listingId]
    );
    return result.rows[0] || null;
  });
  if (!publicListing) throw Object.assign(new Error('This listing is not available.'), { status: 404 });

  const bookingId = id();
  const reference = `OWM-${Date.now().toString(36).toUpperCase()}-${bookingId.slice(0,6).toUpperCase()}`;
  return withContext({ accountId: account.id, tenantId: publicListing.tenant_id }, async client => {
    let availability = null;
    const availabilityId = String(payload.availabilityId || '');
    if (availabilityId) {
      const slot = await client.query(
        `SELECT id,starts_at,ends_at,capacity,booked_count,timezone
         FROM matrix_availability
         WHERE id=$1 AND listing_id=$2 AND status='open' AND starts_at>NOW()
         FOR UPDATE`, [availabilityId, listingId]
      );
      if (!slot.rowCount || slot.rows[0].booked_count >= slot.rows[0].capacity) {
        throw Object.assign(new Error('The selected time is no longer available.'), { status: 409 });
      }
      availability = slot.rows[0];
      await client.query('UPDATE matrix_availability SET booked_count=booked_count+1 WHERE id=$1', [availabilityId]);
    }
    const inserted = await client.query(
      `INSERT INTO matrix_bookings
       (id,booking_reference,listing_id,offer_id,seller_tenant_id,customer_account_id,availability_id,starts_at,ends_at,status,payment_status,total_minor,currency,customer_note)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'requested','not_requested',$10,$11,$12)
       RETURNING id,booking_reference,listing_id,offer_id,status,payment_status,total_minor,currency,starts_at,ends_at,created_at`,
      [bookingId, reference, listingId, publicListing.offer_id, publicListing.tenant_id, account.id,
        availability ? availability.id : null, availability ? availability.starts_at : null,
        availability ? availability.ends_at : null,
        publicListing.price_type === 'fixed' ? publicListing.amount_minor : null,
        publicListing.price_type === 'fixed' ? publicListing.currency : null,
        String(payload.customerNote || '').trim().slice(0, 2000)]
    );
    await client.query(
      `INSERT INTO matrix_audit_events (id,tenant_id,account_id,event_type,entity_type,entity_id)
       VALUES ($1,$2,$3,'booking.requested','booking',$4)`,
      [id(), publicListing.tenant_id, account.id, bookingId]
    );
    return inserted.rows[0];
  });
}

async function listBookings(account, tenantId) {
  if (tenantId) {
    if (!await requirePermission(account.id, tenantId, 'booking:view')) throw Object.assign(new Error('You do not have permission to view this workspace booking list.'), { status: 403 });
    return withContext({ accountId: account.id, tenantId }, async client => (await client.query(
      `SELECT b.id,b.booking_reference,b.listing_id,b.offer_id,b.customer_account_id,b.status,b.payment_status,
              b.total_minor,b.currency,b.starts_at,b.ends_at,b.customer_note,b.created_at,
              s.title AS service_title,o.title AS offer_title
       FROM matrix_bookings b JOIN matrix_listings l ON l.id=b.listing_id
       JOIN matrix_services s ON s.id=l.service_id JOIN matrix_offers o ON o.id=b.offer_id
       WHERE b.seller_tenant_id=$1 ORDER BY b.created_at DESC LIMIT 100`, [tenantId]
    )).rows);
  }
  return withContext({ accountId: account.id }, async client => (await client.query(
    `SELECT b.id,b.booking_reference,b.listing_id,b.status,b.payment_status,b.total_minor,b.currency,
            b.starts_at,b.ends_at,b.created_at,s.title AS service_title,o.title AS offer_title
     FROM matrix_bookings b JOIN matrix_listings l ON l.id=b.listing_id
     JOIN matrix_services s ON s.id=l.service_id JOIN matrix_offers o ON o.id=b.offer_id
     WHERE b.customer_account_id=$1 ORDER BY b.created_at DESC LIMIT 100`, [account.id]
  )).rows);
}

async function changeBookingStatus(account, bookingId, payload) {
  const nextStatus = String(payload.status || '');
  const tenantId = String(payload.tenantId || '');
  if (!['confirmed','declined','cancelled','completed'].includes(nextStatus)) {
    throw Object.assign(new Error('Unsupported booking status.'), { status: 400 });
  }
  if ((nextStatus !== 'cancelled' || tenantId) && (!tenantId || !await requirePermission(account.id, tenantId, 'booking:manage'))) {
    throw Object.assign(new Error('Workspace booking permission is required.'), { status: 403 });
  }
  return withContext({ accountId: account.id, tenantId }, async client => {
    const lookup = await client.query(
      `SELECT id,status,customer_account_id,seller_tenant_id,availability_id
       FROM matrix_bookings WHERE id=$1 AND ($2::uuid IS NULL OR seller_tenant_id=$2) FOR UPDATE`,
      [bookingId, tenantId || null]
    );
    if (!lookup.rowCount) throw Object.assign(new Error('Booking not found.'), { status: 404 });
    const current = lookup.rows[0];
    if (nextStatus === 'cancelled' && current.customer_account_id !== account.id && current.seller_tenant_id !== tenantId) {
      throw Object.assign(new Error('Booking not found.'), { status: 404 });
    }
    const allowed = {
      requested: ['confirmed','declined','cancelled'],
      confirmed: ['completed','cancelled'],
      declined: [], cancelled: [], completed: []
    };
    if (!allowed[current.status]?.includes(nextStatus)) throw Object.assign(new Error(`Cannot change booking from ${current.status} to ${nextStatus}.`), { status: 409 });
    const updated = await client.query(
      'UPDATE matrix_bookings SET status=$1,updated_at=NOW() WHERE id=$2 RETURNING id,booking_reference,status,updated_at',
      [nextStatus, bookingId]
    );
    if ((nextStatus === 'cancelled' || nextStatus === 'declined') && current.availability_id) {
      if (current.seller_tenant_id !== tenantId) {
        await client.query("SELECT set_config('matrix.tenant_id', $1, true)", [current.seller_tenant_id]);
      }
      await client.query('UPDATE matrix_availability SET booked_count=GREATEST(booked_count-1,0) WHERE id=$1', [current.availability_id]);
    }
    await client.query(
      `INSERT INTO matrix_audit_events (id,tenant_id,account_id,event_type,entity_type,entity_id)
       VALUES ($1,$2,$3,$4,'booking',$5)`,
      [id(), current.seller_tenant_id, account.id, `booking.${nextStatus}`, bookingId]
    );
    return updated.rows[0];
  });
}

module.exports = { createBooking, listBookings, changeBookingStatus };
