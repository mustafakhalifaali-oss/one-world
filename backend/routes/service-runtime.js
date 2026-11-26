'use strict';

const fs = require('fs');
const path = require('path');

const CAPABILITIES_PATH = path.join(__dirname, '..', '..', 'app', 'data', 'capabilities.json');
const ACTIONS_PATH = path.join(__dirname, 'service-actions.js');
const OPTIONS_REGISTRY_PATH = path.join(__dirname, '..', '..', 'app', 'data', 'service-options-2026.json');
const VISUAL_REGISTRY_PATH = path.join(__dirname, '..', '..', 'app', 'data', 'ONE_WORLD_SERVICE_VISUAL_REGISTRY_2026.json');
const GLOBAL_CATALOG_PATH = path.join(__dirname, '..', '..', 'app', 'data', 'service-catalog-2026.json');
const { familyForService } = require('../providers/provider-family-router');

let cache;
let optionRegistryCache;
let visualRegistryCache;
let globalCatalogCache;

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function loadMatrix() {
  if (cache) return cache;
  // The 2026 global catalog is the sole runtime index. The historical 285-service
  // matrix remains archived data and is no longer used to construct live responses.
  const masterServices = loadGlobalCatalog();
  const capabilities = readJson(CAPABILITIES_PATH);
  const actionsText = fs.readFileSync(ACTIONS_PATH, 'utf8');
  const actionRouteIds = new Set(
    [...actionsText.matchAll(/[\'\"]([a-z0-9]+(?:-[a-z0-9]+)+)[\'\"]/g)].map(m => m[1])
  );

  const services = masterServices.map(service => {
    const capability = capabilities[service.id] || null;
    const core = Boolean(capability);
    const specializedRoute = actionRouteIds.has(service.id);
    let state = 'UNWIRED';
    if (capability && capability.mode === 'LIVE') state = 'LIVE';
    else if (capability && capability.mode === 'LIVE_DATA') state = 'LIVE_DATA';
    else if (capability && capability.mode === 'LIVE_PLATFORM') state = 'LIVE_PLATFORM';
    else if (capability && capability.mode === 'OFFICIAL_SOURCE') state = 'OFFICIAL_SOURCE';
    else if (capability && capability.mode === 'DISCOVERY') state = specializedRoute ? 'DISCOVERY_ROUTED' : 'DISCOVERY';
    const family = familyForService(service.id);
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
      providerFamily: family,
      nextStep: core
        ? (specializedRoute ? 'VERIFY_PROVIDER_AND_RESULTS' : (family ? 'VERIFY_FAMILY_PROVIDER_AND_RESULTS' : 'SPECIALIZE_RUNTIME'))
        : (family ? 'VERIFY_FAMILY_PROVIDER' : 'BUILD_CAPABILITY_AND_PROVIDER')
    };
  });

  const counts = {};
  for (const item of services) counts[item.executionState] = (counts[item.executionState] || 0) + 1;
  cache = {
    version: 'OWM_RUNTIME_MATRIX_2026.1',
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

function loadOptionRegistry() {
  if (optionRegistryCache) return optionRegistryCache;
  const data = readJson(OPTIONS_REGISTRY_PATH);
  if (data.schema !== 'OWM_SERVICE_OPTIONS_2026' || !data.profiles || Object.keys(data.profiles).length !== 620) {
    throw new Error('SERVICE_OPTIONS_2026_INVALID');
  }
  const result = Object.fromEntries(Object.entries(data.profiles).map(([serviceId, groups]) => [serviceId, {
    serviceId,
    optionGroups: Array.isArray(groups) ? groups : [],
    optionGroupCount: Array.isArray(groups) ? groups.length : 0,
    optionChoiceCount: Array.isArray(groups) ? groups.reduce((count, group) => count + (Array.isArray(group.choices) ? group.choices.length : 0), 0) : 0,
    source: 'ONE_WORLD_SERVICE_OPTIONS_2026_L6',
    validationState: 'STRUCTURED_OPTIONS_2026'
  }]));
  optionRegistryCache = result;
  return optionRegistryCache;
}

function loadVisualRegistry() {
  if (visualRegistryCache) return visualRegistryCache;
  const data = readJson(VISUAL_REGISTRY_PATH);
  if (data.schema !== 'OWM_SERVICE_VISUALS_2026' || !Array.isArray(data.services) || data.services.length !== 620) {
    throw new Error('SERVICE_VISUAL_REGISTRY_2026_INVALID');
  }
  visualRegistryCache = Object.fromEntries(data.services.filter(x => x && x.id).map(x => [String(x.id), x]));
  return visualRegistryCache;
}

function loadGlobalCatalog() {
  if (globalCatalogCache) return globalCatalogCache;
  const data = readJson(GLOBAL_CATALOG_PATH);
  if (!Array.isArray(data.services) || data.services.length !== 620) throw new Error('GLOBAL_SERVICE_CATALOG_INVALID');
  globalCatalogCache = data.services;
  return globalCatalogCache;
}

function buildExperience(serviceId) {
  const id = String(serviceId || '').trim();
  const catalogEntry = loadGlobalCatalog().find(item => String(item.id) === id) || null;
  if (!catalogEntry) return null;
  const optionEntry = loadOptionRegistry()[id];
  const optionGroups = optionEntry?.optionGroups || [];
  const choiceCount = Number(optionEntry?.optionChoiceCount || 0);
  const matrix = loadMatrix();
  const runtime = matrix.services.find(s => s.id === id) || null;
  const visual = loadVisualRegistry()[id] || { id, visual: catalogEntry.visual || null, name: catalogEntry.name, domain: catalogEntry.domain };
  const domain = catalogEntry.domainName?.en || catalogEntry.domain;
  const executionState = runtime?.executionState || 'UNWIRED';
  const executable = Boolean(runtime && ['LIVE','LIVE_DATA','LIVE_PLATFORM','OFFICIAL_SOURCE'].includes(executionState));
  const contract = {
    serviceId: id,
    name: catalogEntry.name,
    domain,
    status: executionState,
    structuredInputs: ['country','city','date','budget','currency','notes'],
    optionGroups: optionGroups.map(group => ({ key: group.key, label: group.label, multiple: Boolean(group.multiple) })),
    conditionalInputs: [],
    qualificationRules: [],
    locationRequirements: ['country or service location where applicable'],
    providerCapabilities: runtime?.providerFamily ? [runtime.providerFamily] : [],
    executionMode: runtime?.capabilityMode || 'CATALOG_ONLY',
    resultSchema: ['items','provider','source','retrievedAt','freshness','capabilities','actions'],
    actions: executable ? ['view','request','book_when_provider_confirms'] : ['view','save','request_quote'],
    transactionPolicy: {
      transactionalActions: executable ? 'CONDITIONAL_ON_PROVIDER_AND_PAYMENT' : 'DISABLED_UNTIL_PROVIDER_CONNECTED',
      rule: executable ? 'Provider availability, final price and payment prerequisites must be confirmed for each transaction.' : 'Structured catalogue options are available; booking and payment are not represented as live without a connected provider.'
    },
    trust: { sourceRequired: true, freshnessRequired: true, officialSourceRequired: false },
    relationshipPolicy: 'Related services are journey edges, never option chips.',
    localization: ['language','country','currency'],
    visual: visual.visual ? [visual.visual] : []
  };
  return {
    schema: 'ONE_WORLD_SERVICE_EXPERIENCE_2026',
    canonicalServices: 620,
    structuredOptionServices: 620,
    service: {
      serviceId: id,
      name: catalogEntry.name,
      domain,
      category: catalogEntry.category,
      description: catalogEntry.description,
      imageQuery: catalogEntry.imageQuery,
      researchExpanded: String(id).startsWith('l6-'),
      validationState: 'STRUCTURED_OPTIONS_2026'
    },
    optionUniverse: {
      groups: optionGroups,
      groupCount: optionGroups.length,
      choiceCount,
      source: 'ONE_WORLD_SERVICE_OPTIONS_2026_L6'
    },
    contract,
    runtime: runtime || { id, executionState: 'UNWIRED' },
    provider: {
      family: runtime?.providerFamily || null,
      provider: runtime?.provider || null,
      capabilityMode: runtime?.capabilityMode || null,
      action: runtime?.capabilityAction || null,
      specializedRoute: Boolean(runtime?.specializedRoute)
    },
    visual,
    availability: { state: executionState, executable },
    relationships: { policy: contract.relationshipPolicy },
    transaction: contract.transactionPolicy,
    trust: contract.trust
  };
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, max-age=0, must-revalidate'
  });
  res.end(JSON.stringify(data));
}

function serviceOptionsRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const experienceMatch = url.pathname.match(/^\/api\/services\/runtime\/([^/]+)\/(options|experience)$/);
  if (experienceMatch) {
    const id = decodeURIComponent(experienceMatch[1]);
    const payload = buildExperience(id);
    if (!payload) return sendJson(res, 404, { error: 'SERVICE_NOT_FOUND', serviceId: id });
    return sendJson(res, 200, payload);
  }
  if (url.pathname === '/api/services/runtime/options') {
    const services = loadGlobalCatalog().map(item => buildExperience(item.id)).filter(Boolean);
    const optionData = readJson(OPTIONS_REGISTRY_PATH);
    return sendJson(res, 200, { schema: 'ONE_WORLD_SERVICE_EXPERIENCE_2026', canonicalServices: 620, structuredOptionServices: 620, optionGroups: optionData.metadata.totalGroups, optionChoices: optionData.metadata.totalChoices, countryCount: optionData.countries.length, ceiling: null, services });
  }
  return false;
}

function runtimeRoute(req, res) {
  const handled = serviceOptionsRoute(req, res);
  if (handled !== false) return handled;
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/services/runtime') return false;
  const matrix = loadMatrix();
  const state = url.searchParams.get('state');
  const domain = url.searchParams.get('domain');
  const result = state || domain
    ? { ...matrix, services: matrix.services.filter(s => (!state || s.executionState === state) && (!domain || s.domain === domain)) }
    : matrix;
  return sendJson(res, 200, result);
}

module.exports = { runtimeRoute, loadMatrix, serviceOptionsRoute, buildExperience };
