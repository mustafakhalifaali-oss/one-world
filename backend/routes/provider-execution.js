'use strict';
const { routeByFamily, familyForService } = require('../providers/provider-family-router');
const { normalizeProviderResponse } = require('../providers/provider-result-quality');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

async function providerExecutionRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/providers/execute') return false;
  const service = String(url.searchParams.get('service') || '').trim();
  if (!service) return json(res, 400, { error: 'service is required' });
  const family = familyForService(service);
  if (!family) return json(res, 404, { error: 'No provider family mapped', service });
  if (family === 'internal') {
    return json(res, 409, {
      error: 'Service is an internal platform capability',
      service,
      family,
      capability: 'LIVE_PLATFORM'
    });
  }
  try {
    const result = await routeByFamily({
      service,
      query: url.searchParams.get('q') || '',
      location: url.searchParams.get('location') || '',
      country: url.searchParams.get('country') || '',
      lang: url.searchParams.get('lang') || 'en',
      limit: url.searchParams.get('limit') || 10,
      offset: url.searchParams.get('offset') || 0
    });
    if (!result) return json(res, 503, { error: 'Provider family unavailable', service, family });
    const normalized = normalizeProviderResponse(result, { limit: Number(url.searchParams.get('limit') || 10) });
    const statusCode = normalized.enabled === false ? 503 : 200;
    return json(res, statusCode, { service, ...normalized });
  } catch (error) {
    return json(res, 502, {
      error: 'Provider execution failed',
      service,
      family,
      message: error.message
    });
  }
}
module.exports = { providerExecutionRoute };
