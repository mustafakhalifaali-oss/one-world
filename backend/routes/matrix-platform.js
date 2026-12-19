'use strict';

const owmWave03_08Expansion = require('../platform/matrix/expansion'); // OWM_WAVE03_08_EXPANSION_IMPORT

const identity = require('../platform/matrix/identity');
const tenancy = require('../platform/matrix/tenancy');
const catalog = require('../platform/matrix/catalog');
const bookings = require('../platform/matrix/bookings');
const team = require('../platform/matrix/team');
const integrations = require('../platform/matrix/integrations');
const globalEcosystemRoute = require('../platform/matrix/global-ecosystem/route'); // OWM_GLOBAL_ECOSYSTEM_ROUTE_V1 // OWM_MATRIX_GLOBAL_EXPANSION_V1

function send(res, status, payload) {
  if (res.writableEnded || res.destroyed) return;
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let finished = false;
    req.on('data', chunk => {
      if (finished) return;
      size += chunk.length;
      if (size > 1024 * 1024) {
        finished = true;
        const error = new Error('Request body exceeds 1 MB.'); error.status = 413;
        reject(error);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (finished) return;
      finished = true;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        const value = JSON.parse(raw);
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('JSON body must be an object.');
        resolve(value);
      } catch (error) {
        error.status = 400;
        reject(error);
      }
    });
    req.on('error', error => { if (!finished) { finished = true; reject(error); } });
  });
}

async function requireAccount(req) {
  const account = await identity.authenticate(req);
  if (!account) throw Object.assign(new Error('Authentication required.'), { status: 401 });
  return account;
}

function routeParams(pathname, pattern) {
  const match = pathname.match(pattern);
  return match ? match.slice(1).map(x => decodeURIComponent(x)) : null;
}

async function matrixPlatformRoute(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const path = url.pathname;
  const handledWave03_08 = await owmWave03_08Expansion.handle(req, res, url); // OWM_WAVE03_08_EXPANSION_DISPATCH
  if (handledWave03_08 !== false) return handledWave03_08;

  // OWM_LOCAL_PREVIEW_ROOT_REDIRECT_V1: local preview only; legacy files and APIs remain untouched.
  if (req.method === 'GET' && path === '/') {
    res.writeHead(302, {
      'Location': '/platform/',
      'Cache-Control': 'no-store',
      'X-OWM-Preview': 'matrix-global'
    });
    res.end();
    return true;
  }
  if (req.method === 'GET' && path === '/platform') {
    res.writeHead(308, { 'Location': '/platform/', 'Cache-Control': 'no-store' });
    res.end();
    return true;
  }
  if (!path.startsWith('/api/platform/')) return false;
  // OWM_GLOBAL_ECOSYSTEM_ROUTE_V1
  const globalEcosystemHandled = await globalEcosystemRoute(req, res);
  if (globalEcosystemHandled !== false) return globalEcosystemHandled;
  try {
    if (req.method === 'GET' && path === '/api/platform/health') {
      return send(res, 200, { status: 'ready', platform: 'One World Matrix', system: 'new-global-platform', timestamp: new Date().toISOString() });
    }
    if (req.method === 'POST' && path === '/api/platform/auth/register') {
      const payload = await readBody(req);
      const result = await identity.register(payload, req);
      return send(res, 201, result);
    }
    if (req.method === 'POST' && path === '/api/platform/auth/login') {
      const payload = await readBody(req);
      const result = await identity.login(payload, req);
      return send(res, 200, result);
    }
    if (req.method === 'POST' && path === '/api/platform/auth/logout') {
      const account = await requireAccount(req);
      await identity.logout(req, account);
      return send(res, 200, { success: true });
    }
    if (req.method === 'GET' && path === '/api/platform/me') {
      const account = await requireAccount(req);
      return send(res, 200, { account, workspaces: await identity.workspaces(account.id) });
    }
    if (req.method === 'GET' && path === '/api/platform/domains') {
      return send(res, 200, { data: await catalog.listDomains() });
    }
    // OWM_MATRIX_GLOBAL_EXPANSION_V1: additive public catalog and external reference integrations
    if (req.method === 'GET' && path === '/api/platform/catalog') {
      return send(res, 200, integrations.getCatalog());
    }
    if (req.method === 'GET' && path === '/api/platform/integrations') {
      return send(res, 200, { data: integrations.integrationsInfo() });
    }
    if (req.method === 'GET' && path === '/api/platform/currencies') {
      return send(res, 200, await integrations.getCurrencies());
    }
    if (req.method === 'GET' && path === '/api/platform/travel/flights/search') {
      const result = await integrations.searchFlights(Object.fromEntries(url.searchParams.entries()), req.socket && req.socket.remoteAddress);
      return send(res, 200, result);
    }
    if (req.method === 'GET' && path === '/api/platform/media/search') {
      const result = await integrations.searchImages(url.searchParams.get('query'), url.searchParams.get('limit'), req.socket && req.socket.remoteAddress);
      return send(res, 200, result);
    }
    if (req.method === 'GET' && path === '/api/platform/fx') {
      const result = await integrations.getFxRates(url.searchParams.get('base'), url.searchParams.get('quotes'), req.socket && req.socket.remoteAddress);
      return send(res, 200, result);
    }
    if (req.method === 'GET' && path === '/api/platform/services') {
      return send(res, 200, { data: await catalog.discover({
        q: url.searchParams.get('q'), category: url.searchParams.get('category'),
        country: url.searchParams.get('country'), serviceType: url.searchParams.get('serviceType'),
        limit: url.searchParams.get('limit')
      }) });
    }
    const detailParams = routeParams(path, /^\/api\/platform\/listings\/([^/]+)$/);
    if (req.method === 'GET' && detailParams) {
      const detail = await catalog.getListingDetail(detailParams[0]);
      return detail ? send(res, 200, detail) : send(res, 404, { error: 'Listing not found.' });
    }
    if (req.method === 'GET' && path === '/api/platform/workspace/services') {
      const account = await requireAccount(req);
      return send(res, 200, { data: await catalog.listTenantServices(account, url.searchParams.get('tenantId')) });
    }
    if (req.method === 'POST' && (path === '/api/platform/providers' || path === '/api/platform/businesses')) {
      const account = await requireAccount(req);
      const payload = await readBody(req);
      const kind = path.endsWith('/providers') ? 'provider' : 'business';
      return send(res, 201, await tenancy.createProfile(account, kind, payload));
    }
    if (req.method === 'GET' && path === '/api/platform/team/members') {
      const account = await requireAccount(req);
      return send(res, 200, { data: await team.listMembers(account, url.searchParams.get('tenantId')) });
    }
    if (req.method === 'POST' && path === '/api/platform/team/members') {
      const account = await requireAccount(req);
      return send(res, 201, await team.addMember(account, await readBody(req)));
    }
    const memberParams = routeParams(path, /^\/api\/platform\/team\/members\/([^/]+)$/);
    if (req.method === 'PATCH' && memberParams) {
      const account = await requireAccount(req);
      return send(res, 200, await team.changeMember(account, memberParams[0], await readBody(req)));
    }
    if (req.method === 'GET' && path === '/api/platform/provider/portal') {
      const account = await requireAccount(req);
      const tenantId = url.searchParams.get('tenantId');
      const data = await tenancy.getPortal(account.id, tenantId, 'provider');
      return data ? send(res, 200, data) : send(res, 404, { error: 'Provider workspace not found.' });
    }
    if (req.method === 'GET' && path === '/api/platform/business/portal') {
      const account = await requireAccount(req);
      const tenantId = url.searchParams.get('tenantId');
      const data = await tenancy.getPortal(account.id, tenantId, 'business');
      return data ? send(res, 200, data) : send(res, 404, { error: 'Business workspace not found.' });
    }
    if (req.method === 'POST' && path === '/api/platform/services') {
      const account = await requireAccount(req);
      return send(res, 201, await catalog.createService(account, await readBody(req)));
    }
    const offerParams = routeParams(path, /^\/api\/platform\/services\/([^/]+)\/offers$/);
    if (req.method === 'POST' && offerParams) {
      const account = await requireAccount(req);
      return send(res, 201, await catalog.createOffer(account, offerParams[0], await readBody(req)));
    }
    const publishParams = routeParams(path, /^\/api\/platform\/listings\/([^/]+)\/publish$/);
    if (req.method === 'POST' && publishParams) {
      const account = await requireAccount(req);
      const payload = await readBody(req);
      return send(res, 200, await catalog.publishListing(account, publishParams[0], String(payload.tenantId || '')));
    }
    const availabilityParams = routeParams(path, /^\/api\/platform\/listings\/([^/]+)\/availability$/);
    if (req.method === 'POST' && availabilityParams) {
      const account = await requireAccount(req);
      return send(res, 201, await catalog.addAvailability(account, availabilityParams[0], await readBody(req)));
    }
    if (req.method === 'POST' && path === '/api/platform/bookings') {
      const account = await requireAccount(req);
      return send(res, 201, await bookings.createBooking(account, await readBody(req)));
    }
    if (req.method === 'GET' && path === '/api/platform/bookings') {
      const account = await requireAccount(req);
      return send(res, 200, { data: await bookings.listBookings(account, url.searchParams.get('tenantId')) });
    }
    const bookingParams = routeParams(path, /^\/api\/platform\/bookings\/([^/]+)\/status$/);
    if (req.method === 'POST' && bookingParams) {
      const account = await requireAccount(req);
      return send(res, 200, await bookings.changeBookingStatus(account, bookingParams[0], await readBody(req)));
    }
    return send(res, 404, { error: 'Platform endpoint not found.' });
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status :
      error.code === '23505' ? 409 : error.code === '23503' ? 400 : 500;
    if (status >= 500) {
      console.error(JSON.stringify({ event: 'matrix_platform_error', code: error.code || 'INTERNAL_ERROR', message: String(error.message || '').slice(0, 180), path }));
      return send(res, 500, { error: 'Platform operation failed. Check server logs for the request event.' });
    }
    return send(res, status, { error: error.message || 'Request failed.' });
  }
}

module.exports = { matrixPlatformRoute };
