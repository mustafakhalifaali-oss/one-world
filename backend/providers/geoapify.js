const { requestJSON } = require('./http');

const BASE = 'https://api.geoapify.com';

function disabled() {
  return {
    enabled: false,
    provider: 'geoapify',
    error: 'GEOAPIFY_API_KEY is not configured'
  };
}

async function geocodeLocation(location, options = {}) {
  const apiKey = process.env.GEOAPIFY_API_KEY;
  if (!apiKey) return disabled();

  const params = new URLSearchParams({
    text: String(location),
    type: 'city',
    format: 'json',
    limit: '5',
    lang: options.languageCode || 'en',
    apiKey
  });

  if (options.countryCode) {
    params.set(
      'filter',
      `countrycode:${String(options.countryCode).toLowerCase()}`
    );
  }

  if (options.biasLat != null && options.biasLon != null) {
    params.set(
      'bias',
      `proximity:${Number(options.biasLon)},${Number(options.biasLat)}`
    );
  }

  const data = await requestJSON(
    `${BASE}/v1/geocode/search?${params.toString()}`
  );

  const results = Array.isArray(data.results)
    ? data.results
    : [];

  const result = results[0] || null;

  if (!result || !Number.isFinite(result.lat) || !Number.isFinite(result.lon)) {
    return {
      enabled: true,
      provider: 'geoapify',
      error: 'Location could not be geocoded',
      results: []
    };
  }

  return {
    enabled: true,
    provider: 'geoapify',
    lat: result.lat,
    lon: result.lon,
    formatted: result.formatted || String(location),
    placeId: result.place_id || null,
    country: result.country || null,
    countryCode: result.country_code || null
  };
}

async function searchPlaces(options = {}) {
  const apiKey = process.env.GEOAPIFY_API_KEY;
  if (!apiKey) return disabled();

  let {
    categories,
    lat,
    lon,
    location,
    placeId,
    countryCode,
    languageCode = 'en',
    limit = 20,
    offset = 0,
    radiusMeters = 5000
  } = options;

  let centerLat = Number(lat);
  let centerLon = Number(lon);
  let resolvedLocation = location || null;

  if (!Number.isFinite(centerLat) || !Number.isFinite(centerLon)) {
    if (!location) {
      return {
        enabled: true,
        provider: 'geoapify',
        error: 'location or lat/lon is required',
        results: []
      };
    }

    const geocoded = await geocodeLocation(location, {
      languageCode,
      countryCode
    });

    if (
      !geocoded.enabled ||
      !Number.isFinite(geocoded.lat) ||
      !Number.isFinite(geocoded.lon)
    ) {
      return geocoded;
    }

    centerLat = geocoded.lat;
    centerLon = geocoded.lon;
    resolvedLocation =
      geocoded.formatted || location;

    if (!placeId && geocoded.placeId) {
      placeId = geocoded.placeId;
    }
  }

  const safeLimit = Math.max(
    1,
    Math.min(Number(limit) || 20, 100)
  );

  const safeOffset = Math.max(
    0,
    Number.isFinite(Number(offset))
      ? Math.floor(Number(offset))
      : 0
  );

  const params = new URLSearchParams({
    apiKey,
    categories,
    limit: String(safeLimit),
    offset: String(safeOffset),
    lang: languageCode
  });

  if (placeId) {
    params.set(
      'filter',
      `place:${String(placeId)}`
    );
  } else {
    const safeRadius = Math.max(
      100,
      Math.min(
        Number(radiusMeters) || 5000,
        50000
      )
    );

    params.set(
      'filter',
      `circle:${centerLon},${centerLat},${safeRadius}`
    );

    params.set(
      'bias',
      `proximity:${centerLon},${centerLat}`
    );
  }

  if (countryCode && !placeId) {
    params.set(
      'bias',
      `proximity:${centerLon},${centerLat}|countrycode:${String(countryCode).toLowerCase()}`
    );
  }

  const data = await requestJSON(
    `${BASE}/v2/places?${params.toString()}`
  );

  const features = Array.isArray(data.features)
    ? data.features
    : [];

  return {
    enabled: true,
    provider: 'geoapify',
    location: resolvedLocation,
    placeId: placeId || null,
    center: {
      lat: centerLat,
      lon: centerLon
    },
    offset: safeOffset,
    limit: safeLimit,
    count: features.length,
    hasMore: features.length >= safeLimit,
    nextOffset:
      features.length >= safeLimit
        ? safeOffset + safeLimit
        : null,
    results: features.map(feature => {
      const p = feature.properties || {};
      return {
        id: p.place_id || null,
        name: p.name || null,
        address: p.formatted || p.address_line1 || null,
        city: p.city || null,
        country: p.country || null,
        location: {
          lat: Number.isFinite(p.lat) ? p.lat : null,
          lon: Number.isFinite(p.lon) ? p.lon : null
        },
        categories: Array.isArray(p.categories)
          ? p.categories
          : [],
        distance: p.distance ?? null,
        website: p.website || null,
        datasource: p.datasource || null
      };
    })
  };
}

module.exports = {
  searchPlaces,
  geocodeLocation
};
