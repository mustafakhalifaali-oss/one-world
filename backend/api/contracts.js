const API_VERSION = '1';
const CONTRACT_VERSION = '1.0.0';

const contracts = Object.freeze({
  health: {
    method: 'GET', path: '/api/v1/health', auth: false,
    response: { status: 'ok' }
  },
  readiness: {
    method: 'GET', path: '/api/v1/readiness', auth: false,
    response: { status: 'ready|degraded|not_ready' }
  },
  services: {
    method: 'GET', path: '/api/v1/services', auth: false,
    query: ['search', 'category', 'domain'],
    response: { count: 'number', services: 'array' }
  },
  discovery: {
    method: 'GET', path: '/api/v1/discovery', auth: false,
    query: ['service', 'location|placeId|lat+lon', 'country', 'lang', 'limit', 'offset', 'radius'],
    response: { service: 'string', capability: 'LIVE_DISCOVERY', provider: 'string', results: 'array' }
  },
  commerceSearch: {
    method: 'GET', path: '/api/v1/commerce/search', auth: false,
    query: ['mode', 'q|query', 'location', 'country|countryCode', 'categories', 'lang', 'limit', 'offset', 'radius'],
    response: { capability: 'LIVE_PLATFORM|LIVE_SEARCH|LIVE_DISCOVERY', transactional: 'boolean' }
  },
  providersStatus: {
    method: 'GET', path: '/api/v1/providers/status', auth: false,
    response: { providers: 'array', productionReady: 'boolean' }
  },
  serviceAction: {
    method: 'GET', path: '/api/v1/service-action', auth: false,
    query: ['service', 'q', 'location', 'country', 'lang', 'limit', 'offset', 'cursor'],
    response: { service: 'string', capability: 'string' }
  },
  contracts: {
    method: 'GET', path: '/api/v1/contracts', auth: false,
    response: { apiVersion: 'string', contractVersion: 'string', contracts: 'object' }
  }
});

function getContracts() {
  return { apiVersion: API_VERSION, contractVersion: CONTRACT_VERSION, contracts };
}

function isIntegerLike(value) {
  return value === undefined || value === null || value === '' || /^\d+$/.test(String(value));
}

function boundedNumber(value, { min = 0, max = 100 } = {}) {
  if (value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

function validateV1(pathname, searchParams) {
  const problems = [];
  const add = message => problems.push(message);

  if (pathname === '/api/v1/discovery') {
    const service = searchParams.get('service');
    const location = searchParams.get('location');
    const placeId = searchParams.get('placeId');
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');
    if (!service) add('service is required');
    if (!location && !placeId && (lat === null || lon === null)) add('location or placeId or lat/lon is required');
    if ((lat === null) !== (lon === null)) add('lat and lon must be provided together');
    if (lat !== null && lon !== null) {
      const la = Number(lat); const lo = Number(lon);
      if (!Number.isFinite(la) || la < -90 || la > 90) add('lat must be between -90 and 90');
      if (!Number.isFinite(lo) || lo < -180 || lo > 180) add('lon must be between -180 and 180');
    }
    if (!isIntegerLike(searchParams.get('limit'))) add('limit must be an integer');
    if (!isIntegerLike(searchParams.get('offset'))) add('offset must be an integer');
    if (boundedNumber(searchParams.get('limit'), { min: 1, max: 100 }) === null && searchParams.has('limit')) add('limit must be between 1 and 100');
    if (boundedNumber(searchParams.get('offset'), { min: 0, max: 1000000 }) === null && searchParams.has('offset')) add('offset must be between 0 and 1000000');
  }

  if (pathname === '/api/v1/commerce/search') {
    const mode = searchParams.get('mode') || 'auto';
    if (!['auto', 'marketplace', 'local', 'web'].includes(mode)) add('mode must be auto, marketplace, local, or web');
    if (!isIntegerLike(searchParams.get('limit'))) add('limit must be an integer');
    if (!isIntegerLike(searchParams.get('offset'))) add('offset must be an integer');
    if (boundedNumber(searchParams.get('limit'), { min: 1, max: 100 }) === null && searchParams.has('limit')) add('limit must be between 1 and 100');
    if (boundedNumber(searchParams.get('offset'), { min: 0, max: 1000000 }) === null && searchParams.has('offset')) add('offset must be between 0 and 1000000');
  }

  if (pathname === '/api/v1/service-action' && !searchParams.get('service')) add('service is required');

  return problems;
}

module.exports = {
  API_VERSION,
  CONTRACT_VERSION,
  getContracts,
  validateV1
};
