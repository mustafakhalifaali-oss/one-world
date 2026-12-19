const { searchWeb } = require('../providers/serpapi-search');
const { latestRates } = require('../providers/frankfurter');
const { searchWorks } = require('../providers/crossref');
const { searchJobs } = require('../providers/serpapi-jobs');
const { searchHotels } = require('../providers/serpapi-hotels');
const { forecast } = require('../providers/open-meteo');
const { searchScholarships } = require('../providers/scholarshipapi');
const { indicator } = require('../providers/worldbank');
const { searchHealthTopics } = require('../providers/who-health-topics');
const { searchEmergencyTopics } = require('../providers/who-emergencies');
const { searchBooks } = require('../providers/openlibrary');
const { searchEducationData } = require('../providers/unesco-uis');
const { getOfficialSources } = require('../providers/official-sources');
const { searchPlaces } = require('../providers/geoapify');
const { routeByFamily } = require('../providers/provider-family-router');


const WHO_HEALTH_SERVICES = new Set([
  'health-health',
  'health-nurses-home-care',
  'health-mental-wellbeing',
  'health-vision',
  'health-medical-services'
]);

const CROSSREF_SERVICES = new Set([
  'education-research'
]);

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
    const departureId = url.searchParams.get('departure_id') || '';
    const arrivalId = url.searchParams.get('arrival_id') || '';
    const outboundDate = url.searchParams.get('outbound_date') || '';
    const returnDate = url.searchParams.get('return_date') || '';
    const flightType = url.searchParams.get('type') || '2';
    const travelClass = url.searchParams.get('travel_class') || '1';
    const currency = url.searchParams.get('currency') || 'USD';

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

    if (service === 'global-currency-exchange') {
      const data = await latestRates({
        base: url.searchParams.get('base') || 'USD',
        quotes: url.searchParams.get('quotes') || 'EUR,GBP,JPY,CNY,CAD,AUD,CHF'
      });
      return json(res, 200, { service, capability: 'LIVE_DATA', ...data });
    }

    if (service === 'global-weather') {
      const data = await forecast({
        location: location || query,
        languageCode: lang,
        countryCode: (url.searchParams.get('country') || '').toLowerCase(),
        latitude: url.searchParams.get('lat'),
        longitude: url.searchParams.get('lon'),
        days: url.searchParams.get('days') || 7
      });
      return json(res, 200, { service, capability: 'LIVE_DATA', ...data });
    }

    if (service === 'education-books-resources') {
      const data = await searchBooks({
        query: query || 'books',
        languageCode: lang,
        limit,
        offset
      });
      return json(res, 200, { service, capability: 'LIVE_CONTENT', ...data });
    }

    if (service === 'education-education-scholarships') {
      const data = await searchScholarships({
        query: query || '',
        university: url.searchParams.get('university') || '',
        status: url.searchParams.get('status') || 'open',
        limit
      });
      return json(res, 200, { service, capability: 'LIVE_SEARCH', ...data });
    }

    if (service === 'safety-emergency-assistance' || service === 'safety-crisis-disaster-assistance') {
      const data = await searchEmergencyTopics({ query, limit, offset });
      return json(res, 200, { service, capability: 'LIVE_CONTENT', ...data });
    }

    if (WHO_HEALTH_SERVICES.has(service)) {
      const data = await searchHealthTopics({ query, limit, offset });
      return json(res, 200, { service, capability: 'LIVE_CONTENT', ...data });
    }

    if (service === 'education-knowledge-learning') {
      const data = await searchEducationData({
        query,
        country: url.searchParams.get('country') || '',
        limit,
        offset
      });
      return json(res, 200, { service, capability: 'LIVE_DATA', ...data });
    }

    if (service === 'safety-government') {
      const data = getOfficialSources(url.searchParams.get('country') || '', 'government');
      return json(res, 200, { service, capability: 'OFFICIAL_SOURCE', ...data });
    }

    if (service === 'safety-visas-documents' || service === 'travel-visas-immigration') {
      const data = getOfficialSources(url.searchParams.get('country') || '', 'visa-travel');
      return json(res, 200, { service, capability: 'OFFICIAL_SOURCE', ...data });
    }

    if (service === 'work-finance') {
      const country = String(url.searchParams.get('country') || 'all').trim();
      const metric = String(url.searchParams.get('indicator') || 'NY.GDP.MKTP.CD').trim();
      const data = await indicator(country, metric, url.searchParams.get('date') || '');
      return json(res, 200, {
        service,
        capability: 'LIVE_DATA',
        provider: 'worldbank',
        ...data
      });
    }

    if (CROSSREF_SERVICES.has(service)) {
      const data = await searchWorks({
        query: query || service.replaceAll('-', ' '),
        limit,
        offset
      });
      return json(res, 200, { service, capability: 'LIVE_CONTENT', ...data });
    }


    if (
      service === 'education-courses-skills' ||
      service === 'education-technology' ||
      service === 'education-languages-translation'
    ) {
      const topicMap = {
        'education-courses-skills': 'online courses skills training',
        'education-technology': 'technology courses learning',
        'education-languages-translation': 'language learning translation resources'
      };
      const q = queryForService(
        query || topicMap[service],
        query ? location : '',
        location
      );
      const data = await searchWeb({
        query: q,
        location,
        languageCode: lang,
        limit,
        offset
      });
      return json(res, 200, {
        service,
        capability: 'LIVE_SEARCH',
        provider: 'serpapi_google_search',
        specialization: 'education',
        coverageNote: 'Search discovery only; not an educational institution directory',
        ...data
      });
    }

    if (
      service === 'health-doctors' ||
      service === 'health-medicines-pharmacies' ||
      service === 'health-dental'
    ) {
      const categories = {
        'health-doctors': 'healthcare.clinic_or_praxis',
        'health-medicines-pharmacies': 'healthcare.pharmacy',
        'health-dental': 'healthcare.dentist'
      };
      const data = await searchPlaces({
        categories: categories[service],
        location,
        lat: url.searchParams.get('lat'),
        lon: url.searchParams.get('lon'),
        placeId: url.searchParams.get('placeId'),
        countryCode: (url.searchParams.get('country') || '').toLowerCase(),
        languageCode: lang,
        limit,
        offset,
        radiusMeters: Number(url.searchParams.get('radius') || 5000)
      });
      return json(res, 200, {
        service,
        capability: 'LIVE_DISCOVERY',
        provider: 'geoapify',
        safetyNote: 'Directory/discovery only; not medical diagnosis or treatment advice',
        ...data
      });
    }

    const familyResult = await routeByFamily({
      service,
      query,
      location,
      country: url.searchParams.get('country') || '',
      lang,
      limit,
      offset,
      departureId,
      arrivalId,
      outboundDate,
      returnDate,
      flightType,
      travelClass,
      currency
    });
    if (familyResult) {
      return json(res, 200, { service, ...familyResult });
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
