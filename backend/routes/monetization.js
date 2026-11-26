const crypto = require('crypto');
const { read, transaction, id } = require('../core/repository');
const { currentUser } = require('../core/auth');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

async function getUser(req) {
  return currentUser(req);
}

function calculateCommissionFromRules(order, rules) {
  const activeRules = rules.filter(rule => rule.active);
  const category = String(order.category || '').trim();
  const rule = activeRules.find(item => item.category === category) ||
    activeRules.find(item => item.category === '*') || null;
  const amount = Number(order.amount);
  const platformRate = rule ? Number(rule.platformRate) : 0;
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('Order amount is invalid for commission calculation');
  }
  if (!Number.isFinite(platformRate) || platformRate < 0 || platformRate > 1) {
    throw new Error('Commission rule platformRate must be between 0 and 1');
  }
  const platformFee = Math.round(amount * platformRate * 100) / 100;
  const providerAmount = Math.round((amount - platformFee) * 100) / 100;
  return {
    ruleId: rule ? rule.id : null,
    platformRate,
    platformFee,
    providerAmount,
    currency: String(order.currency || 'USD').toUpperCase()
  };
}

async function calculateCommission(order) {
  return calculateCommissionFromRules(order, await read('commission_rules', []));
}

async function getOrder(orderId) {
  return (await read('orders', []))
    .find(x => x.id === orderId);
}

async function canManageOrder(user, order) {
  if (!user || !order) return false;

  if (order.userId === user.id) {
    return true;
  }

  const business = (await read('businesses', []))
    .find(x => x.id === order.businessId);

  return Boolean(
    business &&
    business.userId === user.id
  );
}


async function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';

    req.on('data', chunk => {
      raw += chunk;

      if (raw.length > 1024 * 1024) {
        req.destroy();
        const error = new Error('Payload too large');
        error.status = 413;
        reject(error);
      }
    });

    req.on('end', () => {
      if (!raw) return resolve({});

      try {
        resolve(JSON.parse(raw));
      } catch {
        const error = new Error('Invalid JSON');
        error.status = 400;
        reject(error);
      }
    });

    req.on('error', reject);
  });
}

function validTransition(from, to) {
  const allowed = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['fulfilled', 'cancelled'],
    fulfilled: [],
    cancelled: [],
    refunded: []
  };

  return Boolean(
    allowed[from] &&
    allowed[from].includes(to)
  );
}

function validTransitionForActor(from, to, role) {
  const allowed = {
    buyer: { pending: ['cancelled'] },
    business: {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['fulfilled', 'cancelled']
    }
  };
  return Boolean(allowed[role] && allowed[role][from] && allowed[role][from].includes(to));
}

function paymentLifecycleConflict(order, paymentStatus) {
  const currentPaymentStatus = String(order.paymentStatus || 'pending').toLowerCase();
  const currentOrderStatus = String(order.status || 'pending').toLowerCase();

  if (paymentStatus === 'paid' && (currentPaymentStatus === 'refunded' || currentOrderStatus === 'refunded')) {
    return 'A refunded order cannot be marked paid by a later webhook; manual reconciliation is required';
  }
  if (paymentStatus === 'paid' && currentOrderStatus === 'cancelled') {
    return 'A cancelled order cannot be marked paid automatically; manual reconciliation is required';
  }
  return null;
}

async function monetizationRoute(req, res) {
  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  const path = url.pathname;

  // ----------------------------------------------------------
  // Public commission rules
  // ----------------------------------------------------------

  if (
    req.method === 'GET' &&
    path === '/api/monetization/rules'
  ) {
    return json(res, 200, {
      count: (await read('commission_rules', [])).length,
      data: await read('commission_rules', [])
    });
  }

  // ----------------------------------------------------------
  // Authenticated order status management
  // ----------------------------------------------------------

  if (
    req.method === 'POST' &&
    path.startsWith('/api/orders/') &&
    path.endsWith('/status')
  ) {
    const user = await getUser(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    const parts = path.split('/').filter(Boolean);
    const orderId = parts[2];

    const order = await getOrder(orderId);

    if (!order) {
      return json(res, 404, {
        error: 'Order not found'
      });
    }

    if (!await canManageOrder(user, order)) {
      return json(res, 403, {
        error: 'Forbidden'
      });
    }

    try {
      const payload = await body(req);
      const nextStatus = String(payload.status || '').trim();
      let updatedOrder;
      let transitionError = null;
      await transaction(['businesses', 'orders'], async tx => {
        const orders = await tx.read('orders', []);
        const current = orders.find(x => x.id === orderId);
        if (!current) { const error = new Error('Order not found'); error.status = 404; throw error; }
        let actorRole;
        if (current.userId === user.id) {
          actorRole = 'buyer';
        } else {
          const businesses = await tx.read('businesses', []);
          const business = businesses.find(x => x.id === current.businessId);
          if (!business || business.userId !== user.id) {
            const error = new Error('Forbidden');
            error.status = 403;
            throw error;
          }
          actorRole = 'business';
        }

        if (!validTransitionForActor(current.status, nextStatus, actorRole)) {
          transitionError = `Invalid ${actorRole} order transition: ${current.status} -> ${nextStatus}`;
          return;
        }
        current.status = nextStatus;
        current.updatedAt = new Date().toISOString();
        orders[orders.findIndex(x => x.id === current.id)] = current;
        await tx.write('orders', orders);
        updatedOrder = current;
      });
      if (transitionError) return json(res, 409, { error: transitionError });
      return json(res, 200, { success: true, order: updatedOrder });
    } catch (error) {
      return json(res, error.status || 400, { error: error.message || 'Order status update failed' });
    }
  }


  // Internal payment confirmation endpoint
  //
  // Requires PAYMENT_WEBHOOK_SECRET.
  // It does not expose payment confirmation to ordinary users.
  // ----------------------------------------------------------

  if (
    req.method === 'POST' &&
    path === '/api/internal/payment/webhook'
  ) {
    const secret =
      process.env.PAYMENT_WEBHOOK_SECRET || '';

    if (!secret) {
      return json(res, 503, {
        error:
          'Payment webhook is not configured'
      });
    }

    const supplied =
      req.headers['x-one-world-webhook-secret'] || '';

    const a = Buffer.from(String(secret));
    const b = Buffer.from(String(supplied));

    if (
      a.length !== b.length ||
      !crypto.timingSafeEqual(a, b)
    ) {
      return json(res, 401, {
        error: 'Invalid webhook signature'
      });
    }

    try {
      const payload = await body(req);
      const orderId = String(payload.orderId || '').trim();
      const paymentStatus = String(payload.paymentStatus || '').trim();
      const eventId = String(payload.eventId || payload.id || '').trim();

      if (!orderId) return json(res, 400, { error: 'orderId is required' });
      if (!eventId) return json(res, 400, { error: 'eventId is required for idempotent payment processing' });
      if (eventId.length > 255) return json(res, 400, { error: 'eventId must not exceed 255 characters' });
      if (!['paid', 'refunded'].includes(paymentStatus)) {
        return json(res, 400, { error: 'Unsupported paymentStatus' });
      }

      // Always lock the event collection together with financial collections.
      // PostgreSQL uses transaction-scoped advisory locks; JSON mode serializes
      // mutations only inside this single Node.js process.
      const collections = ['orders', 'commission_rules', 'revenue_records', 'payouts', 'payment_webhook_events'];

      const result = await transaction(collections, async tx => {
        const events = await tx.read('payment_webhook_events', []);
        const existingEvent = events.find(row => row.provider === 'internal' && row.eventId === eventId);
        if (existingEvent) {
          if (existingEvent.eventType !== `payment.${paymentStatus}` || existingEvent.orderId !== orderId) {
            const error = new Error('Webhook eventId was already used for a different order or payment status');
            error.status = 409;
            throw error;
          }
          return { duplicate: true, eventId };
        }

        const orders = await tx.read('orders', []);
        const order = orders.find(x => x.id === orderId);
        if (!order) {
          const error = new Error('Order not found');
          error.status = 404;
          throw error;
        }

        const lifecycleError = paymentLifecycleConflict(order, paymentStatus);
        if (lifecycleError) {
          const error = new Error(lifecycleError);
          error.status = 409;
          throw error;
        }
        if (paymentStatus === 'paid') {
          const amount = Number(order.amount);
          const currency = String(order.currency || '').toUpperCase();
          if (
            order.pricingStatus !== 'approved' ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            !/^[A-Z]{3}$/.test(currency)
          ) {
            const error = new Error('Order requires an approved positive quote before payment can be confirmed');
            error.status = 409;
            throw error;
          }
        }


        const now = new Date().toISOString();
        let revenue = null;
        if (paymentStatus === 'paid') {
          order.paymentStatus = 'paid';
          if (order.status === 'pending') order.status = 'confirmed';
          if (!order.paidAt) order.paidAt = now;
          order.updatedAt = now;

          const rules = await tx.read('commission_rules', []);
          const records = await tx.read('revenue_records', []);
          const payouts = await tx.read('payouts', []);
          revenue = records.find(x => x.orderId === order.id && x.type === 'platform_commission') || null;
          if (!revenue) {
            const commission = calculateCommissionFromRules(order, rules);
            revenue = {
              id: id('rev'), type: 'platform_commission', orderId: order.id,
              businessId: order.businessId, userId: order.userId,
              serviceId: order.serviceId, serviceName: order.serviceName,
              grossAmount: Number(order.amount || 0), platformRate: commission.platformRate,
              platformFee: commission.platformFee, providerAmount: commission.providerAmount,
              currency: commission.currency, status: 'recognized', createdAt: now
            };
            records.push(revenue);
            await tx.write('revenue_records', records);
          }
          if (!payouts.some(x => x.orderId === order.id)) {
            payouts.push({
              id: id('payout'), orderId: order.id, revenueId: revenue.id,
              businessId: order.businessId, grossAmount: revenue.grossAmount,
              platformFee: revenue.platformFee, providerAmount: revenue.providerAmount,
              currency: revenue.currency, status: 'pending', createdAt: now
            });
            await tx.write('payouts', payouts);
          }
        } else {
          order.paymentStatus = 'refunded';
          order.status = 'refunded';
          if (!order.refundedAt) order.refundedAt = now;
          order.updatedAt = now;
          const records = await tx.read('revenue_records', []);
          const payouts = await tx.read('payouts', []);
          if (payouts.some(x => x.orderId === order.id)) {
            // Preserve payout history; flag for manual reconciliation because no reversal policy is configured.
            order.payoutReconciliationRequired = true;
            order.payoutReconciliationRequiredAt = now;
          }
          let changed = false;
          for (const record of records) {
            if (record.orderId === order.id && record.type === 'platform_commission' && record.status !== 'reversed') {
              record.status = 'reversed';
              record.reversedAt = now;
              changed = true;
              revenue = record;
            }
          }
          if (changed) await tx.write('revenue_records', records);
        }

        const orderIndex = orders.findIndex(x => x.id === order.id);
        orders[orderIndex] = order;
        await tx.write('orders', orders);
        events.push({ id: id('pwe'), provider: 'internal', eventId, eventType: `payment.${paymentStatus}`, orderId, status: 'processed', createdAt: now });
        await tx.write('payment_webhook_events', events);
        return { success: true, paymentStatus, order, revenue };
      });

      return json(res, 200, result);

    } catch (error) {
      const status = error.status || 500;
      const message = status >= 500
        ? 'Payment webhook processing failed; retry safely with the same eventId'
        : (error.message || 'Payment webhook failed');
      return json(res, status, { error: message });
    }
  }

  // ----------------------------------------------------------
  // Authenticated revenue dashboard
  // ----------------------------------------------------------

  if (
    req.method === 'GET' &&
    path === '/api/business/revenue'
  ) {
    const user = await getUser(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    const business =
      (await read('businesses', []))
        .find(x => x.userId === user.id);

    if (!business) {
      return json(res, 200, {
        gross: 0,
        platformFees: 0,
        providerAmount: 0,
        currency: 'USD',
        records: []
      });
    }

    const records =
      (await read('revenue_records', []))
        .filter(x =>
          x.businessId === business.id
        );

    // Keep reversed records visible for audit, but exclude them from active totals.
    const activeRecords = records.filter(x => x.status !== 'reversed');
    const gross = activeRecords.reduce(
      (sum, x) =>
        sum + Number(x.grossAmount || 0),
      0
    );

    const platformFees = activeRecords.reduce(
      (sum, x) =>
        sum + Number(x.platformFee || 0),
      0
    );

    const providerAmount = activeRecords.reduce(
      (sum, x) =>
        sum + Number(x.providerAmount || 0),
      0
    );

    return json(res, 200, {
      gross,
      platformFees,
      providerAmount,
      currency: 'USD',
      records
    });
  }

  return false;
}
module.exports = { monetizationRoute, calculateCommission, paymentLifecycleConflict, validTransitionForActor };
