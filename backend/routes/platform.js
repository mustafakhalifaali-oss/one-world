const {
  ONE_WORLD_MASTER_MAP = {},
  ONE_WORLD_CATALOG = {}
} = require('../../app/data/services.js');
const { GLOBAL_SERVICES } = require('../providers/global-catalog');

// Public catalog endpoints use the canonical 620-service source.
// Historical intelligence/platformCore capability records remain additive.
const services = GLOBAL_SERVICES;

const intelligence = Array.isArray(ONE_WORLD_MASTER_MAP.intelligence)
  ? ONE_WORLD_MASTER_MAP.intelligence
  : [];

const platformCore = Array.isArray(ONE_WORLD_MASTER_MAP.platformCore)
  ? ONE_WORLD_MASTER_MAP.platformCore
  : [];

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(JSON.stringify(data));
}

function allCapabilities() {
  return [
    ...services,
    ...intelligence,
    ...platformCore
  ];
}

function platformRoute(req, res, pathname, searchParams) {
  if (req.method !== 'GET') {
    return json(res, 405, { error: 'Method Not Allowed' });
  }

  if (pathname === '/api/platform/live') {
    let capabilityData = {};
    try { capabilityData = require('../../app/data/launch-capabilities.json'); } catch (_) {}
    const values = Object.values(capabilityData || {});
    const liveModes = new Set(['LIVE','LIVE_SEARCH','LIVE_DISCOVERY','LIVE_DATA','LIVE_CONTENT','LIVE_PLATFORM']);
    const liveCapabilities = values.filter(x => liveModes.has(String(x?.mode || x?.capability || '').toUpperCase())).length;
    const discoveryCapabilities = values.filter(x => String(x?.mode || x?.capability || '').toUpperCase() === 'LIVE_DISCOVERY').length;
    let languages = 13;
    try { languages = require('fs').readdirSync(require('path').join(__dirname, '../../app/data/i18n')).filter(x => x.endsWith('.json')).length || languages; } catch (_) {}
    return json(res, 200, { name:'One World Matrix', status:'catalog_available', serverTime:new Date().toISOString(), services:services.length, liveCapabilities, discoveryCapabilities, languages, environment:process.env.NODE_ENV||'development' });
  }

  if (pathname === '/api/platform') {
    return json(res, 200, {
      name: 'One World Matrix',
      status: 'ok',
      version: '1.0.0',
      platform: 'global digital platform',
      totals: {
        services: services.length,
        intelligence: intelligence.length,
        platformCore: platformCore.length,
        capabilities: allCapabilities().length
      },
      catalogReady: Boolean(ONE_WORLD_CATALOG)
    });
  }

  if (pathname === '/api/services/all') {
    return json(res, 200, {
      count: services.length,
      services
    });
  }

  if (pathname.startsWith('/api/services/')) {
    const id = decodeURIComponent(pathname.slice('/api/services/'.length));
    const service = services.find(item => item && item.id === id);

    if (!service) {
      return json(res, 404, { error: 'Service Not Found', id });
    }

    return json(res, 200, service);
  }

  if (pathname === '/api/categories') {
    const counts = {};

    for (const service of services) {
      const category = service?.category || 'Other';
      counts[category] = (counts[category] || 0) + 1;
    }

    return json(res, 200, {
      count: Object.keys(counts).length,
      categories: Object.entries(counts).map(([name, count]) => ({
        name,
        count
      }))
    });
  }

  if (pathname === '/api/domains') {
    const counts = {};

    for (const service of services) {
      const domain = service?.domain || 'other';
      counts[domain] = (counts[domain] || 0) + 1;
    }

    return json(res, 200, {
      count: Object.keys(counts).length,
      domains: Object.entries(counts).map(([name, count]) => ({
        name,
        count
      }))
    });
  }

  if (pathname === '/api/search') {
    const query = String(searchParams.get('q') || '').trim().toLowerCase();

    if (!query) {
      return json(res, 200, {
        query: '',
        count: 0,
        services: []
      });
    }

    const results = services.filter(service => {
      const haystack = [
        service?.id,
        service?.name,
        service?.description,
        service?.domain,
        service?.category,
        service?.imageQuery
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });

    return json(res, 200, {
      query,
      count: results.length,
      services: results
    });
  }

  return false;
}

module.exports = { platformRoute };
