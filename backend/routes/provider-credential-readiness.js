'use strict';

const fs = require('fs');
const path = require('path');
const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { candidateProviders } = require('../providers/provider-activation');

const policyPath = path.join(__dirname, '../../app/data/provider-runtime-policy.json');
const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8'));

const ENV_BY_PROVIDER = Object.freeze({
  geoapify: 'GEOAPIFY_API_KEY',
  serpapi: 'SERPAPI_KEY',
  scholarshipapi: 'SCHOLARSHIP_API_KEY',
  open_meteo: 'OPEN_METEO_API_KEY',
  crossref: 'CROSSREF_MAILTO',
  openlibrary: 'OPENLIBRARY_CONTACT'
});

function providerEnv(provider) {
  return ENV_BY_PROVIDER[provider] || null;
}

function configured(provider) {
  const env = providerEnv(provider);
  if (!env) return null;
  return Boolean(process.env[env]);
}

function dependencyMap() {
  const map = new Map();
  for (const service of ONE_WORLD_MASTER_MAP.services) {
    const providers = candidateProviders(service.id) || [];
    for (const provider of providers) {
      if (!map.has(provider)) map.set(provider, []);
      map.get(provider).push(service.id);
    }
  }
  return map;
}

function buildReport() {
  const deps = dependencyMap();
  return Object.keys(policy.providers).map(provider => {
    const cfg = policy.providers[provider] || {};
    const env = providerEnv(provider);
    const requiresKey = Boolean(cfg.requires_key || cfg.requires_key_in_production || env === 'CROSSREF_MAILTO' || env === 'OPENLIBRARY_CONTACT');
    const isConfigured = env ? Boolean(process.env[env]) : null;
    return {
      provider,
      scope: cfg.scope || null,
      credentialEnv: env,
      requiresCredential: requiresKey,
      configured: env ? isConfigured : null,
      readiness: provider === 'official_source_registry' || provider === 'worldbank' || provider === 'frankfurter' || provider === 'wikimedia' || provider === 'who_health_topics' || provider === 'unesco_uis'
        ? 'NO_KEY_REQUIRED'
        : (env && isConfigured ? 'CONFIGURED' : (env ? 'MISSING_CREDENTIAL' : 'NO_CREDENTIAL_MAPPING')),
      dependentServices: (deps.get(provider) || []).length,
      dependentServiceIds: deps.get(provider) || []
    };
  });
}

function send(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

async function providerCredentialReadinessRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/providers/credentials') return false;

  const report = buildReport();
  const counts = report.reduce((acc, row) => {
    acc[row.readiness] = (acc[row.readiness] || 0) + 1;
    return acc;
  }, {});
  const configured = report.filter(x => x.configured === true).map(x => x.provider);
  const missing = report.filter(x => x.readiness === 'MISSING_CREDENTIAL').map(x => x.provider);
  const dependentServices = report.reduce((n, x) => n + x.dependentServices, 0);

  send(res, 200, {
    version: 'L5-M.14',
    providers: report,
    counts,
    configuredProviders: configured,
    missingCredentialProviders: missing,
    dependencyEdges: dependentServices,
    serviceCount: ONE_WORLD_MASTER_MAP.services.length,
    secretValuesExposed: false
  });
  return true;
}

module.exports = { providerCredentialReadinessRoute, providerEnv, buildReport };
