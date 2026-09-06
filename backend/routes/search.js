const { indicator } = require('../providers/worldbank');
const { searchPlaces } = require('../providers/geoapify');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function getCatalog() {
  try {
    const mod = require('../../app/data/services.js');
    return Array.isArray(mod.ONE_WORLD_SERVICES)
      ? mod.ONE_WORLD_SERVICES
      : [];
  } catch {
    return [];
  }
}

function catalogSearch(query) {
  const q = query.toLowerCase();

  return getCatalog()
    .filter(service => {
      const text = [
        service.id,
        service.name,
        service.description,
        service.domain,
        service.category,
        service.imageQuery
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return text.includes(q);
    })
    .map(service => ({
      source: 'one_world',
      type: 'service',
      id: service.id,
      name: service.name,
      description: service.description || '',
      category: service.category || '',
      domain: service.domain || '',
      icon: service.icon || '◉',
      global: Boolean(service.global),
      data: service
    }));
}

async function officialCountrySummary(country) {
  const population = await indicator(country, 'SP.POP.TOTL');

  return {
    source: 'world_bank',
    type: 'official_data',
    name: `${country.toUpperCase()} population`,
    country,
    observations: population.observations
  };
}

const QUERY_CATEGORIES = [
  { re: /\b(hotel|hotels|accommodation)\b/i, categories: 'accommodation' },
  { re: /\b(restaurant|restaurants|cafe|cafes)\b/i, categories: 'catering' },
  { re: /\b(pharmacy|pharmacies|chemist)\b/i, categories: 'healthcare.pharmacy' },
  { re: /\b(dentist|dental)\b/i, categories: 'healthcare.dentist' },
  { re: /\b(doctor|doctors|clinic|clinics|hospital|hospitals)\b/i, categories: 'healthcare' },
  { re: /\b(shop|shopping|mall|store|stores|grocer|groceries|supermarket)\b/i, categories: 'commercial' },
  { re: /\b(parking)\b/i, categories: 'parking' },
  { re: /\b(school|schools|university|universities)\b/i, categories: 'education' },
  { re: /\b(museum|museums|attraction|attractions|tourist)\b/i, categories: 'tourism,entertainment' },
  { re: /\b(bank|banks|atm)\b/i, categories: 'service.financial' }
];

function categoryForQuery(q) {
  return QUERY_CATEGORIES.find(item => item.re.test(q))?.categories || null;
}

function inferLocation(q) {
  return q
    .replace(/\b(hotel|hotels|accommodation|restaurant|restaurants|cafe|cafes|pharmacy|pharmacies|chemist|dentist|dental|doctor|doctors|clinic|clinics|hospital|hospitals|shop|shopping|mall|store|stores|grocer|groceries|supermarket|parking|school|schools|university|universities|museum|museums|attraction|attractions|tourist|bank|banks|atm)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function searchRoute(req, res) {
  if (req.method !== 'GET') {
    return false;
  }

  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  if (url.pathname !== '/api/search/live') {
    return false;
  }

  const q = String(url.searchParams.get('q') || '').trim();

  if (!q) {
    return json(res, 400, {
      error: 'q is required'
    });
  }

  const results = [];
  const errors = [];

  results.push(...catalogSearch(q));

  const categories =
    categoryForQuery(q);

  if (categories) {
    try {
      const location =
        inferLocation(q) || url.searchParams.get('location');

      const places =
        await searchPlaces({
          categories,
          location,
          lat: url.searchParams.get('lat'),
          lon: url.searchParams.get('lon'),
          languageCode:
            url.searchParams.get('lang') || 'en',
          limit:
            Number(url.searchParams.get('limit') || 10)
        });

      if (places.enabled && Array.isArray(places.results)) {
        for (const place of places.results) {
          results.push({
            source: 'geoapify',
            type: 'place',
            id: place.id,
            name: place.name,
            description: place.address || '',
            category:
              Array.isArray(place.categories)
                ? place.categories[0] || 'place'
                : 'place',
            domain: 'local',
            location: place.location || null,
            url: place.website || null,
            data: place
          });
        }
      } else if (places.error) {
        errors.push({
          source: 'geoapify',
          message: places.error
        });
      }
    } catch (error) {
      errors.push({
        source: 'geoapify',
        message: error.message
      });
    }
  }

  return json(res, 200, {
    query: q,
    count: results.length,
    sources: [...new Set(results.map(x => x.source))],
    errors,
    results
  });
}

async function officialRoute(req, res) {
  if (req.method !== 'GET') {
    return false;
  }

  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  if (url.pathname !== '/api/official/country') {
    return false;
  }

  const country = String(
    url.searchParams.get('country') || ''
  ).trim();

  if (!country) {
    return json(res, 400, {
      error: 'country is required'
    });
  }

  const data = await officialCountrySummary(country);

  return json(res, 200, data);
}

module.exports = {
  searchRoute,
  officialRoute
};
