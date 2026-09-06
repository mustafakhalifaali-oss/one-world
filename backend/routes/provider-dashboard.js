'use strict';

const fs = require('fs');
const path = require('path');
const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { activationForService } = require('../providers/provider-activation');
const { allProviderStatus } = require('../providers/provider-status');
const { priorityFor } = require('../routes/provider-priority');
const { connectivityReport } = require('./provider-connectivity');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

const VERIFY_FILE = path.join(__dirname, '../../database/data/provider-e2e-verification.json');
function loadVerification() {
  try { return JSON.parse(fs.readFileSync(VERIFY_FILE, 'utf8')); }
  catch { return { version: 'L5-M.9', services: {} }; }
}

function readinessFor(activation) {
  if (activation.activationState === 'PLATFORM') return 'READY';
  const candidates = activation.candidates || [];
  const ready = candidates.some(c => c.enabled && c.configured && !(c.blockers || []).length);
  if (ready) return 'READY_TO_EXECUTE';
  if (candidates.length && candidates.some(c => (c.blockers || []).length)) return 'BLOCKED_BY_CONFIGURATION';
  if (!candidates.length) return 'NO_PROVIDER_CANDIDATE';
  return 'NOT_READY';
}

async function buildDashboard({ probe = false } = {}) {
  const services = ONE_WORLD_MASTER_MAP.services;
  const providerStatuses = allProviderStatus();
  const providerMap = new Map(providerStatuses.map(p => [p.provider, p]));
  const verification = loadVerification();
  const verifiedMap = verification.services || {};

  const data = services.map(service => {
    const priority = priorityFor(service);
    const activation = activationForService(service.id);
    const readiness = readinessFor(activation);
    const provider = activation.provider || null;
    const providerStatus = provider ? providerMap.get(provider) || null : null;
    const verified = verifiedMap[service.id];
    return {
      id: service.id,
      name: service.name,
      domain: service.domain,
      tier: priority.tier,
      priorityScore: priority.score,
      activationState: activation.activationState,
      readiness,
      provider,
      providerConfigured: providerStatus ? Boolean(providerStatus.configured) : null,
      providerEnabled: providerStatus ? Boolean(providerStatus.enabled) : null,
      e2e: verified ? {
        state: verified.state || null,
        verified: verified.verified === true,
        results: Number.isFinite(verified.results) ? verified.results : null,
        lastRunAt: verification.lastRunAt || null
      } : null
    };
  });

  const counts = {};
  const e2e = { verifiedLive: 0, tracked: 0 };
  for (const item of data) {
    counts[item.activationState] = (counts[item.activationState] || 0) + 1;
    if (item.e2e) {
      e2e.tracked += 1;
      if (item.e2e.verified && item.e2e.state === 'VERIFIED_LIVE') e2e.verifiedLive += 1;
    }
  }

  const connectivity = await connectivityReport({ probeNetwork: Boolean(probe) });
  return {
    version: 'L5-M.11',
    generatedAt: new Date().toISOString(),
    totalServices: data.length,
    counts,
    e2e,
    providerCounts: connectivity.counts,
    connectivityProbed: connectivity.probeNetwork,
    providers: providerStatuses.map(p => ({
      provider: p.provider,
      enabled: p.enabled,
      configured: p.configured,
      blockers: p.blockers || []
    })),
    services: data
  };
}

async function providerDashboardRoute(req, res) {
  if (req.method !== 'GET') return false;
  const u = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (u.pathname !== '/api/providers/dashboard') return false;
  const probe = u.searchParams.get('probe') === '1';
  try {
    return json(res, 200, await buildDashboard({ probe }));
  } catch (error) {
    return json(res, 500, { error: 'Provider dashboard failed', message: error.message });
  }
}

module.exports = { providerDashboardRoute, buildDashboard };
