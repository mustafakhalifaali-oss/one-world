'use strict';

const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { activationForService } = require('../providers/provider-activation');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function activationRoute(req, res) {
  if (req.method !== 'GET') return false;
  const u = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (u.pathname !== '/api/providers/activation') return false;

  const requested = String(u.searchParams.get('service') || '').trim();
  const items = requested
    ? ONE_WORLD_MASTER_MAP.services.filter(s => s.id === requested)
    : ONE_WORLD_MASTER_MAP.services;

  if (requested && !items.length) return json(res, 404, { error: 'Service not found', service: requested });

  const services = items.map(s => activationForService(s.id));
  const counts = {};
  for (const item of services) counts[item.activationState] = (counts[item.activationState] || 0) + 1;

  return json(res, 200, {
    version: 'L5-M.4',
    services: services.length,
    counts,
    data: services
  });
}

module.exports = { activationRoute };
