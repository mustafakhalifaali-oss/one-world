const { searchPlaces } = require('../providers/geoapify');

const ADAPTERS = Object.freeze({
  'travel-hotels': {
    categories: 'accommodation.hotel'
  },
  'health-doctors': {
    categories: 'healthcare.clinic_or_praxis'
  },
  'health-medicines-pharmacies': {
    categories: 'healthcare.pharmacy'
  },
  'health-dental': {
    categories: 'healthcare.dentist'
  },
  'food-food-restaurants': {
    categories: 'catering.restaurant'
  },
  'food-groceries': {
    categories: 'commercial.supermarket'
  },
  'food-shopping': {
    categories: 'commercial.shopping_mall'
  },
  'travel-parking': {
    categories: 'parking'
  },
  'global-nearby': {
    categories: 'accommodation,catering,commercial,healthcare,leisure,tourism,public_transport,service'
  },
  'global-maps-locations': {
    categories: 'accommodation,catering,commercial,healthcare,leisure,tourism,public_transport,service'
  }
});

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}



function discoveryFeedServices({ q, domain, limit = 18, offset = 0 }) {
  const registry = require('../../app/data/discovery-registry.json');
  const services = require('../../app/data/services.js').ONE_WORLD_SERVICES || [];
  const liveModes = new Set(['LIVE','LIVE_SEARCH','LIVE_DISCOVERY','LIVE_DATA','LIVE_CONTENT','LIVE_PLATFORM']);
  const rank = (service) => {
    const c = registry[service.id] || {};
    const mode = String(c.mode || c.capability || 'DISCOVERY').toUpperCase();
    if (liveModes.has(mode)) return 0;
    if (mode === 'OFFICIAL_SOURCE' || mode === 'OFFICIAL') return 1;
    return 2;
  };
  const query = String(q || '').trim().toLowerCase();
  const filtered = services.filter(s => {
    if (domain && String(s.domain || '') !== domain) return false;
    if (!query) return true;
    return [s.id, s.name, s.description, s.domain, s.category]
      .filter(Boolean).some(v => String(v).toLowerCase().includes(query));
  });
  filtered.sort((a,b) => rank(a)-rank(b) || String(a.name||'').localeCompare(String(b.name||'')));
  // Interleave domains so the feed does not become travel-only or a single-domain list.
  const buckets = new Map();
  for (const s of filtered) {
    const key = s.domain || 'global';
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(s);
  }
  const ordered = [];
  while (ordered.length < filtered.length) {
    let added = false;
    for (const bucket of buckets.values()) {
      if (bucket.length) { ordered.push(bucket.shift()); added = true; }
      if (ordered.length >= filtered.length) break;
    }
    if (!added) break;
  }
  const page = ordered.slice(Math.max(0, offset), Math.max(0, offset) + Math.max(1, Math.min(50, limit)));
  return {
    count: ordered.length,
    results: page.map(s => {
      const c = registry[s.id] || {};
      const mode = String(c.mode || c.capability || 'DISCOVERY').toUpperCase();
      return {
        id: s.id,
        name: s.name,
        description: s.description || '',
        domain: s.domain || 'global',
        imageQuery: s.imageQuery || s.name,
        capability: mode,
        provider: c.provider || null,
        source: 'One World service catalog'
      };
    }),
    hasMore: offset + page.length < ordered.length,
    nextOffset: offset + page.length < ordered.length ? offset + page.length : null
  };
}

async function discoveryRoute(req, res) {
  if (req.method !== 'GET') return false;

  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  if (url.pathname === '/api/discovery/feed') {
    const q = url.searchParams.get('q') || '';
    const domain = url.searchParams.get('domain') || '';
    const limit = Number(url.searchParams.get('limit') || 18);
    const offset = Number(url.searchParams.get('offset') || 0);
    return json(res, 200, {
      capability: 'DISCOVERY_FEED',
      source: 'One World service catalog',
      query: { q: q || null, domain: domain || null, limit, offset },
      ...discoveryFeedServices({ q, domain, limit, offset })
    });
  }

  if (url.pathname !== '/api/discovery') return false;

  const service = url.searchParams.get('service');
  const location = url.searchParams.get('location');
  const placeId = url.searchParams.get('placeId');
  const countryCode =
    url.searchParams.get('country') ||
    url.searchParams.get('countryCode');
  const lang = url.searchParams.get('lang') || 'en';
  const limit = Number(url.searchParams.get('limit') || 20);
  const offset = Number(url.searchParams.get('offset') || 0);
  const radiusMeters = Number(
    url.searchParams.get('radius') || 5000
  );

  const lat = url.searchParams.get('lat');
  const lon = url.searchParams.get('lon');

  if (!service) {
    return json(res, 400, {
      error: 'service is required'
    });
  }

  const adapter = ADAPTERS[service];

  if (!adapter) {
    return json(res, 404, {
      error: 'Discovery adapter not configured',
      service
    });
  }

  if (
    !placeId &&
    !location &&
    !(Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)))
  ) {
    return json(res, 400, {
      error: 'location or lat/lon is required'
    });
  }

  try {
    const result = await searchPlaces({
      categories: adapter.categories,
      location,
      placeId,
      countryCode,
      lat,
      lon,
      languageCode: lang,
      limit,
      offset,
      radiusMeters
    });

    return json(res, 200, {
      service,
      capability: 'LIVE_DISCOVERY',
      query: {
        location: location || null,
        placeId: placeId || null,
        countryCode: countryCode || null,
        lat: lat != null ? Number(lat) : null,
        lon: lon != null ? Number(lon) : null,
        radiusMeters,
        limit,
        offset
      },
      ...result
    });
  } catch (error) {
    const upstreamStatus = Number.isFinite(Number(error?.statusCode))
      ? Number(error.statusCode)
      : null;

    return json(res, 502, {
      error: 'Discovery provider request failed',
      provider: 'geoapify',
      message: error?.message || 'Unknown provider error',
      upstreamStatus,
      diagnostics: {
        service,
        categories: adapter.categories,
        location: location || null,
        placeId: placeId || null,
        countryCode: countryCode || null,
        hasCoordinates: Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)),
        limit,
        offset,
        radiusMeters
      }
    });
  }
}

module.exports = {
  discoveryRoute,
  ADAPTERS
};
