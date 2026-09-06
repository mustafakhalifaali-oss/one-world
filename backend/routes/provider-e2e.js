'use strict';
const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { executeService } = require('../providers/e2e-service-runner');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

async function providerE2ERoute(req, res) {
  if (req.method !== 'GET') return false;
  const u = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (u.pathname !== '/api/providers/e2e') return false;

  const requested = String(u.searchParams.get('service') || '').trim();
  const limit = Math.max(1, Math.min(25, Number(u.searchParams.get('limit') || 10)));
  const services = requested
    ? ONE_WORLD_MASTER_MAP.services.filter(s => s.id === requested).map(s => s.id)
    : ONE_WORLD_MASTER_MAP.services.slice(0, limit).map(s => s.id);

  if (requested && !services.length) return json(res, 404, { error: 'Service not found', service: requested });

  const context = {
    country: u.searchParams.get('country') || 'eg',
    location: u.searchParams.get('location') || 'Cairo',
    lang: u.searchParams.get('lang') || 'en'
  };

  const results = [];
  for (const service of services) {
    results.push(await executeService(service, context));
  }

  return json(res, 200, {
    version: 'L5-M.5',
    requested: requested || null,
    services: results.length,
    results
  });
}
module.exports = { providerE2ERoute };
