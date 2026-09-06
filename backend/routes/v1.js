const { healthRoute } = require('./health');
const { readinessRoute } = require('./readiness');
const { servicesRoute } = require('./services');
const { discoveryRoute } = require('./discovery');
const { commerceRoute } = require('./commerce');
const { providerStatusRoute } = require('./provider-status');
const { serviceActionsRoute } = require('./service-actions');
const { contractsRoute } = require('./contracts');
const { validateV1 } = require('../api/contracts');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function cloneReq(req, url) {
  const proxy = Object.create(req);
  proxy.url = url;
  return proxy;
}

async function v1Route(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (!url.pathname.startsWith('/api/v1/')) return false;

  if (url.pathname === '/api/v1/contracts') {
    return contractsRoute(req, res);
  }

  const errors = validateV1(url.pathname, url.searchParams);
  if (errors.length) {
    return json(res, 422, {
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: errors,
      requestId: res.getHeader('X-Request-ID') || null
    });
  }

  const map = {
    '/api/v1/health': ['/api/health', healthRoute],
    '/api/v1/readiness': ['/api/readiness', readinessRoute],
    '/api/v1/services': ['/api/services' + (url.search || ''), servicesRoute],
    '/api/v1/discovery': ['/api/discovery' + (url.search || ''), discoveryRoute],
    '/api/v1/commerce/search': ['/api/commerce/search' + (url.search || ''), commerceRoute],
    '/api/v1/providers/status': ['/api/providers/status', providerStatusRoute],
    '/api/v1/service-action': ['/api/service-action' + (url.search || ''), serviceActionsRoute]
  };

  const target = map[url.pathname];
  if (!target) {
    return json(res, 404, {
      error: 'API endpoint not found',
      code: 'NOT_FOUND',
      apiVersion: '1',
      requestId: res.getHeader('X-Request-ID') || null
    });
  }

  return target[1](cloneReq(req, target[0]), res);
}

module.exports = { v1Route };
