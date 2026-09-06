'use strict';

const https = require('https');
const { allProviderStatus } = require('../providers/provider-status');

const PROBES = {
  open_meteo: { url: 'https://api.open-meteo.com/v1/forecast?latitude=0&longitude=0&current=temperature_2m', timeout: 5000 },
  frankfurter: { url: 'https://api.frankfurter.dev/v2/rates?base=EUR&symbols=USD', timeout: 5000 },
  openlibrary: { url: 'https://openlibrary.org/search.json?q=one%20world&limit=1', timeout: 5000 },
  crossref: { url: 'https://api.crossref.org/works?query.bibliographic=one%20world&rows=1', timeout: 5000 },
  worldbank: { url: 'https://api.worldbank.org/v2/country/EGY/indicator/NY.GDP.MKTP.CD?format=json&per_page=1', timeout: 5000 },
  who_health_topics: { url: 'https://www.who.int/api/news/healthtopics', timeout: 5000 },
  who_emergencies: { url: 'https://www.who.int/api/emergencies/healthtopics', timeout: 5000 },
  unesco_uis: { url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/uis001/records?limit=1', timeout: 5000 },
  wikimedia: { url: 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=info&titles=One_World', timeout: 5000 },
  serpapi: { url: 'https://serpapi.com/search.json?engine=google&q=one%20world', timeout: 5000 },
  geoapify: { url: 'https://api.geoapify.com/v2/places?categories=commercial&limit=1&filter=countrycode:eg&apiKey=', timeout: 5000 },
  scholarshipapi: { url: 'https://api.scholarshipapi.com/v1/search?limit=1', timeout: 5000 }
};

function probe(url, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const target = new URL(url);
    const started = Date.now();
    const req = https.get(target, {
      headers: { Accept: 'application/json' },
      timeout: Math.max(1000, Math.min(10000, timeoutMs))
    }, res => {
      res.resume();
      res.once('end', () => resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, statusCode: res.statusCode, durationMs: Date.now() - started }));
    });
    req.once('timeout', () => req.destroy(new Error('timeout')));
    req.once('error', error => resolve({ ok: false, error: error.code || error.message, durationMs: Date.now() - started }));
  });
}

async function connectivityReport({ probeNetwork = false } = {}) {
  const statuses = allProviderStatus();
  const providers = [];
  for (const status of statuses) {
    const item = {
      provider: status.provider,
      enabled: Boolean(status.enabled),
      configured: Boolean(status.configured),
      blockers: status.blockers || [],
      connectivity: 'not-probed'
    };
    const spec = PROBES[status.provider];
    if (!spec) {
      item.connectivity = status.provider === 'official_source_registry' ? 'registry' : 'not-probed';
    } else if (!status.enabled || !status.configured) {
      item.connectivity = 'blocked-by-configuration';
    } else if (probeNetwork) {
      const result = await probe(spec.url, spec.timeout);
      item.connectivity = result.ok ? 'reachable' : 'unreachable';
      if (result.statusCode) item.statusCode = result.statusCode;
      if (result.error) item.error = result.error;
      item.durationMs = result.durationMs;
    }
    providers.push(item);
  }

  const counts = {};
  for (const p of providers) counts[p.connectivity] = (counts[p.connectivity] || 0) + 1;
  return {
    version: 'L5-M.10',
    probeNetwork: Boolean(probeNetwork),
    counts,
    providers
  };
}

function providerConnectivityRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/providers/connectivity') return false;

  const probeNetwork = url.searchParams.get('probe') === '1';
  connectivityReport({ probeNetwork }).then(data => {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(data));
  }).catch(error => {
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ error: 'Connectivity report failed', message: error.message }));
  });
  return true;
}

module.exports = { providerConnectivityRoute, connectivityReport, PROBES };
