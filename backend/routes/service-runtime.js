'use strict';

const fs = require('fs');
const path = require('path');

const SERVICES_PATH = path.join(__dirname, '..', '..', 'app', 'data', 'services.js');
const CAPABILITIES_PATH = path.join(__dirname, '..', '..', 'app', 'data', 'capabilities.json');
const ACTIONS_PATH = path.join(__dirname, 'service-actions.js');
const { familyForService } = require('../providers/provider-family-router');

let cache;

function loadMatrix() {
  if (cache) return cache;
  delete require.cache[require.resolve(SERVICES_PATH)];
  const master = require(SERVICES_PATH).ONE_WORLD_MASTER_MAP;
  const capabilities = JSON.parse(fs.readFileSync(CAPABILITIES_PATH, 'utf8'));
  const actionsText = fs.readFileSync(ACTIONS_PATH, 'utf8');
  const actionRouteIds = new Set(
    [...actionsText.matchAll(/['"]([a-z0-9]+(?:-[a-z0-9]+)+)['"]/g)]
      .map(m => m[1])
  );

  const services = master.services.map(service => {
    const capability = capabilities[service.id] || null;
    const core = Boolean(capability);
    const specializedRoute = actionRouteIds.has(service.id);
    let state = 'UNWIRED';
    if (capability && capability.mode === 'LIVE') state = 'LIVE';
    else if (capability && capability.mode === 'LIVE_DATA') state = 'LIVE_DATA';
    else if (capability && capability.mode === 'LIVE_PLATFORM') state = 'LIVE_PLATFORM';
    else if (capability && capability.mode === 'OFFICIAL_SOURCE') state = 'OFFICIAL_SOURCE';
    else if (capability && capability.mode === 'DISCOVERY') state = specializedRoute ? 'DISCOVERY_ROUTED' : 'DISCOVERY';

    return {
      id: service.id,
      name: service.name,
      domain: service.domain,
      category: service.category,
      imageQuery: service.imageQuery || service.name,
      catalogTier: core ? 'OPERATIONAL_CORE' : 'EXPANSION_CATALOG',
      executionState: state,
      capabilityMode: capability?.mode || null,
      provider: capability?.provider || null,
      capabilityAction: capability?.action || null,
      specializedRoute,
      providerFamily: familyForService(service.id),
      nextStep: core ? (specializedRoute ? 'VERIFY_PROVIDER_AND_RESULTS' : (familyForService(service.id) ? 'VERIFY_FAMILY_PROVIDER_AND_RESULTS' : 'SPECIALIZE_RUNTIME')) : (familyForService(service.id) ? 'VERIFY_FAMILY_PROVIDER' : 'BUILD_CAPABILITY_AND_PROVIDER')
    };
  });

  const counts = {};
  for (const item of services) counts[item.executionState] = (counts[item.executionState] || 0) + 1;

  cache = {
    version: 'L5-D.1',
    generatedAt: new Date().toISOString(),
    totals: {
      services: services.length,
      operationalCore: services.filter(s => s.catalogTier === 'OPERATIONAL_CORE').length,
      expansionCatalog: services.filter(s => s.catalogTier === 'EXPANSION_CATALOG').length,
      specializedRoutes: services.filter(s => s.specializedRoute).length
    },
    stateCounts: counts,
    services
  };
  return cache;
}

function runtimeRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/services/runtime') return false;

  const matrix = loadMatrix();
  const state = url.searchParams.get('state');
  const domain = url.searchParams.get('domain');
  const result = state || domain
    ? { ...matrix, services: matrix.services.filter(s => (!state || s.executionState === state) && (!domain || s.domain === domain)) }
    : matrix;
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(result));
  return true;
}

module.exports = { runtimeRoute, loadMatrix };
