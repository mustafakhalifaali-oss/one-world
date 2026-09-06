const { searchWeb } = require('../providers/serpapi-search');
const { latestRates } = require('../providers/frankfurter');
const { searchWorks } = require('../providers/crossref');
const { searchJobs } = require('../providers/serpapi-jobs');
const { searchHotels } = require('../providers/serpapi-hotels');

const CROSSREF_SERVICES = new Set([
  'education-research',
  'education-books-resources'
]);

const GEOAPIFY_DISCOVERY = Object.freeze({
  'travel-destinations-places': 'tourism.attraction',
  'travel-parking': 'parking',
  'travel-local-transport': 'public_transport',
  'health-doctors': 'healthcare.doctor',
  'health-medicines-pharmacies': 'healthcare.pharmacy',
  'health-dental': 'healthcare.dentist',
  'health-medical-services': 'healthcare.hospital',
  'food-food-restaurants': 'catering.restaurant',
  'food-groceries': 'commercial.supermarket',
  'food-shopping': 'commercial.shopping_mall',
  'global-nearby': 'accommodation,catering,commercial,healthcare,leisure,tourism,public_transport,service',
  'global-maps-locations': 'accommodation,catering,commercial,healthcare,leisure,tourism,public_transport,service',
  'living-local-professionals': 'service'
});

const { searchPlaces } = require('../providers/geoapify');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function queryForService(service, query, location) {
  const base = String(query || '').trim();
  const suffix = String(location || '').trim();
  if (base) return suffix ? `${base} ${suffix}` : base;
  return suffix ? `${service} in ${suffix}` : service;
}

async function serviceActionsRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/service-action') return false;

  const service = String(url.searchParams.get('service') || '').trim();
  if (!service) return json(res, 400, { error: 'service is required' });

  const query = url.searchParams.get('q') || '';
  const location = url.searchParams.get('location') || '';
  const lang = url.searchParams.get('lang') || 'en';
  const limit = Number(url.searchParams.get('limit') || 10);
  const offset = Number(url.searchParams.get('offset') || 0);
  const cursor = url.searchParams.get('cursor') || '';

  try {
    if (service === 'work-jobs') {
      const data = await searchJobs({
        query: query || 'jobs',
        location,
        languageCode: lang,
        limit,
        cursor
      });
      return json(res, 200, { service, capability: 'LIVE_SEARCH', ...data });
    }

    if (service === 'travel-hotels') {
      const data = await searchHotels({
        query: query || (location ? `hotels in ${location}` : 'hotels'),
        countryCode: (url.searchParams.get('country') || '').toLowerCase(),
        languageCode: lang,
        checkIn: url.searchParams.get('checkIn') || '',
        checkOut: url.searchParams.get('checkOut') || '',
        adults: url.searchParams.get('adults') || 1,
        currency: url.searchParams.get('currency') || 'USD',
        cursor
      });
      return json(res, 200, { service, capability: 'LIVE_SEARCH', ...data });
    }

    if (Object.prototype.hasOwnProperty.call(GEOAPIFY_DISCOVERY, service)) {
      const data = await searchPlaces({
        categories: GEOAPIFY_DISCOVERY[service],
        location,
        placeId: url.searchParams.get('placeId') || '',
        countryCode: (url.searchParams.get('country') || '').toLowerCase(),
        lat: url.searchParams.get('lat'),
        lon: url.searchParams.get('lon'),
        languageCode: lang,
        limit,
        offset,
        radiusMeters: Number(url.searchParams.get('radius') || 5000)
      });
      return json(res, 200, {
        service,
        capability: 'LIVE_DISCOVERY',
        provider: 'geoapify',
        ...data
      });
    }

    if (service === 'global-currency-exchange') {
      const data = await latestRates({
        base: url.searchParams.get('base') || 'USD',
        quotes: url.searchParams.get('quotes') || 'EUR,GBP,EGP,SAR,AED'
      });
      return json(res, 200, { service, capability: 'LIVE_DATA', ...data });
    }

    if (CROSSREF_SERVICES.has(service)) {
      const data = await searchWorks({
        query: query || service.replaceAll('-', ' '),
        limit,
        offset
      });
      return json(res, 200, { service, capability: 'LIVE_CONTENT', ...data });
    }

    const data = await searchWeb({
      query: queryForService(service.replaceAll('-', ' '), query, location),
      location,
      languageCode: lang,
      limit,
      offset
    });

    return json(res, 200, {
      service,
      capability: 'LIVE_SEARCH',
      query: queryForService(service.replaceAll('-', ' '), query, location),
      ...data
    });
  } catch (error) {
    return json(res, 502, {
      service,
      error: 'Service action provider request failed',
      message: error.message
    });
  }
}

module.exports = { serviceActionsRoute };
