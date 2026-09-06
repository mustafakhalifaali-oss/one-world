'use strict';

const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { activationForService } = require('../providers/provider-activation');
const { priorityFor } = require('./provider-priority');
const { allProviderStatus } = require('../providers/provider-status');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function buildReadiness() {
  const providers = allProviderStatus();
  const providerMap = new Map(providers.map(p => [p.provider, p]));
  const services = ONE_WORLD_MASTER_MAP.services.map(service => {
    const priority = priorityFor(service);
    const activation = activationForService(service.id);
    const candidates = (activation.candidates || []).map(c => ({
      ...c,
      ready: Boolean(c.enabled && c.configured && (!c.blockers || c.blockers.length === 0))
    }));
    const readyCandidate = candidates.find(c => c.ready);
    const blockerSet = new Set();
    for (const c of candidates) {
      for (const blocker of c.blockers || []) blockerSet.add(blocker);
    }
    const activationState = activation.activationState;
    let readiness = 'NOT_READY';
    if (activationState === 'PLATFORM') readiness = 'READY';
    else if (readyCandidate) readiness = 'READY_TO_EXECUTE';
    else if (candidates.length && blockerSet.size) readiness = 'BLOCKED_BY_CONFIGURATION';
    else if (!candidates.length) readiness = 'NO_PROVIDER_CANDIDATE';

    return {
      id: service.id,
      name: service.name,
      domain: service.domain,
      tier: priority.tier,
      score: priority.score,
      activationState,
      readiness,
      provider: readyCandidate?.provider || activation.provider || null,
      candidates,
      blockers: [...blockerSet]
    };
  });

  const counts = {};
  for (const item of services) counts[item.readiness] = (counts[item.readiness] || 0) + 1;
  return {
    version: 'L5-M.8',
    totalServices: services.length,
    counts,
    providers: providers.map(p => ({
      provider: p.provider,
      enabled: p.enabled,
      configured: p.configured,
      blockers: p.blockers || []
    })),
    services
  };
}

function providerReadinessRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname === '/api/providers/readiness') {
    return json(res, 200, buildReadiness());
  }

  if (url.pathname === '/api/providers/readiness/targets') {
    const limitRaw = Number(url.searchParams.get('limit') || 25);
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(Math.floor(limitRaw), 1), 100) : 25;
    const data = buildReadiness();
    const targets = data.services
      .filter(x => x.readiness === 'BLOCKED_BY_CONFIGURATION')
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .slice(0, limit);
    return json(res, 200, {
      version: 'L5-M.8',
      count: targets.length,
      targets
    });
  }

  return false;
}

module.exports = { providerReadinessRoute };
