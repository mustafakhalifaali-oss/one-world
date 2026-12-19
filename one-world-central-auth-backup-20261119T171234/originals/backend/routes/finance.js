const { read, transaction, id } = require('../core/repository');
const { latestRates } = require('../providers/frankfurter');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

async function auth(req) {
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
      if (raw.length > 256 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

async function financeRoute(req, res) {
  if (!req.url) return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const path = url.pathname;

  if (req.method === 'GET' && path === '/api/finance/rates') {
    try {
      const base = (url.searchParams.get('base') || 'USD').toUpperCase();
      const quotes = (url.searchParams.get('quotes') || 'EUR,GBP,JPY,CNY,EGP,SAR,AED').toUpperCase();
      const data = await latestRates({ base, quotes });
      return json(res, 200, data);
    } catch (error) {
      return json(res, 502, { error: 'Exchange provider unavailable', message: error.message || 'Provider error' });
    }
  }

  const user = await auth(req);
  const protectedPaths = [
    '/api/finance/wallet',
    '/api/finance/payment-methods',
    '/api/finance/transactions',
    '/api/finance/invoices',
    '/api/finance/credits'
  ];
  if (protectedPaths.some(p => path === p || path.startsWith(`${p}/`))) {
    if (!user) return json(res, 401, { error: 'Unauthorized' });
  }

  if (req.method === 'GET' && path === '/api/finance/wallet') {
    let wallet;
    await transaction(['wallets'], async tx => {
      const wallets = await tx.read('wallets', []);
      wallet = wallets.find(x => x.userId === user.id);
      if (!wallet) {
        wallet = { id: id('wlt'), userId: user.id, defaultCurrency: 'USD', balance: 0, status: 'active', createdAt: new Date().toISOString() };
        wallets.push(wallet);
        await tx.write('wallets', wallets);
      }
    });
    return json(res, 200, wallet);
  }

  if (req.method === 'GET' && path === '/api/finance/payment-methods') {
    const rows = (await read('payment_methods', [])).filter(x => x.userId === user.id);
    return json(res, 200, { count: rows.length, data: rows });
  }

  if (req.method === 'POST' && path === '/api/finance/payment-methods') {
    try {
      const payload = await body(req);
      const type = String(payload.type || '').trim().toLowerCase();
      if (!['card', 'bank', 'paypal', 'apple_pay', 'google_pay'].includes(type)) {
        return json(res, 400, { error: 'Unsupported payment method type' });
      }
      const label = String(payload.label || type).trim().slice(0, 80);
      let record;
      await transaction(['payment_methods'], async tx => {
        const methods = await tx.read('payment_methods', []);
        record = {
          id: id('pm'), userId: user.id, type, label,
          display: type === 'card' ? String(payload.display || 'Saved card').slice(0, 50) : label,
          providerCustomerRef: null,
          status: 'configured_pending_provider',
          createdAt: new Date().toISOString()
        };
        methods.push(record);
        await tx.write('payment_methods', methods);
      });
      return json(res, 201, record);
    } catch (error) {
      return json(res, 400, { error: error.message || 'Payment method creation failed' });
    }
  }

  if (req.method === 'GET' && path === '/api/finance/transactions') {
    const rows = (await read('transactions', [])).filter(x => x.userId === user.id);
    return json(res, 200, { count: rows.length, data: rows });
  }

  if (req.method === 'GET' && path === '/api/finance/invoices') {
    const rows = (await read('invoices', [])).filter(x => x.userId === user.id);
    return json(res, 200, { count: rows.length, data: rows });
  }

  if (req.method === 'GET' && path === '/api/finance/credits') {
    const rows = (await read('credits', [])).filter(x => x.userId === user.id);
    return json(res, 200, { count: rows.length, data: rows, balance: rows.reduce((n, x) => n + Number(x.amount || 0), 0) });
  }

  return false;
}

module.exports = { financeRoute };
