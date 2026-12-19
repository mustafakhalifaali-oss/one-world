'use strict';

const { OwmRepository, OwmError, handleApiError } = require('../owm-core-engine');
const { latestRates } = require('../providers/frankfurter');

const repo = new OwmRepository();
let initPromise = null;

function ensureRepo() {
  if (!initPromise) {
    initPromise = repo.init();
  }
  return initPromise;
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
  return true;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 256 * 1024) {
        reject(new OwmError(413, 'PAYLOAD_TOO_LARGE', 'Request body exceeds 256KB limit.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new OwmError(400, 'INVALID_JSON', 'Malformed JSON body.'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

function extractBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return req.headers['x-owm-token'] || '';
}

const SUBSCRIPTION_PLANS = [
  { code: 'free', nameAr: 'الباقة الأساسية', nameEn: 'Essential Free', monthlyUsd: 0, features: ['196 countries catalog', 'Smart search & comparison', 'Draft orders'] },
  { code: 'plus', nameAr: 'باقة بلس العالمية', nameEn: 'Global Plus', monthlyUsd: 19, features: ['Priority multi-service routing', 'Saved travel & health profiles', 'Multi-currency wallet tools'] },
  { code: 'pro', nameAr: 'باقة الأعمال المحترفة', nameEn: 'Business Pro', monthlyUsd: 79, features: ['Provider storefront & verified badge', 'API & team roles', 'Analytics & lead routing'] },
  { code: 'enterprise', nameAr: 'باقة المؤسسات', nameEn: 'Enterprise Matrix', monthlyUsd: 299, features: ['Dedicated SLA & custom integrations', 'Multi-region compliance', 'Volume order orchestration'] }
];

const ALL_13_DOMAINS = [
  { slug: 'travel', ar: 'الطيران والسفر', en: 'Travel & Aviation' },
  { slug: 'hotels', ar: 'الفنادق والضيافة', en: 'Hotels & Hospitality' },
  { slug: 'health', ar: 'الأطباء والصحة', en: 'Healthcare & Doctors' },
  { slug: 'real-estate', ar: 'العقارات والإنشاءات', en: 'Real Estate' },
  { slug: 'education', ar: 'التعليم والمنح', en: 'Education & Scholarships' },
  { slug: 'jobs', ar: 'الوظائف والأعمال', en: 'Jobs & Careers' },
  { slug: 'food', ar: 'الطعام والتوصيل', en: 'Food & Delivery' },
  { slug: 'pro-services', ar: 'الخدمات المهنية', en: 'Professional Services' },
  { slug: 'business-setup', ar: 'تأسيس الشركات', en: 'Business Incorporation' },
  { slug: 'payments-fx', ar: 'المالية والمدفوعات', en: 'Payments & Finance' },
  { slug: 'tech-ai', ar: 'التقنية والبرمجيات', en: 'Tech & Software' },
  { slug: 'logistics', ar: 'التجارة وسلاسل الإمداد', en: 'Trade & Logistics' },
  { slug: 'events-media', ar: 'الفعاليات والإعلام', en: 'Events & Media' }
];

async function v2CoreRoute(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const pathname = url.pathname;

  if (!pathname.startsWith('/api/v2/')) {
    return false;
  }

  try {
    const dbStatus = await ensureRepo();

    if (req.method === 'GET' && pathname === '/api/v2/health') {
      return sendJson(res, 200, {
        ok: true,
        platform: 'One World Matrix',
        apiVersion: '2.0.0',
        metrics: { countries: 196, domains: 13, services: 620, options: 33000 },
        storage: dbStatus,
        payments: {
          mode: process.env.OWM_LIVE_CHARGES_ENABLED === 'true' ? 'commercial_ready' : 'staging_hold',
          liveChargesEnabled: process.env.OWM_LIVE_CHARGES_ENABLED === 'true'
        },
        timestamp: new Date().toISOString()
      });
    }

    if (req.method === 'GET' && pathname === '/api/v2/catalog/domains') {
      return sendJson(res, 200, { ok: true, count: ALL_13_DOMAINS.length, domains: ALL_13_DOMAINS });
    }

    if (req.method === 'GET' && pathname === '/api/v2/fx-rates') {
      try {
        const base = String(url.searchParams.get('base') || 'USD').toUpperCase();
        const quotes = String(url.searchParams.get('quotes') || 'EUR,GBP,JPY,CNY,CAD,AUD,CHF')
          .toUpperCase().split(',').map(value => value.trim()).filter(value => /^[A-Z]{3}$/.test(value)).slice(0, 10);
        if (!/^[A-Z]{3}$/.test(base) || !quotes.length) {
          return sendJson(res, 400, { ok: false, error: 'INVALID_CURRENCY_SELECTION' });
        }
        const data = await latestRates({ base, quotes: quotes.join(',') });
        return sendJson(res, 200, {
          ok: true,
          base,
          source: data.provider,
          indicative: true,
          liveProviderConfigured: true,
          disclaimer: 'Reference FX only; not a bank, cash, card, transfer or payment quote.',
          updatedAt: new Date().toISOString(),
          rates: Object.fromEntries((data.results || []).map(row => [row.quote, Number(row.rate)]))
        });
      } catch (error) {
        return sendJson(res, 502, { ok: false, error: 'FX_REFERENCE_UNAVAILABLE', message: error.message || 'Reference rates unavailable' });
      }
    }

    if (req.method === 'GET' && pathname === '/api/v2/subscriptions/plans') {
      return sendJson(res, 200, { ok: true, plans: SUBSCRIPTION_PLANS });
    }

    if (req.method === 'POST' && pathname === '/api/v2/auth/register') {
      const body = await readJsonBody(req);
      const user = await repo.registerUser(body);
      return sendJson(res, 201, { ok: true, user });
    }

    if (req.method === 'POST' && pathname === '/api/v2/auth/login') {
      const body = await readJsonBody(req);
      const session = await repo.loginUser(body);
      return sendJson(res, 200, { ok: true, ...session });
    }

    if (req.method === 'GET' && pathname === '/api/v2/me') {
      const token = extractBearerToken(req);
      const user = await repo.getSessionUser(token);
      if (!user) {
        throw new OwmError(401, 'UNAUTHORIZED', 'Valid session token is required.');
      }
      return sendJson(res, 200, { ok: true, user });
    }

    if (req.method === 'POST' && pathname === '/api/v2/providers/apply') {
      const body = await readJsonBody(req);
      if (!body.email && !body.organizationName) {
        throw new OwmError(400, 'INVALID_PROVIDER_APPLICATION', 'Provide organization name or work email.');
      }
      repo.store.providerApplications = repo.store.providerApplications || [];
      const record = {
        id: repo.store.providerApplications.length + 1,
        organizationName: String(body.organizationName || '').trim(),
        email: String(body.email || '').trim().toLowerCase(),
        domainSlug: String(body.domainSlug || 'pro-services'),
        countryCode: String(body.countryCode || 'EG').toUpperCase(),
        status: 'submitted_for_review',
        createdAt: new Date().toISOString()
      };
      repo.store.providerApplications.push(record);
      repo._saveLocalStore();
      return sendJson(res, 201, { ok: true, application: record });
    }

    if (req.method === 'POST' && pathname === '/api/v2/payments/prepare') {
      const token = extractBearerToken(req);
      const user = await repo.getSessionUser(token);
      if (!user) {
        throw new OwmError(401, 'UNAUTHORIZED', 'Valid session token is required to prepare a payment.');
      }
      const body = await readJsonBody(req);
      const intent = await repo.preparePaymentIntent({
        userId: user.id,
        orderId: body.orderId || null,
        amountCents: Number(body.amountCents || 0),
        currency: body.currency || user.preferred_currency || 'USD'
      });
      return sendJson(res, 201, { ok: true, intent });
    }

    throw new OwmError(404, 'ROUTE_NOT_FOUND', `Endpoint ${pathname} not found.`);
  } catch (err) {
    handleApiError(res, err);
    return true;
  }
}

module.exports = { v2CoreRoute };
