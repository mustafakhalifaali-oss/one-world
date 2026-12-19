const crypto = require('crypto');
const { read, write, id } = require('../core/repository');
const { calculateCommission } = require('./monetization');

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
  const sessions = await read('sessions', []);
  const session = sessions.find(x => x.token === token);
  if (!session) return null;
  const users = await read('users', []);
  return users.find(x => x.id === session.userId) || null;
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
  const orders = await read('orders', []);
  const index = orders.findIndex(x => x.id === order.id);
  if (index < 0) orders.push(order); else orders[index] = order;
  await write('orders', orders);
}

async function resolveConnectedAccount(order) {
  const businesses = await read('businesses', []);
  const business = businesses.find(x => x.id === order.businessId);
  if (!business) return null;
  return business.stripeConnectedAccountId || business.stripeAccountId || business.paymentProviderAccountId || null;
}

async function ensureRevenue(order) {
  const revenueRecords = await read('revenue_records', []);
  let existing = revenueRecords.find(x => x.orderId === order.id && x.type === 'platform_commission');
  if (existing) return existing;
  const commission = await calculateCommission(order);
  existing = {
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
  revenueRecords.push(existing);
  await write('revenue_records', revenueRecords);

  const payouts = await read('payouts', []);
  if (!payouts.some(x => x.orderId === order.id)) {
    payouts.push({
      id: id('payout'),
      orderId: order.id,
      revenueId: existing.id,
      businessId: order.businessId,
      grossAmount: existing.grossAmount,
      platformFee: existing.platformFee,
      providerAmount: existing.providerAmount,
      currency: existing.currency,
      status: 'pending',
      provider: 'stripe',
      createdAt: new Date().toISOString()
    });
    await write('payouts', payouts);
  }
  return existing;
}

async function recordTransaction(order, providerTransactionId, providerStatus, rawEventType) {
  const transactions = await read('transactions', []);
  const found = transactions.find(x => x.orderId === order.id && x.providerTransactionId === providerTransactionId);
  if (found) return found;
  const commission = await calculateCommission(order);
  const transaction = {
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
  transactions.push(transaction);
  await write('transactions', transactions);
  return transaction;
}

async function markPaid(order, providerTransactionId, eventType) {
  if (order.paymentStatus === 'paid') {
    return { order, revenue: await ensureRevenue(order) };
  }
  order.paymentStatus = 'paid';
  if (order.status === 'pending') order.status = 'confirmed';
  order.paidAt = new Date().toISOString();
  order.updatedAt = new Date().toISOString();
  await persistOrder(order);
  const transaction = await recordTransaction(order, providerTransactionId, 'succeeded', eventType);
  const revenue = await ensureRevenue(order);
  return { order, transaction, revenue };
}

async function markFailed(order, providerTransactionId, eventType) {
  order.paymentStatus = 'failed';
  order.updatedAt = new Date().toISOString();
  await persistOrder(order);
  const transaction = await recordTransaction(order, providerTransactionId, 'failed', eventType);
  return { order, transaction };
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
      transactional: stripeMarketplaceReady(),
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
      const order = await getOrder(orderId);
      if (!order) return json(res, 200, { received: true, ignored: true, reason: 'Order not found' });

      if (event.type === 'checkout.session.completed') {
        if (obj.payment_status === 'paid') {
          const result = await markPaid(order, obj.payment_intent || obj.id, event.type);
          return json(res, 200, { received: true, ...result });
        }
        return json(res, 200, { received: true, pending: true });
      }
      if (event.type === 'checkout.session.async_payment_succeeded') {
        const result = await markPaid(order, obj.payment_intent || obj.id, event.type);
        return json(res, 200, { received: true, ...result });
      }
      if (event.type === 'checkout.session.async_payment_failed' || event.type === 'payment_intent.payment_failed') {
        const result = await markFailed(order, obj.payment_intent || obj.id, event.type);
        return json(res, 200, { received: true, ...result });
      }
      if (event.type === 'charge.refunded') {
        order.paymentStatus = 'refunded';
        order.status = 'refunded';
        order.refundedAt = new Date().toISOString();
        await persistOrder(order);
        const revenue = await read('revenue_records', []);
        for (const record of revenue) if (record.orderId === order.id && record.type === 'platform_commission') record.status = 'reversed';
        await write('revenue_records', revenue);
        return json(res, 200, { received: true, refunded: true, order });
      }

      return json(res, 200, { received: true, ignored: true, type: event.type });
    } catch (error) {
      return json(res, 400, { error: error.message || 'Stripe webhook failed' });
    }
  }

  return false;
}

module.exports = { paymentsRoute };
