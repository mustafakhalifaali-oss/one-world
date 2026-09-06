'use strict';

const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { activationForService } = require('../providers/provider-activation');

const PRIORITY = {
  P0: 100,
  P1: 80,
  P2: 60,
  P3: 40
};

const SERVICE_PRIORITY = new Map([
  ['global-weather', ['P0', 'Daily utility / high frequency']],
  ['global-currency-exchange', ['P0', 'Core finance utility']],
  ['work-jobs', ['P0', 'Employment / economic utility']],
  ['travel-hotels', ['P0', 'High-intent commerce']],
  ['travel-flights', ['P0', 'High-intent commerce']],
  ['education-education-scholarships', ['P0', 'Education access']],
  ['education-books-resources', ['P1', 'Knowledge access']],
  ['education-research', ['P1', 'Research access']],
  ['health-doctors', ['P0', 'High-value healthcare discovery']],
  ['health-medicines-pharmacies', ['P0', 'High-value healthcare discovery']],
  ['health-dental', ['P1', 'Healthcare discovery']],
  ['health-medical-services', ['P1', 'Healthcare discovery']],
  ['safety-government', ['P0', 'Official government navigation']],
  ['safety-visas-documents', ['P0', 'Official government navigation']],
  ['travel-visas-immigration', ['P0', 'Official government navigation']],
  ['safety-emergency-assistance', ['P0', 'Safety-critical information']],
  ['safety-crisis-disaster-assistance', ['P0', 'Safety-critical information']],
  ['work-finance', ['P1', 'Economic data']],
  ['education-knowledge-learning', ['P1', 'Education data']]
]);

function priorityFor(service) {
  const [tier, rationale] = SERVICE_PRIORITY.get(service.id) || ['P3', 'Broader platform coverage'];
  const [activation] = [activationForService(service.id)];
  const score = PRIORITY[tier] + (activation.executable ? 10 : 0);
  return {
    id: service.id,
    name: service.name,
    domain: service.domain,
    tier,
    score,
    rationale,
    activationState: activation.activationState,
    executable: activation.executable,
    provider: activation.provider,
    candidates: activation.candidates,
    blockers: activation.blockers || []
  };
}

function priorityRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/providers/activation/plan') return false;

  let data = ONE_WORLD_MASTER_MAP.services.map(priorityFor);
  const tier = (url.searchParams.get('tier') || '').toUpperCase();
  const state = url.searchParams.get('state') || '';
  const domain = url.searchParams.get('domain') || '';
  if (tier) data = data.filter(x => x.tier === tier);
  if (state) data = data.filter(x => x.activationState === state);
  if (domain) data = data.filter(x => x.domain === domain);
  data.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));

  const counts = {};
  for (const item of data) counts[item.activationState] = (counts[item.activationState] || 0) + 1;

  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify({
    version: 'L5-M.6',
    total: data.length,
    counts,
    priorities: data
  }));
  return true;
}

module.exports = { priorityRoute, priorityFor };
