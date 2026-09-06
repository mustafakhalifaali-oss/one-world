'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { priorityFor } = require('./provider-priority');
const { activationForService } = require('../providers/provider-activation');
const { familyForService, routeByFamily } = require('../providers/provider-family-router');
const { normalizeProviderResponse } = require('../providers/provider-result-quality');
const { allProviderStatus } = require('../providers/provider-status');

const DATA_DIR = path.join(__dirname, '../../database/data');
const VERIFY_FILE = path.join(DATA_DIR, 'provider-e2e-verification.json');
const DEFAULT_TIMEOUT_MS = 6000;
const MAX_WAVE = 24;

const KEY_ENV = {
  geoapify: 'GEOAPIFY_API_KEY',
  serpapi: 'SERPAPI_KEY',
  scholarshipapi: 'SCHOLARSHIP_API_KEY'
};

const PROBES = {
  open_meteo: () => ({ url: 'https://api.open-meteo.com/v1/forecast?latitude=0&longitude=0&current=temperature_2m' }),
  frankfurter: () => ({ url: 'https://api.frankfurter.dev/v2/rates?base=EUR&symbols=USD' }),
  openlibrary: () => ({ url: 'https://openlibrary.org/search.json?q=one%20world&limit=1' }),
  crossref: () => ({ url: 'https://api.crossref.org/works?query.bibliographic=one%20world&rows=1' }),
  worldbank: () => ({ url: 'https://api.worldbank.org/v2/country/EGY/indicator/NY.GDP.MKTP.CD?format=json&per_page=1' }),
  who_health_topics: () => ({ url: 'https://www.who.int/api/news/healthtopics' }),
  who_emergencies: () => ({ url: 'https://www.who.int/api/emergencies/healthtopics' }),
  unesco_uis: () => ({ url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/uis001/records?limit=1' }),
  wikimedia: () => ({ url: 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=info&titles=One_World' }),
  serpapi: () => ({ url: withKey('https://serpapi.com/search.json?engine=google&q=one%20world', 'serpapi') }),
  geoapify: () => ({ url: withKey('https://api.geoapify.com/v2/places?categories=commercial&limit=1&filter=countrycode:eg', 'geoapify') }),
  scholarshipapi: () => ({ url: withKey('https://api.scholarshipapi.com/v1/search?limit=1', 'scholarshipapi') })
};

function withKey(url, provider) {
  const env = KEY_ENV[provider];
  const key = env ? process.env[env] : '';
  if (!key) return url;
  const target = new URL(url);
  if (provider === 'geoapify') target.searchParams.set('apiKey', key);
  else if (provider === 'scholarshipapi') target.searchParams.set('api_key', key);
  else if (provider === 'serpapi') target.searchParams.set('api_key', key);
  return target.toString();
}

function authorized(req) {
  const host = String(req.headers.host || '');
  const loopback = host.startsWith('127.0.0.1:') || host.startsWith('localhost:') || host.startsWith('[::1]:') || host === '127.0.0.1' || host === 'localhost';
  return Boolean(process.env.ACTIVATION_CONTROL_KEY && req.headers['x-one-world-activation-key'] === process.env.ACTIVATION_CONTROL_KEY) || (process.env.NODE_ENV !== 'production' && loopback);
}

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function loadVerification() {
  try { return JSON.parse(fs.readFileSync(VERIFY_FILE, 'utf8')); }
  catch { return { version: 'L5-M.12', services: {} }; }
}

function saveVerification(store) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(VERIFY_FILE, JSON.stringify(store, null, 2));
}

function probe(url, timeoutMs) {
  return new Promise(resolve => {
    const target = new URL(url);
    const started = Date.now();
    const req = https.get(target, { headers: { Accept: 'application/json' }, timeout: Math.max(1000, Math.min(10000, timeoutMs)) }, res => {
      res.resume();
      res.once('end', () => resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, statusCode: res.statusCode, durationMs: Date.now() - started }));
    });
    req.once('timeout', () => req.destroy(new Error('timeout')));
    req.once('error', error => resolve({ ok: false, error: error.code || error.message, durationMs: Date.now() - started }));
  });
}

async function providerConnectivity(providers, timeoutMs) {
  const statuses = new Map(allProviderStatus().map(x => [x.provider, x]));
  const out = {};
  await Promise.all(providers.map(async provider => {
    const status = statuses.get(provider) || { provider, enabled: false, configured: false, blockers: ['Unknown provider'] };
    if (provider === 'official_source_registry') {
      out[provider] = { connectivity: 'registry' };
      return;
    }
    if (!status.enabled || !status.configured) {
      out[provider] = { connectivity: 'blocked-by-configuration', blockers: status.blockers || [] };
      return;
    }
    const spec = PROBES[provider];
    if (!spec) {
      out[provider] = { connectivity: 'not-probed' };
      return;
    }
    const result = await probe(spec().url, timeoutMs);
    out[provider] = {
      connectivity: result.ok ? 'reachable' : 'unreachable',
      statusCode: result.statusCode ?? null,
      error: result.error || null,
      durationMs: result.durationMs
    };
  }));
  return out;
}

function withTimeout(promise, timeoutMs) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Provider timeout')), timeoutMs))
  ]);
}

async function runOne(service, context, connectivity) {
  const activation = activationForService(service.id);
  const family = familyForService(service.id);
  const tier = priorityFor(service).tier;
  const primaryProvider = activation.provider || null;
  if (family === 'internal') return { id: service.id, name: service.name, tier, family, provider: 'one-world-platform', state: 'PLATFORM', verified: true, results: 0 };
  if (!family) return { id: service.id, name: service.name, tier, family: null, provider: null, state: 'UNWIRED', verified: false, error: 'No provider family mapped' };

  if (primaryProvider && connectivity && connectivity[primaryProvider]?.connectivity === 'blocked-by-configuration') {
    return { id: service.id, name: service.name, tier, family, provider: primaryProvider, state: 'UNCONFIGURED', verified: false, blockers: connectivity[primaryProvider].blockers || [] };
  }
  if (primaryProvider && connectivity && connectivity[primaryProvider]?.connectivity === 'unreachable') {
    return { id: service.id, name: service.name, tier, family, provider: primaryProvider, state: 'PROVIDER_UNAVAILABLE', verified: false, error: connectivity[primaryProvider].error || 'Provider unreachable' };
  }

  const started = Date.now();
  try {
    const raw = await withTimeout(routeByFamily({ service: service.id, location: context.location, country: context.country, lang: context.lang, query: context.query, limit: context.limit, offset: 0 }), context.timeoutMs);
    const normalized = normalizeProviderResponse(raw, { limit: context.limit });
    if (!normalized || normalized.enabled === false) {
      return { id: service.id, name: service.name, tier, family, provider: normalized?.provider || raw?.provider || primaryProvider, state: 'PROVIDER_UNAVAILABLE', verified: false, error: normalized?.error || 'Provider unavailable', durationMs: Date.now() - started };
    }
    return { id: service.id, name: service.name, tier, family, provider: normalized.provider || raw?.provider || primaryProvider, state: 'VERIFIED_LIVE', verified: true, results: Array.isArray(normalized.results) ? normalized.results.length : 0, hasMore: normalized.hasMore === true, nextOffset: normalized.nextOffset ?? null, durationMs: Date.now() - started };
  } catch (error) {
    return { id: service.id, name: service.name, tier, family, provider: primaryProvider, state: error.message === 'Provider timeout' ? 'PROVIDER_TIMEOUT' : 'PROVIDER_ERROR', verified: false, error: error.message, durationMs: Date.now() - started };
  }
}

async function activationWave1Route(req, res) {
  if (req.method !== 'GET') return false;
  const u = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (u.pathname === '/api/providers/activation/wave1') {
    if (!authorized(req)) return json(res, 403, { error: 'Activation control access denied' });
    const requested = Number(u.searchParams.get('limit') || 20);
    const limit = Number.isFinite(requested) ? Math.min(Math.max(Math.floor(requested), 1), MAX_WAVE) : 20;
    const context = {
      location: String(u.searchParams.get('location') || ''),
      country: String(u.searchParams.get('country') || '').toLowerCase(),
      lang: String(u.searchParams.get('lang') || 'en'),
      query: String(u.searchParams.get('q') || ''),
      limit: Math.min(Math.max(Number(u.searchParams.get('resultLimit') || 3), 1), 10),
      timeoutMs: Math.min(Math.max(Number(u.searchParams.get('timeoutMs') || DEFAULT_TIMEOUT_MS), 2000), 10000)
    };
    const candidates = ONE_WORLD_MASTER_MAP.services
      .map(priorityFor)
      .filter(x => x.tier === 'P0' || x.tier === 'P1')
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .slice(0, limit);
    const providers = [...new Set(candidates.map(x => activationForService(x.id).provider).filter(Boolean))];
    const connectivity = u.searchParams.get('probe') === '1' ? await providerConnectivity(providers, context.timeoutMs) : {};
    const results = await Promise.all(candidates.map(x => {
      const service = ONE_WORLD_MASTER_MAP.services.find(s => s.id === x.id);
      return runOne(service, context, connectivity);
    }));
    const counts = {};
    for (const r of results) counts[r.state] = (counts[r.state] || 0) + 1;
    const store = loadVerification();
    store.version = 'L5-M.12';
    store.lastRunAt = new Date().toISOString();
    for (const r of results) store.services[r.id] = r;
    saveVerification(store);
    return json(res, 200, { version: 'L5-M.12', wave: 'P0-P1', totalCandidates: results.length, counts, connectivityProbed: u.searchParams.get('probe') === '1', results });
  }

  if (u.pathname === '/api/providers/activation/wave1/blockers') {
    if (!authorized(req)) return json(res, 403, { error: 'Activation control access denied' });
    const items = ONE_WORLD_MASTER_MAP.services.map(priorityFor)
      .filter(x => x.tier === 'P0' || x.tier === 'P1')
      .map(x => ({ id: x.id, name: x.name, tier: x.tier, provider: x.provider, blockers: x.blockers || [], activationState: x.activationState }))
      .filter(x => x.blockers.length > 0 || ['UNCONFIGURED', 'UNWIRED'].includes(x.activationState))
      .sort((a,b) => (a.tier.localeCompare(b.tier)) || a.name.localeCompare(b.name));
    return json(res, 200, { version: 'L5-M.12', count: items.length, blockers: items });
  }
  return false;
}

module.exports = { activationWave1Route, PROBES, providerConnectivity };
