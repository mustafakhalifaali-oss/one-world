const crypto = require('crypto');
const { read, mutate, transaction, id } = require('../core/repository');
const { calculateCommission } = require('./monetization');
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

async function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

async function rawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(Buffer.from(chunk));
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

function stripeMarketplaceReady() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

function currencyExponent(currency) {
  const c = String(currency || 'USD').toUpperCase();
  if (['BIF', 'CLP', 'DJF', 'GNF', 'ISK', 'JPY', 'KMF', 'KRW', 'PYG', 'RWF', 'UGX', 'UYI', 'VND', 'VUV', 'XAF', 'XOF', 'XPF'].includes(c)) return 0;
  if (['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND'].includes(c)) return 3;
  return 2;
}

function toMinor(amount, currency) {
  const exponent = currencyExponent(currency);
  return Math.round(Number(amount || 0) * Math.pow(10, exponent));
}

async function stripeRequest(path, params) {
  const secret = process.env.STRIPE_SECRET_KEY || '';
  if (!secret) throw new Error('Stripe is not configured');
  const encoded = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) encoded.append(key, String(value));
  const response = await fetch(`https://api.stripe.com${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: encoded.toString()
  });
  const text = await response.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  if (!response.ok) {
    const message = data?.error?.message || `Stripe API returned ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.stripe = data;
    throw error;
  }
  return data;
}

function parseStripeSignature(header, payload, secret) {
  const pieces = String(header || '').split(',').map(x => x.trim());
  const timestamp = pieces.find(x => x.startsWith('t='))?.slice(2);
  const signatures = pieces.filter(x => x.startsWith('v1=')).map(x => x.slice(3));
  if (!timestamp || signatures.length === 0) return false;
  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  const tolerance = Number(process.env.STRIPE_WEBHOOK_TOLERANCE_SECONDS || 300);
  if (!Number.isFinite(age) || age > tolerance) return false;
  const signed = `${timestamp}.${payload}`;
  const expected = crypto.createHmac('sha256', secret).update(signed, 'utf8').digest('hex');
  return signatures.some(sig => {
    try {
      const a = Buffer.from(sig, 'hex');
      const b = Buffer.from(expected, 'hex');
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    } catch { return false; }
  });
}

async function getOrder(orderId) {
  return (await read('orders', [])).find(x => x.id === orderId) || null;
}

async function persistOrder(order) {
  await mutate('orders', orders => {
    const index = orders.findIndex(x => x.id === order.id);
    if (index < 0) orders.push(order); else orders[index] = order;
    return orders;
  });
}

async function resolveConnectedAccount(order) {
  const businesses = await read('businesses', []);
  const business = businesses.find(x => x.id === order.businessId);
  if (!business) return null;
  return business.stripeConnectedAccountId || business.stripeAccountId || business.paymentProviderAccountId || null;
}

async function ensureRevenue(order) {
  let revenue;
  await transaction(['revenue_records', 'payouts'], async tx => {
    const revenueRecords = await tx.read('revenue_records', []);
    revenue = revenueRecords.find(x => x.orderId === order.id && x.type === 'platform_commission');
    if (!revenue) {
      const commission = await calculateCommission(order);
      revenue = {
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
        createdAt: new Date().toISOString(),
        source: 'payment_provider'
      };
      revenueRecords.push(revenue);
      await tx.write('revenue_records', revenueRecords);
    }

    const payouts = await tx.read('payouts', []);
    if (!payouts.some(x => x.orderId === order.id)) {
      payouts.push({
        id: id('payout'),
        orderId: order.id,
        revenueId: revenue.id,
        businessId: order.businessId,
        grossAmount: revenue.grossAmount,
        platformFee: revenue.platformFee,
        providerAmount: revenue.providerAmount,
        currency: revenue.currency,
        status: 'pending',
        provider: 'stripe',
        createdAt: new Date().toISOString()
      });
      await tx.write('payouts', payouts);
    }
  });
  return revenue;
}

async function recordTransaction(order, providerTransactionId, providerStatus, rawEventType) {
  let recorded;
  await transaction(['transactions'], async tx => {
    const transactions = await tx.read('transactions', []);
    recorded = transactions.find(x => x.orderId === order.id && x.providerTransactionId === providerTransactionId);
    if (recorded) return;
    const commission = await calculateCommission(order);
    recorded = {
      id: id('txn'),
      orderId: order.id,
      userId: order.userId,
      businessId: order.businessId,
      serviceId: order.serviceId,
      amount: Number(order.amount || 0),
      currency: String(order.currency || 'USD').toUpperCase(),
      provider: 'stripe',
      providerTransactionId,
      providerStatus,
      platformFee: commission.platformFee,
      providerAmount: commission.providerAmount,
      status: providerStatus === 'succeeded' ? 'succeeded' : providerStatus,
      eventType: rawEventType,
      createdAt: new Date().toISOString()
    };
    transactions.push(recorded);
    await tx.write('transactions', transactions);
  });
  return recorded;
}

async function applyStripeEvent(event, obj, orderId) {
  const providerTransactionId = obj.payment_intent || obj.id || null;
  const eventId = String(event.id || '').trim();
  if (!eventId) throw new Error('Stripe event id is required for idempotent processing');

  const collections = [
    'orders', 'transactions', 'revenue_records', 'payouts', 'payment_webhook_events'
  ];

  return transaction(collections, async tx => {
    const events = await tx.read('payment_webhook_events', []);
    const alreadyProcessed = events.find(row => row.provider === 'stripe' && row.eventId === eventId);
    if (alreadyProcessed) return { duplicate: true, eventId };

    const orders = await tx.read('orders', []);
    const order = orders.find(row => row.id === orderId);
    if (!order) {
      events.push({ id: id('pwe'), provider: 'stripe', eventId, eventType: event.type, status: 'ignored_order_missing', createdAt: new Date().toISOString() });
      await tx.write('payment_webhook_events', events);
      return { ignored: true, reason: 'Order not found' };
    }

    const transactions = await tx.read('transactions', []);
    const revenueRecords = await tx.read('revenue_records', []);
    const payouts = await tx.read('payouts', []);
    const now = new Date().toISOString();
    let result = { order };

    const addTransaction = async status => {
      if (!providerTransactionId) throw new Error('Stripe transaction reference is missing');
      let found = transactions.find(row => row.orderId === order.id && row.providerTransactionId === providerTransactionId);
      if (found) return found;
      const commission = await calculateCommission(order);
      found = {
        id: id('txn'), orderId: order.id, userId: order.userId,
        businessId: order.businessId, serviceId: order.serviceId,
        amount: Number(order.amount || 0), currency: String(order.currency || 'USD').toUpperCase(),
        provider: 'stripe', providerTransactionId, providerStatus: status,
        platformFee: commission.platformFee, providerAmount: commission.providerAmount,
        status: status === 'succeeded' ? 'succeeded' : status,
        eventType: event.type, createdAt: now
      };
      transactions.push(found);
      return found;
    };

    if (event.type === 'checkout.session.completed' && obj.payment_status !== 'paid') {
      result.pending = true;
    } else if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) {
      if (order.paymentStatus !== 'paid') {
        order.paymentStatus = 'paid';
        if (!['completed','fulfilled','delivered','refunded','cancelled'].includes(String(order.status || '').toLowerCase())) order.status = 'confirmed';
        order.paidAt = now;
        order.updatedAt = now;
      }
      result.transaction = await addTransaction('succeeded');

      let revenue = revenueRecords.find(row => row.orderId === order.id && row.type === 'platform_commission');
      if (!revenue) {
        const commission = await calculateCommission(order);
        revenue = {
          id: id('rev'), type: 'platform_commission', orderId: order.id,
          businessId: order.businessId, userId: order.userId,
          serviceId: order.serviceId, serviceName: order.serviceName,
          grossAmount: Number(order.amount || 0), platformRate: commission.platformRate,
          platformFee: commission.platformFee, providerAmount: commission.providerAmount,
          currency: commission.currency, status: 'recognized', createdAt: now,
          source: 'payment_provider'
        };
        revenueRecords.push(revenue);
      }
      if (!payouts.some(row => row.orderId === order.id)) {
        payouts.push({
          id: id('payout'), orderId: order.id, revenueId: revenue.id,
          businessId: order.businessId, grossAmount: revenue.grossAmount,
          platformFee: revenue.platformFee, providerAmount: revenue.providerAmount,
          currency: revenue.currency, status: 'pending', provider: 'stripe', createdAt: now
        });
      }
      result.revenue = revenue;
    } else if (['checkout.session.async_payment_failed', 'payment_intent.payment_failed'].includes(event.type)) {
      if (order.paymentStatus !== 'paid' && order.paymentStatus !== 'refunded') {
        order.paymentStatus = 'failed';
        order.updatedAt = now;
      }
      result.transaction = await addTransaction('failed');
    } else if (event.type === 'charge.refunded') {
      order.paymentStatus = 'refunded';
      order.status = 'refunded';
      order.refundedAt = now;
      order.updatedAt = now;
      for (const record of revenueRecords) {
        if (record.orderId === order.id && record.type === 'platform_commission') record.status = 'reversed';
      }
      result.refunded = true;
    } else {
      result.ignored = true;
      result.type = event.type;
    }

    events.push({ id: id('pwe'), provider: 'stripe', eventId, eventType: event.type, orderId, status: result.ignored ? 'ignored' : result.pending ? 'pending' : 'processed', createdAt: now });
    await tx.write('payment_webhook_events', events);
    await tx.write('orders', orders);
    if (transactions.length) await tx.write('transactions', transactions);
    if (revenueRecords.length || result.revenue || result.refunded) await tx.write('revenue_records', revenueRecords);
    if (payouts.length || result.revenue) await tx.write('payouts', payouts);
    return result;
  });
}

async function createCheckout(order, user, successUrl, cancelUrl) {
  const currency = String(order.currency || 'USD').toLowerCase();
  const amountMinor = toMinor(order.amount, currency);
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) throw new Error('Order amount must be greater than zero');
  const connectedAccount = await resolveConnectedAccount(order);
  const marketplaceMode = String(process.env.STRIPE_MARKETPLACE_MODE || 'true').toLowerCase() !== 'false';
  if (marketplaceMode && !connectedAccount) {
    const error = new Error('Business is not payment-ready: missing Stripe connected account');
    error.status = 409;
    throw error;
  }

  const commission = await calculateCommission(order);
  const feeMinor = toMinor(commission.platformFee, currency);
  const params = {
    'line_items[0][price_data][currency]': currency,
    'line_items[0][price_data][product_data][name]': order.serviceName || 'One World service',
    'line_items[0][price_data][product_data][description]': order.serviceName || 'One World service transaction',
    'line_items[0][price_data][unit_amount]': amountMinor,
    'line_items[0][quantity]': 1,
    mode: 'payment',
    client_reference_id: order.id,
    'metadata[order_id]': order.id,
    'metadata[user_id]': user.id,
    'metadata[service_id]': order.serviceId || '',
    success_url: successUrl || process.env.STRIPE_SUCCESS_URL || '',
    cancel_url: cancelUrl || process.env.STRIPE_CANCEL_URL || ''
  };
  if (!params.success_url || !params.cancel_url) throw new Error('STRIPE_SUCCESS_URL and STRIPE_CANCEL_URL are required');
  params['payment_intent_data[application_fee_amount]'] = feeMinor;
  params['payment_intent_data[transfer_data][destination]'] = connectedAccount;

  const session = await stripeRequest('/v1/checkout/sessions', params);
  order.paymentProvider = 'stripe';
  order.paymentProviderReference = session.id;
  order.paymentStatus = 'checkout_created';
  order.updatedAt = new Date().toISOString();
  await persistOrder(order);
  return session;
}

async function paymentsRoute(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const path = url.pathname;

  if (req.method === 'GET' && path === '/api/payments/status') {
    return json(res, 200, {
      provider: 'stripe',
      configured: stripeConfigured(),
      webhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
      marketplaceMode: String(process.env.STRIPE_MARKETPLACE_MODE || 'true').toLowerCase() !== 'false',
      readyForSandboxOrProductionSetup: stripeMarketplaceReady(),
      transactional: false,
      note: stripeMarketplaceReady()
        ? 'Payment provider credentials are configured; live status still requires a verified merchant setup and successful E2E payment.'
        : 'No production payment processing is active until provider credentials, seller onboarding, webhook verification, and market eligibility are configured.'
    });
  }

  if (req.method === 'POST' && path === '/api/payments/checkout') {
    const user = await getUser(req);
    if (!user) return json(res, 401, { error: 'Unauthorized' });
    if (!stripeConfigured()) return json(res, 503, { error: 'Payment provider not configured', provider: 'stripe' });
    try {
      const payload = await body(req);
      const orderId = String(payload.orderId || '').trim();
      if (!orderId) return json(res, 400, { error: 'orderId is required' });
      const order = await getOrder(orderId);
      if (!order) return json(res, 404, { error: 'Order not found' });
      if (order.userId !== user.id) return json(res, 403, { error: 'Forbidden' });
      if (order.paymentStatus === 'paid') return json(res, 409, { error: 'Order already paid' });
      const session = await createCheckout(order, user, payload.successUrl, payload.cancelUrl);
      return json(res, 200, {
        success: true,
        provider: 'stripe',
        checkoutSessionId: session.id,
        checkoutUrl: session.url,
        order
      });
    } catch (error) {
      return json(res, error.status || 502, { error: error.message || 'Checkout creation failed', provider: 'stripe' });
    }
  }

  if (req.method === 'POST' && path === '/api/payments/webhook/stripe') {
    const secret = process.env.STRIPE_WEBHOOK_SECRET || '';
    if (!secret) return json(res, 503, { error: 'Stripe webhook is not configured' });
    try {
      const raw = await rawBody(req);
      const signature = req.headers['stripe-signature'] || '';
      if (!parseStripeSignature(signature, raw.toString('utf8'), secret)) {
        return json(res, 401, { error: 'Invalid Stripe webhook signature' });
      }
      const event = JSON.parse(raw.toString('utf8'));
      const obj = event?.data?.object || {};
      const orderId = obj?.metadata?.order_id || obj?.client_reference_id || '';
      if (!orderId) return json(res, 200, { received: true, ignored: true, reason: 'No One World order reference' });
      if (!event.id) return json(res, 400, { error: 'Stripe event id is required' });
      const result = await applyStripeEvent(event, obj, orderId);
      return json(res, 200, { received: true, ...result });
    } catch (error) {
      return json(res, 400, { error: error.message || 'Stripe webhook failed' });
    }
  }

  return false;
}

module.exports = { paymentsRoute };
