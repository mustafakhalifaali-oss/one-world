'use strict';

const { ONE_WORLD_SERVICES } = require('../../app/data/services');
const { searchWeb } = require('../providers/serpapi-search');

function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

const SERVICES = new Map(
  (Array.isArray(ONE_WORLD_SERVICES) ? ONE_WORLD_SERVICES : [])
    .filter((x) => x && x.id)
    .map((x) => [String(x.id), x])
);

function queryForService(service, query, location) {
  const base = String(query || '').trim();
  const place = String(location || '').trim();
  if (base && place) return `${base} ${place}`;
  if (base) return base;
  if (place) return `${service.replaceAll('-', ' ')} in ${place}`;
  return service.replaceAll('-', ' ');
}

async function globalFallback({ service, query, location, lang, limit, offset, reason }) {
  const q = queryForService(service, query, location);
  const data = await searchWeb({
    query: q,
    location,
    languageCode: lang,
    limit,
    offset
  });
  return {
    service,
    capability: 'LIVE_SEARCH_FALLBACK',
    provider: 'serpapi_google_search',
    fallback: true,
    fallbackReason: reason,
    coverageNote: 'Global discovery fallback. Results are informational/search discovery and do not replace a specialized provider.',
    query: q,
    ...data
  };
}

async function all285OperationalRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (!url.pathname.startsWith('/api/operate/')) return false;

  const serviceId = decodeURIComponent(url.pathname.slice('/api/operate/'.length)).trim();

  if (serviceId === '_catalog') {
    return send(res, 200, {
      platform: 'One World Matrix',
      mode: 'ALL_285_OPERATIONAL_GATEWAY_V2',
      serviceCount: SERVICES.size,
      services: Array.from(SERVICES.values()).map((s) => ({
        id: s.id,
        type: s.type,
        category: s.category,
        name: s.name,
        description: s.description,
        global: !!s.global,
        executeUrl: `/api/operate/${encodeURIComponent(s.id)}`
      }))
    });
  }

  if (!serviceId) return send(res, 400, { error: 'service is required' });
  const service = SERVICES.get(serviceId);
  if (!service) return send(res, 404, { error: 'Unknown service', service: serviceId });

  const forward = new URLSearchParams();
  for (const [k, v] of url.searchParams.entries()) {
    if (k !== 'service') forward.set(k, v);
  }
  const query = url.searchParams.get('q') || '';
  const location = url.searchParams.get('location') || '';
  const lang = url.searchParams.get('lang') || 'en';
  const limit = Math.max(1, Math.min(20, Number(url.searchParams.get('limit') || 10)));
  const offset = Math.max(0, Number(url.searchParams.get('offset') || 0));
  forward.set('service', serviceId);

  const target = `http://127.0.0.1:${process.env.PORT || 3000}/api/service-action?${forward.toString()}`;
  const started = Date.now();

  try {
    const response = await fetch(target, {
      method: 'GET',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(14500),
      cache: 'no-store'
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 4000) }; }

    if (response.ok) {
      return send(res, 200, {
        service: serviceId,
        serviceName: service.name,
        state: 'EXECUTED',
        executionMode: 'SPECIALIZED_PROVIDER_OR_PLATFORM_ADAPTER',
        httpStatus: response.status,
        elapsedMs: Date.now() - started,
        catalog: { type: service.type, category: service.category, global: !!service.global },
        result: data,
        nextAction: 'Review the returned result and continue with the service-specific action.'
      });
    }

    const fallback = await globalFallback({
      service: serviceId,
      query,
      location,
      lang,
      limit,
      offset,
      reason: data && (data.message || data.error) ? (data.message || data.error) : `HTTP_${response.status}`
    });
    return send(res, 200, {
      service: serviceId,
      serviceName: service.name,
      state: 'EXECUTED_WITH_FALLBACK',
      executionMode: 'GLOBAL_SEARCH_FALLBACK',
      httpStatus: 200,
      elapsedMs: Date.now() - started,
      catalog: { type: service.type, category: service.category, global: !!service.global },
      result: fallback,
      nextAction: 'Review discovery results. Specialized execution remains required for transactions or regulated actions.'
    });
  } catch (error) {
    try {
      const fallback = await globalFallback({
        service: serviceId,
        query,
        location,
        lang,
        limit,
        offset,
        reason: error.message
      });
      return send(res, 200, {
        service: serviceId,
        serviceName: service.name,
        state: 'EXECUTED_WITH_FALLBACK',
        executionMode: 'GLOBAL_SEARCH_FALLBACK',
        httpStatus: 200,
        elapsedMs: Date.now() - started,
        catalog: { type: service.type, category: service.category, global: !!service.global },
        result: fallback,
        nextAction: 'Review discovery results. Specialized execution remains required for transactions or regulated actions.'
      });
    } catch (fallbackError) {
      return send(res, 503, {
        service: serviceId,
        serviceName: service.name,
        state: 'BLOCKED',
        executionMode: 'NO_PROVIDER_AVAILABLE',
        elapsedMs: Date.now() - started,
        error: error.message,
        fallbackError: fallbackError.message,
        catalog: { type: service.type, category: service.category, global: !!service.global }
      });
    }
  }
}

module.exports = { all285OperationalRoute, ALL_285_SERVICE_COUNT: SERVICES.size };
