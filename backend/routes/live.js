const { indicator } = require('../providers/worldbank');
const { searchPlaces } = require('../providers/geoapify');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });

  res.end(JSON.stringify(data));
}

const DEFAULT_CATEGORIES =
  'accommodation,catering,commercial,healthcare,leisure,tourism,public_transport,service';

async function liveRoute(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return false;
  }

  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  try {
    if (req.method === 'GET' && url.pathname === '/api/live/worldbank') {
      const country = url.searchParams.get('country') || 'all';
      const indicatorCode =
        url.searchParams.get('indicator') || 'SP.POP.TOTL';
      const date = url.searchParams.get('date') || '';

      const result = await indicator(
        country,
        indicatorCode,
        date
      );

      return json(res, 200, result);
    }

    if (req.method === 'GET' && url.pathname === '/api/live/places') {
      const location = url.searchParams.get('location') || url.searchParams.get('q');
      const lat = url.searchParams.get('lat');
      const lon = url.searchParams.get('lon');

      if (
        !location &&
        !(Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)))
      ) {
        return json(res, 400, {
          error: 'location or lat/lon is required'
        });
      }

      const result = await searchPlaces({
        categories:
          url.searchParams.get('categories') || DEFAULT_CATEGORIES,
        location,
        lat,
        lon,
        languageCode:
          url.searchParams.get('lang') || 'en',
        limit:
          Number(url.searchParams.get('limit') || 10)
      });

      return json(res, 200, result);
    }

    return false;
  } catch (error) {
    return json(res, 502, {
      error: 'Live provider request failed',
      provider: 'geoapify',
      message: error.message
    });
  }
}

module.exports = { liveRoute };
