'use strict';

const { getProviderStatus } = require('./provider-status');
const { familyForService } = require('./provider-family-router');

const explicit = {
  'global-weather': ['open_meteo'],
  'global-currency-exchange': ['frankfurter'],
  'education-books-resources': ['openlibrary'],
  'education-research': ['crossref'],
  'education-knowledge-learning': ['unesco_uis'],
  'education-education-scholarships': ['scholarshipapi'],
  'work-finance': ['worldbank'],
  'safety-emergency-assistance': ['who_emergencies'],
  'safety-crisis-disaster-assistance': ['who_emergencies'],
  'health-health': ['who_health_topics'],
  'health-nurses-home-care': ['who_health_topics'],
  'health-mental-wellbeing': ['who_health_topics'],
  'health-vision': ['who_health_topics'],
  'health-medical-services': ['who_health_topics'],
  'health-doctors': ['geoapify'],
  'health-medicines-pharmacies': ['geoapify'],
  'health-dental': ['geoapify'],
  'travel-hotels': ['serpapi', 'geoapify'],
  'work-jobs': ['serpapi'],
  'travel-flights': ['serpapi'],
  'safety-government': ['official_source_registry'],
  'safety-visas-documents': ['official_source_registry'],
  'travel-visas-immigration': ['official_source_registry']
};

function candidateProviders(service) {
  if (explicit[service]) return explicit[service];
  const family = familyForService(service);
  return ({
    places: ['geoapify'],
    'places-or-web': ['geoapify', 'serpapi'],
    web: ['serpapi'],
    official: ['official_source_registry'],
    health: ['geoapify', 'who_health_topics'],
    emergency: ['who_emergencies'],
    books: ['openlibrary'],
    research: ['crossref'],
    'education-data': ['unesco_uis'],
    'travel-search': ['serpapi'],
    'finance-data': ['worldbank', 'serpapi'],
    internal: []
  }[family] || []);
}

function activationForService(service, capability = null) {
  const family = familyForService(service);
  const providers = candidateProviders(service);
  const statuses = providers.map(name => getProviderStatus(name));
  const configured = statuses.find(x => x.enabled && x.configured);
  const blocked = statuses.filter(x => !x.enabled || !x.configured);

  if (family === 'internal') {
    return {
      service,
      family,
      activationState: 'PLATFORM',
      executable: true,
      provider: 'one-world-platform',
      candidates: []
    };
  }

  if (configured) {
    return {
      service,
      family,
      activationState: 'EXECUTABLE',
      executable: true,
      provider: configured.provider,
      candidates: statuses.map(s => ({ provider: s.provider, enabled: s.enabled, configured: s.configured, blockers: s.blockers })),
      capability: capability || null
    };
  }

  if (providers.length) {
    return {
      service,
      family,
      activationState: 'UNCONFIGURED',
      executable: false,
      provider: providers[0],
      candidates: statuses.map(s => ({ provider: s.provider, enabled: s.enabled, configured: s.configured, blockers: s.blockers })),
      blockers: blocked.flatMap(s => s.blockers || []),
      capability: capability || null
    };
  }

  return {
    service,
    family: family || null,
    activationState: 'UNWIRED',
    executable: false,
    provider: null,
    candidates: [],
    capability: capability || null
  };
}

module.exports = { explicit, candidateProviders, activationForService };
