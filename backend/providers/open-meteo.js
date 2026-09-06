const { requestJSON } = require('./http');
const { geocodeLocation } = require('./geoapify');

const DEFAULT_BASE = 'https://customer-api.open-meteo.com/v1/forecast';
const PUBLIC_BASE = 'https://api.open-meteo.com/v1/forecast';

function disabled(reason = 'OPEN_METEO_API_KEY is not configured for commercial use') {
  return {
    enabled: false,
    provider: 'open_meteo',
    error: reason,
    results: []
  };
}

async function forecast(options = {}) {
  let latitude = Number(options.latitude);
  let longitude = Number(options.longitude);
  const location = String(options.location || '').trim();

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    if (!location) {
      return disabled('location or latitude/longitude is required');
    }
    const geo = await geocodeLocation(location, {
      languageCode: options.languageCode || 'en',
      countryCode: options.countryCode || null
    });
    if (!geo.enabled || !Number.isFinite(geo.lat) || !Number.isFinite(geo.lon)) {
      return geo;
    }
    latitude = geo.lat;
    longitude = geo.lon;
  }

  const apiKey = process.env.OPEN_METEO_API_KEY || '';
  const configuredBase = process.env.OPEN_METEO_BASE_URL || '';
  const commercialEndpoint = configuredBase
    ? configuredBase.includes('customer-api.open-meteo.com')
    : Boolean(apiKey);
  const production = (process.env.NODE_ENV || 'development') === 'production';

  if (commercialEndpoint && !apiKey) return disabled();
  if (production && !apiKey) {
    return disabled('OPEN_METEO_API_KEY is required for commercial production use');
  }

  const base = configuredBase || (apiKey ? DEFAULT_BASE : PUBLIC_BASE);

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,precipitation_probability,weather_code,wind_speed_10m',
    forecast_days: String(Math.max(1, Math.min(Number(options.days) || 7, 10))),
    timezone: 'auto'
  });

  if (apiKey && commercialEndpoint) params.set('apikey', apiKey);

  const data = await requestJSON(`${base}?${params.toString()}`, { timeout: 30000 });

  return {
    enabled: true,
    provider: 'open_meteo',
    location: location || null,
    latitude,
    longitude,
    timezone: data.timezone || null,
    current: data.current || null,
    hourly: data.hourly || null,
    source: 'Open-Meteo',
    sourceUrl: 'https://open-meteo.com/'
  };
}

module.exports = { forecast };
