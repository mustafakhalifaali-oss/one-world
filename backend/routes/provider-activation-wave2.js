'use strict';

const fs = require('fs');
const path = require('path');
const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { priorityFor } = require('./provider-priority');
const { activationForService } = require('../providers/provider-activation');
const { familyForService, routeByFamily } = require('../providers/provider-family-router');
const { normalizeProviderResponse } = require('../providers/provider-result-quality');
const { allProviderStatus } = require('../providers/provider-status');

const DATA_DIR = path.join(__dirname, '../../database/data');
const VERIFY_FILE = path.join(DATA_DIR, 'provider-e2e-verification.json');
const DEFAULT_TIMEOUT_MS = 6500;
const MAX_WAVE = 24;
const STATES = new Set(['VERIFIED_LIVE','UNCONFIGURED','PROVIDER_UNAVAILABLE','PROVIDER_TIMEOUT','PROVIDER_ERROR','PLATFORM','UNWIRED']);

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
  catch { return { version: 'L5-M.13', services: {} }; }
}

function saveVerification(store) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(VERIFY_FILE, JSON.stringify(store, null, 2));
}

function providerHealthMap() {
  return new Map(allProviderStatus().map(x => [x.provider, x]));
}

function rankCandidates() {
  return ONE_WORLD_MASTER_MAP.services
    .map(s => ({ service: s, priority: priorityFor(s), activation: activationForService(s.id), family: familyForService(s.id) }))
    .filter(x => ['P0','P1','P2'].includes(x.priority.tier))
    .sort((a,b) => {
      const stateRank = (x) => {
        const s = String(x.activation?.activationState || '').toUpperCase();
        return s === 'UNCONFIGURED' ? 0 : s === 'PROVIDER_TIMEOUT' ? 1 : s === 'PROVIDER_UNAVAILABLE' ? 2 : s === 'EXECUTABLE' ? 3 : 4;
      };
      return stateRank(a) - stateRank(b) || b.priority.score - a.priority.score || a.service.name.localeCompare(b.service.name);
    });
}

function requiredCredential(provider) {
  const map = {
    geoapify: 'GEOAPIFY_API_KEY',
    serpapi: 'SERPAPI_KEY',
    scholarshipapi: 'SCHOLARSHIP_API_KEY'
  };
  return map[provider] || null;
}

function classifyBlocker(item, health) {
  const p = item.activation?.provider || null;
  const st = p ? health.get(p) : null;
  if (item.family === 'internal') return { category: 'PLATFORM', nextAction: 'No external credential required' };
  if (!item.family) return { category: 'UNWIRED', nextAction: 'Map a provider family' };
  if (p && st && !st.configured) return { category: 'CREDENTIAL', nextAction: `Configure ${requiredCredential(p) || `${p} credential`}` };
  if (p && st && st.configured && st.enabled === false) return { category: 'DISABLED', nextAction: 'Enable provider configuration' };
  if (item.activation?.activationState === 'UNCONFIGURED') return { category: 'CREDENTIAL', nextAction: `Configure ${requiredCredential(p) || `${p} credential`}` };
  if (item.activation?.activationState === 'PROVIDER_TIMEOUT') return { category: 'NETWORK', nextAction: 'Verify outbound HTTPS, DNS and provider latency' };
  if (item.activation?.activationState === 'PROVIDER_UNAVAILABLE') return { category: 'PROVIDER', nextAction: 'Verify provider availability and fallback' };
  return { category: 'VERIFY', nextAction: 'Run E2E execution' };
}

function withTimeout(promise, timeoutMs) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Provider timeout')), timeoutMs))
  ]);
}

async function runOne(item, context) {
  const { service, priority, activation, family } = item;
  if (family === 'internal') return { id: service.id, name: service.name, tier: priority.tier, score: priority.score, family, provider: 'one-world-platform', state: 'PLATFORM', verified: true, results: 0 };
  if (!family) return { id: service.id, name: service.name, tier: priority.tier, score: priority.score, family: null, provider: null, state: 'UNWIRED', verified: false, error: 'No provider family mapped' };
  const started = Date.now();
  try {
    const raw = await withTimeout(routeByFamily({
      service: service.id,
      location: context.location,
      country: context.country,
      lang: context.lang,
      query: context.query,
      limit: context.resultLimit,
      offset: 0
    }), context.timeoutMs);
    const normalized = normalizeProviderResponse(raw, { limit: context.resultLimit });
    if (!normalized || normalized.enabled === false) {
      return { id: service.id, name: service.name, tier: priority.tier, score: priority.score, family, provider: normalized?.provider || raw?.provider || activation.provider || null, state: 'PROVIDER_UNAVAILABLE', verified: false, error: normalized?.error || 'Provider unavailable', durationMs: Date.now() - started };
    }
    return { id: service.id, name: service.name, tier: priority.tier, score: priority.score, family, provider: normalized.provider || raw?.provider || activation.provider || null, state: 'VERIFIED_LIVE', verified: true, results: Array.isArray(normalized.results) ? normalized.results.length : 0, hasMore: normalized.hasMore === true, nextOffset: normalized.nextOffset ?? null, durationMs: Date.now() - started };
  } catch (error) {
    return { id: service.id, name: service.name, tier: priority.tier, score: priority.score, family, provider: activation.provider || null, state: error.message === 'Provider timeout' ? 'PROVIDER_TIMEOUT' : 'PROVIDER_ERROR', verified: false, error: error.message, durationMs: Date.now() - started };
  }
}

async function providerActivationWave2Route(req, res) {
  if (req.method !== 'GET') return false;
  const u = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (!['/api/providers/activation/wave2','/api/providers/activation/wave2/blockers'].includes(u.pathname)) return false;
  if (!authorized(req)) return json(res, 403, { error: 'Activation control access denied' });

  const health = providerHealthMap();
  const ranked = rankCandidates();
  const requested = Number(u.searchParams.get('limit') || 24);
  const limit = Number.isFinite(requested) ? Math.min(Math.max(Math.floor(requested), 1), MAX_WAVE) : MAX_WAVE;

  if (u.pathname.endsWith('/blockers')) {
    const blockers = ranked.slice(0, 120).map(item => {
      const b = classifyBlocker(item, health);
      return { id: item.service.id, name: item.service.name, tier: item.priority.tier, score: item.priority.score, provider: item.activation.provider || null, family: item.family || null, activationState: item.activation.activationState || null, category: b.category, nextAction: b.nextAction };
    }).filter(x => !['PLATFORM','VERIFY'].includes(x.category));
    const grouped = blockers.reduce((acc, x) => { (acc[x.category] ||= []).push(x); return acc; }, {});
    return json(res, 200, { version: 'L5-M.13', count: blockers.length, grouped });
  }

  const context = {
    location: String(u.searchParams.get('location') || ''),
    country: String(u.searchParams.get('country') || '').toLowerCase(),
    lang: String(u.searchParams.get('lang') || 'en'),
    query: String(u.searchParams.get('q') || ''),
    resultLimit: Math.min(Math.max(Number(u.searchParams.get('resultLimit') || 3), 1), 10),
    timeoutMs: Math.min(Math.max(Number(u.searchParams.get('timeoutMs') || DEFAULT_TIMEOUT_MS), 2500), 10000)
  };
  const candidates = ranked.slice(0, limit);
  const results = await Promise.all(candidates.map(item => runOne(item, context)));
  const counts = {};
  for (const r of results) if (STATES.has(r.state)) counts[r.state] = (counts[r.state] || 0) + 1;
  const store = loadVerification();
  store.version = 'L5-M.13';
  store.lastWave2At = new Date().toISOString();
  store.wave2 = { total: results.length, counts };
  for (const r of results) store.services[r.id] = { ...store.services[r.id], ...r, verifiedAt: r.verified ? new Date().toISOString() : (store.services[r.id]?.verifiedAt || null) };
  saveVerification(store);
  return json(res, 200, { version: 'L5-M.13', wave: 'P0-P2', totalCandidates: results.length, counts, results });
}

module.exports = { providerActivationWave2Route };
