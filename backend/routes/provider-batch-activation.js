'use strict';

const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { priorityFor } = require('./provider-priority');
const { routeByFamily, familyForService } = require('../providers/provider-family-router');
const { normalizeProviderResponse } = require('../providers/provider-result-quality');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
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

async function runOne(service, context) {
  const family = familyForService(service.id);
  if (family === 'internal') {
    return {
      id: service.id,
      name: service.name,
      family,
      state: 'PLATFORM',
      capability: 'LIVE_PLATFORM',
      ok: true,
      results: 0
    };
  }
  if (!family) {
    return { id: service.id, name: service.name, family: null, state: 'UNWIRED', ok: false, error: 'No provider family mapped' };
  }
  const start = Date.now();
  try {
    const raw = await withTimeout(
      routeByFamily({ ...context, service: service.id }),
      context.timeoutMs || 5000
    );
    if (!raw) {
      return { id: service.id, name: service.name, family, state: 'UNCONFIGURED', ok: false, error: 'Provider family unavailable' };
    }
    const normalized = normalizeProviderResponse(raw, { limit: context.limit });
    if (normalized.enabled === false) {
      return {
        id: service.id,
        name: service.name,
        family,
        provider: normalized.provider || raw.provider,
        state: 'UNCONFIGURED',
        ok: false,
        error: normalized.error || 'Provider not configured',
        durationMs: Date.now() - start
      };
    }
    return {
      id: service.id,
      name: service.name,
      family,
      provider: normalized.provider || raw.provider,
      capability: normalized.capability || raw.capability,
      state: 'LIVE_CANDIDATE',
      ok: true,
      results: Array.isArray(normalized.results) ? normalized.results.length : 0,
      durationMs: Date.now() - start,
      hasMore: normalized.hasMore === true,
      nextOffset: normalized.nextOffset
    };
  } catch (error) {
    return {
      id: service.id,
      name: service.name,
      family,
      state: error.message === 'Provider timeout' ? 'PROVIDER_TIMEOUT' : 'PROVIDER_ERROR',
      ok: false,
      error: error.message,
      durationMs: Date.now() - start
    };
  }
}

async function batchActivationRoute(req, res) {
  if (req.method !== 'GET') return false;
  const u = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (u.pathname !== '/api/providers/activation/batch') return false;
  if (!authorized(req)) return json(res, 403, { error: 'Activation control access denied' });

  const tier = String(u.searchParams.get('tier') || 'P0').toUpperCase();
  const location = String(u.searchParams.get('location') || '');
  const country = String(u.searchParams.get('country') || '').toLowerCase();
  const lang = String(u.searchParams.get('lang') || 'en');
  const limitRaw = Number(u.searchParams.get('limit') || 3);
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(Math.floor(limitRaw), 10) : 3;
  if (!/^P[0-3]$/.test(tier)) return json(res, 400, { error: 'Invalid tier' });

  const candidates = ONE_WORLD_MASTER_MAP.services
    .map(priorityFor)
    .filter(item => item.tier === tier)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  const context = { location, country, lang, limit, query: '', offset: 0, timeoutMs: 5000 };
  const settled = await Promise.all(candidates.map(async item => {
    const service = ONE_WORLD_MASTER_MAP.services.find(s => s.id === item.id);
    return runOne(service, context);
  }));
  const results = settled;

  const counts = {};
  for (const r of results) counts[r.state] = (counts[r.state] || 0) + 1;
  return json(res, 200, {
    version: 'L5-M.7',
    tier,
    total: results.length,
    location: location || null,
    country: country || null,
    counts,
    results
  });
}

module.exports = { batchActivationRoute };
