const crypto = require('crypto');
const { read, write, id } = require('../core/repository');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

async function getUser(req) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) return null;

  const token = header.slice(7).trim();

  const session = (await read('sessions', []))
    .find(x => x.token === token);

  if (!session) return null;

  return (await read('users', []))
    .find(x => x.id === session.userId) || null;
}

async function selectCommissionRule(order) {
  const rules = (await read('commission_rules', []))
    .filter(rule => rule.active);

  const category =
    String(order.category || '').trim();

  return (
    rules.find(rule =>
      rule.category === category
    ) ||
    rules.find(rule =>
      rule.category === '*'
    ) ||
    null
  );
}

async function calculateCommission(order) {
  const amount = Number(order.amount || 0);

  const rule = await selectCommissionRule(order);

  const platformRate =
    rule ? Number(rule.platformRate || 0) : 0;

  const platformFee =
    Math.round(
      amount *
      platformRate *
      100
    ) / 100;

  const providerAmount =
    Math.max(
      Math.round(
        (amount - platformFee) * 100
      ) / 100,
      0
    );

  return {
    ruleId: rule ? rule.id : null,
    platformRate,
    platformFee,
    providerAmount,
    currency: String(
      order.currency || 'USD'
    ).toUpperCase()
  };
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

async function revenueAlreadyCreated(orderId) {
  return (await read('revenue_records', []))
    .some(x =>
      x.orderId === orderId &&
      x.type === 'platform_commission'
    );
}

async function createRevenueForOrder(order) {
  if (await revenueAlreadyCreated(order.id)) {
    return (await read('revenue_records', []))
      .find(x =>
        x.orderId === order.id &&
        x.type === 'platform_commission'
      );
  }

  const commission =
    await calculateCommission(order);

  const revenueRecords =
    await read('revenue_records', []);

  const record = {
    id: id('rev'),
    type: 'platform_commission',
    orderId: order.id,
    businessId: order.businessId,
    userId: order.userId,
    serviceId: order.serviceId,
    serviceName: order.serviceName,
    grossAmount: Number(order.amount || 0),
    platformRate: commission.platformRate,
    platformFee: commission.platformFee,
    providerAmount: commission.providerAmount,
    currency: commission.currency,
    status: 'recognized',
    createdAt: new Date().toISOString()
  };

  revenueRecords.push(record);
  await write('revenue_records', revenueRecords);

  const payouts = await read('payouts', []);

  payouts.push({
    id: id('payout'),
    orderId: order.id,
    revenueId: record.id,
    businessId: order.businessId,
    grossAmount: record.grossAmount,
    platformFee: record.platformFee,
    providerAmount: record.providerAmount,
    currency: record.currency,
    status: 'pending',
    createdAt: new Date().toISOString()
  });

  await write('payouts', payouts);

  return record;
}

async function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';

    req.on('data', chunk => {
      raw += chunk;

      if (raw.length > 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });

    req.on('end', () => {
      if (!raw) return resolve({});

      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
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
      const nextStatus =
        String(payload.status || '').trim();

      if (!validTransition(order.status, nextStatus)) {
        return json(res, 400, {
          error:
            `Invalid order transition: ${order.status} -> ${nextStatus}`
        });
      }

      order.status = nextStatus;
      order.updatedAt = new Date().toISOString();

      const orders = await read('orders', []);
      const index = orders.findIndex(
        x => x.id === order.id
      );

      if (index >= 0) {
        orders[index] = order;
        await write('orders', orders);
      }

      return json(res, 200, {
        success: true,
        order
      });
    } catch (error) {
      return json(res, 400, {
        error: error.message ||
          'Order status update failed'
      });
    }
  }

  // ----------------------------------------------------------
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

      const orderId =
        String(payload.orderId || '');

      const paymentStatus =
        String(payload.paymentStatus || '');

      if (!orderId) {
        return json(res, 400, {
          error: 'orderId is required'
        });
      }

      const order = await getOrder(orderId);

      if (!order) {
        return json(res, 404, {
          error: 'Order not found'
        });
      }

      if (paymentStatus === 'paid') {
        order.paymentStatus = 'paid';

        if (order.status === 'pending') {
          order.status = 'confirmed';
        }

        order.paidAt =
          new Date().toISOString();

        order.updatedAt =
          new Date().toISOString();

        const orders = await read('orders', []);
        const index = orders.findIndex(
          x => x.id === order.id
        );

        orders[index] = order;
        await write('orders', orders);

        const revenue =
          await createRevenueForOrder(order);

        return json(res, 200, {
          success: true,
          paymentStatus: 'paid',
          order,
          revenue
        });
      }

      if (paymentStatus === 'refunded') {
        order.paymentStatus = 'refunded';
        order.status = 'refunded';
        order.refundedAt =
          new Date().toISOString();

        const orders = await read('orders', []);
        const index = orders.findIndex(
          x => x.id === order.id
        );

        orders[index] = order;
        await write('orders', orders);

        const records =
          await read('revenue_records', []);

        const revenue =
          records.find(x =>
            x.orderId === order.id &&
            x.type === 'platform_commission'
          );

        if (revenue) {
          revenue.status = 'reversed';
          revenue.reversedAt =
            new Date().toISOString();

          await write('revenue_records', records);
        }

        return json(res, 200, {
          success: true,
          paymentStatus: 'refunded',
          order
        });
      }

      return json(res, 400, {
        error:
          'Unsupported paymentStatus'
      });

    } catch (error) {
      return json(res, 400, {
        error: error.message ||
          'Payment webhook failed'
      });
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

    const gross = records.reduce(
      (sum, x) =>
        sum + Number(x.grossAmount || 0),
      0
    );

    const platformFees = records.reduce(
      (sum, x) =>
        sum + Number(x.platformFee || 0),
      0
    );

    const providerAmount = records.reduce(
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
module.exports = {
  monetizationRoute,
  calculateCommission
};
