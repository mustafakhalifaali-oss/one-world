const SOURCES = Object.freeze({
  global: [
    { name: 'IATA Travel Centre', url: 'https://www.iata.org/en/services/compliance/timatic/travel-documentation/', type: 'travel-requirements' },
    { name: 'EU Immigration Portal', url: 'https://immigration-portal.ec.europa.eu/', type: 'immigration' }
  ],
  countries: {
    us: [{ name: 'USA Government', url: 'https://www.usa.gov/', type: 'government' }, { name: 'U.S. Department of State — Travel', url: 'https://travel.state.gov/content/travel/en/international-travel.html', type: 'visa-travel' }],
    gb: [{ name: 'GOV.UK', url: 'https://www.gov.uk/', type: 'government' }, { name: 'GOV.UK Visas and immigration', url: 'https://www.gov.uk/browse/visas-immigration', type: 'visa-travel' }],
    ca: [{ name: 'Government of Canada', url: 'https://www.canada.ca/', type: 'government' }, { name: 'IRCC', url: 'https://www.canada.ca/en/immigration-refugees-citizenship.html', type: 'visa-travel' }],
    au: [{ name: 'Australian Government', url: 'https://www.australia.gov.au/', type: 'government' }, { name: 'Department of Home Affairs', url: 'https://immi.homeaffairs.gov.au/', type: 'visa-travel' }],
    de: [{ name: 'Germany Federal Government', url: 'https://www.bundesregierung.de/', type: 'government' }, { name: 'Make it in Germany', url: 'https://www.make-it-in-germany.com/', type: 'immigration' }],
    fr: [{ name: 'Service-Public.fr', url: 'https://www.service-public.fr/', type: 'government' }, { name: 'France Visas', url: 'https://france-visas.gouv.fr/', type: 'visa-travel' }],
    es: [{ name: 'Administracion.gob.es', url: 'https://administracion.gob.es/', type: 'government' }, { name: 'Spain Visa', url: 'https://www.exteriores.gob.es/', type: 'visa-travel' }],
    eg: [{ name: 'Egypt Government Services', url: 'https://www.egypt.gov.eg/', type: 'government' }, { name: 'Egypt Ministry of Foreign Affairs', url: 'https://www.mfa.gov.eg/', type: 'visa-travel' }]
  }
});

function getOfficialSources(countryCode, type) {
  const cc = String(countryCode || '').trim().toLowerCase();
  const countrySources = SOURCES.countries[cc] || [];
  const global = SOURCES.global;
  const filtered = type ? [...countrySources.filter(x => x.type === type), ...global.filter(x => x.type === type || type === 'government')] : [...countrySources, ...global];
  return { enabled: true, provider: 'official_source_registry', countryCode: cc || null, type: type || null, coverage: countrySources.length ? 'country_verified' : 'global_partial', count: filtered.length, results: filtered };
}

module.exports = { getOfficialSources, SOURCES };
