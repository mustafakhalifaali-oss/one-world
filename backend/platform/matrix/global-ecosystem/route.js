'use strict';

const identity = require('../identity');
const engine = require('./engine');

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
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 256 * 1024) {
        const error = Object.assign(new Error('Request body is too large.'), { status: 413 });
        reject(error);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        const value = JSON.parse(raw);
        if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('JSON object required.');
        resolve(value);
      } catch (error) { error.status = 400; reject(error); }
    });
    req.on('error', reject);
  });
}

async function accountFor(req) {
  const account = await identity.authenticate(req);
  if (!account) throw Object.assign(new Error('Authentication required.'), { status: 401 });
  return account;
}

function match(path, pattern) {
  const result = path.match(pattern);
  return result ? result.slice(1).map(value => decodeURIComponent(value)) : null;
}

async function globalEcosystemRoute(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const path = url.pathname;
  if (!path.startsWith('/api/platform/global/')) return false;
  try {
    if (req.method === 'GET' && path === '/api/platform/global/taxonomy') return send(res, 200, engine.taxonomy());
    if (req.method === 'GET' && path === '/api/platform/global/overview') return send(res, 200, await engine.overview());
    if (req.method === 'GET' && path === '/api/platform/global/search') {
      return send(res, 200, await engine.globalSearch({ q: url.searchParams.get('q'), taxonomyId: url.searchParams.get('taxonomyId'), countryCode: url.searchParams.get('countryCode'), limit: url.searchParams.get('limit') }));
    }
    if (req.method === 'GET' && path === '/api/platform/global/sources') return send(res, 200, { data: await engine.listSources() });
    const serviceProvenance = match(path, /^\/api\/platform\/global\/services\/([^/]+)\/provenance$/);
    if (serviceProvenance && req.method === 'GET') return send(res,200,{data:await engine.listServiceProvenance(serviceProvenance[0])});
    if (serviceProvenance && req.method === 'POST') { const account=await accountFor(req); return send(res,201,await engine.addServiceProvenance(account,serviceProvenance[0],await readBody(req))); }
    if (req.method === 'GET' && path === '/api/platform/global/real-estate/search') return send(res, 200, await engine.searchProperties(Object.fromEntries(url.searchParams.entries())));
    if (req.method === 'POST' && path === '/api/platform/global/real-estate') {
      const account = await accountFor(req);
      return send(res, 201, await engine.savePropertyRecord(account, await readBody(req)));
    }
    if (req.method === 'GET' && path === '/api/platform/global/education/search') return send(res, 200, await engine.searchEducationPrograms(Object.fromEntries(url.searchParams.entries())));
    if (req.method === 'POST' && path === '/api/platform/global/education') {
      const account = await accountFor(req);
      return send(res, 201, await engine.saveEducationProgram(account, await readBody(req)));
    }
    if (req.method === 'GET' && path === '/api/platform/global/country-readiness') {
      return send(res, 200, await engine.countryReadiness(url.searchParams.get('countryCode')));
    }
    const adminSource = match(path, /^\/api\/platform\/global\/admin\/sources\/([^/]+)$/);
    if (adminSource && req.method === 'PATCH') { const account=await accountFor(req); return send(res,200,await engine.updateSourceAccess(account,adminSource[0],await readBody(req))); }
    if (req.method === 'POST' && path === '/api/platform/global/admin/country-readiness') { const account=await accountFor(req); return send(res,200,await engine.updateCountryReadiness(account,await readBody(req))); }
    if (req.method === 'POST' && path === '/api/platform/global/verification-records') { const account=await accountFor(req); return send(res,201,await engine.submitVerificationRecord(account,await readBody(req))); }
    if (req.method === 'GET' && path === '/api/platform/global/admin/verifications') { const account=await accountFor(req); return send(res,200,{data:await engine.listVerificationsForAdmin(account,{status:url.searchParams.get('status')||''})}); }
    const adminVerification=match(path,/^\/api\/platform\/global\/admin\/verifications\/([^/]+)\/review$/);
    if(adminVerification&&req.method==='POST'){const account=await accountFor(req);return send(res,200,await engine.reviewVerification(account,adminVerification[0],await readBody(req)));}
    if (req.method === 'POST' && path === '/api/platform/global/requests') {
      const account = await accountFor(req);
      return send(res, 201, await engine.createRequest(account, await readBody(req)));
    }
    if (req.method === 'GET' && path === '/api/platform/global/requests') {
      const account = await accountFor(req);
      return send(res, 200, { data: await engine.listRequests(account, {
        view: url.searchParams.get('view') || 'mine', tenantId: url.searchParams.get('tenantId') || ''
      }) });
    }
    const requestMessages = match(path, /^\/api\/platform\/global\/requests\/([^/]+)\/messages$/);
    if (requestMessages && req.method === 'GET') {
      const account = await accountFor(req);
      return send(res, 200, { data: await engine.listMessages(account, requestMessages[0], url.searchParams.get('tenantId') || '') });
    }
    if (requestMessages && req.method === 'POST') {
      const account = await accountFor(req);
      return send(res, 201, await engine.sendMessage(account, requestMessages[0], await readBody(req)));
    }
    const requestQuotes = match(path, /^\/api\/platform\/global\/requests\/([^/]+)\/quotes$/);
    if (requestQuotes && req.method === 'POST') {
      const account = await accountFor(req);
      return send(res, 201, await engine.createQuote(account, requestQuotes[0], await readBody(req)));
    }
    const requestDetails = match(path, /^\/api\/platform\/global\/requests\/([^/]+)$/);
    if (requestDetails && req.method === 'GET') {
      const account = await accountFor(req);
      const result = await engine.getRequest(account, requestDetails[0], url.searchParams.get('tenantId') || '');
      return result ? send(res, 200, result) : send(res, 404, { error: 'Request not found.' });
    }
    const quoteDecision = match(path, /^\/api\/platform\/global\/quotes\/([^/]+)\/decision$/);
    if (quoteDecision && req.method === 'POST') {
      const account = await accountFor(req);
      return send(res, 200, await engine.decideQuote(account, quoteDecision[0], await readBody(req)));
    }
    if (req.method === 'GET' && path === '/api/platform/global/orders') {
      const account = await accountFor(req);
      return send(res, 200, { data: await engine.listOrders(account, url.searchParams.get('tenantId') || '') });
    }
    const orderStatus = match(path, /^\/api\/platform\/global\/orders\/([^/]+)\/status$/);
    if (orderStatus && req.method === 'POST') {
      const account = await accountFor(req);
      return send(res, 200, await engine.changeOrderStatus(account, orderStatus[0], await readBody(req)));
    }
    return send(res, 404, { error: 'Global ecosystem endpoint not found.' });
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status :
      error.code === '23505' ? 409 : error.code === '23503' ? 400 : 500;
    if (status >= 500) {
      console.error(JSON.stringify({ event: 'global_ecosystem_error', code: error.code || 'INTERNAL_ERROR', path, message: String(error.message || '').slice(0, 160) }));
      return send(res, 500, { error: 'Global ecosystem operation failed.' });
    }
    return send(res, status, { error: error.message || 'Request failed.' });
  }
}

module.exports = globalEcosystemRoute;
