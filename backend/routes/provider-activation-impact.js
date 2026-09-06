'use strict';

const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { candidateProviders, activationForService } = require('../providers/provider-activation');
const { buildReport, providerEnv } = require('./provider-credential-readiness');
const { getProviderStatus } = require('../providers/provider-status');

const PRIORITY_WEIGHT = Object.freeze({ P0: 100, P1: 60, P2: 30, P3: 10, DEFAULT: 5 });

function priorityForService(service) {
  const id = String(service?.id || '');
  const explicitP0 = new Set([
    'global-weather', 'global-currency-exchange', 'work-jobs', 'work-finance',
    'travel-hotels', 'travel-flights', 'education-education-scholarships',
    'health-doctors', 'health-medicines-pharmacies', 'health-dental',
    'safety-government', 'safety-visas-documents', 'safety-emergency-assistance'
  ]);
  if (explicitP0.has(id)) return 'P0';
  if (id.startsWith('exp-')) return 'P2';
  return 'P1';
}

function activationStateForProvider(provider, serviceId) {
  const status = getProviderStatus(provider);
  const activation = activationForService(serviceId);
  if (activation.activationState === 'PLATFORM') return 'PLATFORM';
  if (!status.enabled || !status.configured) return 'BLOCKED_CONFIGURATION';
  return 'READY_TO_EXECUTE';
}

function buildProviderImpactReport() {
  const services = Array.isArray(ONE_WORLD_MASTER_MAP?.services) ? ONE_WORLD_MASTER_MAP.services : [];
  const credentialReport = buildReport();
  const byProvider = new Map();
  for (const row of credentialReport) byProvider.set(row.provider, row);

  const providerRows = new Map();
  for (const service of services) {
    const priority = priorityForService(service);
    const weight = PRIORITY_WEIGHT[priority] || PRIORITY_WEIGHT.DEFAULT;
    const candidates = candidateProviders(service.id) || [];
    const activation = activationForService(service.id);
    for (let index = 0; index < candidates.length; index += 1) {
      const provider = candidates[index];
      if (!providerRows.has(provider)) {
        const cred = byProvider.get(provider);
        providerRows.set(provider, {
          provider,
          scope: cred?.scope || null,
          credentialEnv: providerEnv(provider),
          configured: cred?.configured ?? null,
          readiness: cred?.readiness || 'UNKNOWN',
          dependentServices: 0,
          weightedImpact: 0,
          priorityCounts: { P0: 0, P1: 0, P2: 0, P3: 0 },
          readyToExecuteServices: 0,
          blockedServices: 0,
          platformServices: 0,
          topServiceIds: []
        });
      }
      const row = providerRows.get(provider);
      row.dependentServices += 1;
      row.weightedImpact += weight / (index + 1);
      row.priorityCounts[priority] = (row.priorityCounts[priority] || 0) + 1;
      const state = activationStateForProvider(provider, service.id);
      if (state === 'READY_TO_EXECUTE') row.readyToExecuteServices += 1;
      else if (state === 'PLATFORM') row.platformServices += 1;
      else row.blockedServices += 1;
      if (row.topServiceIds.length < 8) row.topServiceIds.push(service.id);
    }
  }

  const ranked = [...providerRows.values()].map(row => ({
    ...row,
    weightedImpact: Number(row.weightedImpact.toFixed(2)),
    activationLeverage: row.dependentServices
      ? Number((row.weightedImpact / row.dependentServices).toFixed(2))
      : 0,
    recommendedAction: row.configured === true
      ? 'VERIFY_CONNECTIVITY_AND_E2E'
      : row.credentialEnv
        ? 'CONFIGURE_CREDENTIAL'
        : 'REVIEW_PROVIDER_POLICY'
  })).sort((a, b) =>
    b.weightedImpact - a.weightedImpact ||
    b.dependentServices - a.dependentServices ||
    a.provider.localeCompare(b.provider)
  );

  return {
    version: 'L5-M.15',
    metricDefinition: 'activation impact, not financial ROI; no cost/revenue assumptions are used',
    serviceCount: services.length,
    providerCount: ranked.length,
    providers: ranked
  };
}

function send(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

async function providerActivationImpactRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/providers/activation/impact') return false;
  const report = buildProviderImpactReport();
  send(res, 200, report);
  return true;
}

module.exports = { providerActivationImpactRoute, buildProviderImpactReport, priorityForService };
