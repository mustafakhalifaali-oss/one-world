'use strict';

const fs = require('fs');
const path = require('path');
const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { priorityFor } = require('./provider-priority');
const { activationForService } = require('../providers/provider-activation');
const { routeByFamily, familyForService } = require('../providers/provider-family-router');
const { normalizeProviderResponse } = require('../providers/provider-result-quality');

const DATA_DIR = path.join(__dirname, '../../database/data');
const VERIFY_FILE = path.join(DATA_DIR, 'provider-e2e-verification.json');
const DEFAULT_TIMEOUT_MS = 5000;

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function loadVerification() {
  try {
    return JSON.parse(fs.readFileSync(VERIFY_FILE, 'utf8'));
  } catch {
    return { version: 'L5-M.9', services: {} };
  }
}

function saveVerification(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${VERIFY_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, VERIFY_FILE);
}

function isLoopback(req) {
  const host = String(req.headers.host || '');
  return host.startsWith('127.0.0.1:') || host.startsWith('localhost:') || host.startsWith('[::1]:') || host === '127.0.0.1' || host === 'localhost';
}

function authorized(req) {
  if (process.env.ACTIVATION_CONTROL_KEY && req.headers['x-one-world-activation-key'] === process.env.ACTIVATION_CONTROL_KEY) return true;
  return process.env.NODE_ENV !== 'production' && isLoopback(req);
}

async function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Provider timeout')), ms))
  ]);
}

function topCandidates(limit) {
  return ONE_WORLD_MASTER_MAP.services
    .map(priorityFor)
    .filter(x => x.tier === 'P0' || x.tier === 'P1')
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, limit);
}

async function verifyOne(service, context) {
  const started = Date.now();
  const family = familyForService(service.id);
  const activation = activationForService(service.id);

  if (family === 'internal' || activation.activationState === 'PLATFORM') {
    return {
      id: service.id,
      name: service.name,
      tier: context.tier,
      family,
      provider: 'one-world-platform',
      state: 'PLATFORM',
      verified: true,
      durationMs: Date.now() - started
    };
  }

  if (!activation.executable) {
    return {
      id: service.id,
      name: service.name,
      tier: context.tier,
      family,
      provider: activation.provider || null,
      state: activation.activationState === 'UNCONFIGURED' ? 'UNCONFIGURED' : 'UNWIRED',
      verified: false,
      blockers: activation.blockers || [],
      durationMs: Date.now() - started
    };
  }

  try {
    const raw = await withTimeout(routeByFamily({
      service: service.id,
      location: context.location || '',
      country: context.country || '',
      lang: context.lang || 'en',
      query: context.query || '',
      limit: context.limit || 3,
      offset: 0,
      timeoutMs: context.timeoutMs || DEFAULT_TIMEOUT_MS
    }), context.timeoutMs || DEFAULT_TIMEOUT_MS);

    const normalized = normalizeProviderResponse(raw, { limit: context.limit || 3 });
    if (!normalized || normalized.enabled === false) {
      return {
        id: service.id,
        name: service.name,
        tier: context.tier,
        family,
        provider: normalized?.provider || raw?.provider || activation.provider || null,
        state: 'PROVIDER_UNAVAILABLE',
        verified: false,
        error: normalized?.error || 'Provider unavailable',
        durationMs: Date.now() - started
      };
    }

    return {
      id: service.id,
      name: service.name,
      tier: context.tier,
      family,
      provider: normalized.provider || raw?.provider || activation.provider || null,
      state: 'VERIFIED_LIVE',
      verified: true,
      results: Array.isArray(normalized.results) ? normalized.results.length : 0,
      hasMore: normalized.hasMore === true,
      nextOffset: normalized.nextOffset ?? null,
      durationMs: Date.now() - started
    };
  } catch (error) {
    return {
      id: service.id,
      name: service.name,
      tier: context.tier,
      family,
      provider: activation.provider || null,
      state: error.message === 'Provider timeout' ? 'PROVIDER_TIMEOUT' : 'PROVIDER_ERROR',
      verified: false,
      error: error.message,
      durationMs: Date.now() - started
    };
  }
}

async function providerPriorityActivationRoute(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return false;
  const u = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);

  if (u.pathname === '/api/providers/activation/high-value') {
    if (!authorized(req)) return json(res, 403, { error: 'Activation control access denied' });
    const requested = Number(u.searchParams.get('limit') || 20);
    const limit = Number.isFinite(requested) ? Math.min(Math.max(Math.floor(requested), 1), 40) : 20;
    const context = {
      tier: 'P0-P1',
      location: String(u.searchParams.get('location') || ''),
      country: String(u.searchParams.get('country') || '').toLowerCase(),
      lang: String(u.searchParams.get('lang') || 'en'),
      query: String(u.searchParams.get('q') || ''),
      limit: Math.min(Number(u.searchParams.get('resultLimit') || 3), 10),
      timeoutMs: Math.min(Number(u.searchParams.get('timeoutMs') || DEFAULT_TIMEOUT_MS), 10000)
    };

    const candidates = topCandidates(limit);
    const results = await Promise.all(candidates.map(item => {
      const service = ONE_WORLD_MASTER_MAP.services.find(s => s.id === item.id);
      return verifyOne(service, context);
    }));

    const store = loadVerification();
    store.lastRunAt = new Date().toISOString();
    for (const result of results) {
      store.services[result.id] = result;
    }
    saveVerification(store);

    const counts = {};
    for (const r of results) counts[r.state] = (counts[r.state] || 0) + 1;
    return json(res, 200, {
      version: 'L5-M.9',
      totalCandidates: candidates.length,
      counts,
      results
    });
  }

  if (u.pathname === '/api/providers/activation/verification') {
    const store = loadVerification();
    const verified = Object.values(store.services || {}).filter(x => x.verified).length;
    return json(res, 200, {
      version: 'L5-M.9',
      verifiedServices: verified,
      totalTracked: Object.keys(store.services || {}).length,
      lastRunAt: store.lastRunAt || null,
      services: store.services || {}
    });
  }

  return false;
}

module.exports = { providerPriorityActivationRoute };
