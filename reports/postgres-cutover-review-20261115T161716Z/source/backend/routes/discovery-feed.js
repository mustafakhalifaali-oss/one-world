const { currentUser } = require('../core/auth');
const { read } = require('../core/repository');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function catalog() {
  try {
    const m = require('../../app/data/services.js');
    return Array.isArray(m.ONE_WORLD_SERVICES) ? m.ONE_WORLD_SERVICES : [];
  } catch {
    return [];
  }
}

function caps() {
  try { return require('../../app/data/launch-capabilities.json'); } catch { return {}; }
}

function statusOf(s, capabilityData) {
  const c = capabilityData?.[s.id] || {};
  const mode = String(c.mode || c.capability || '').toUpperCase();
  if (['LIVE','LIVE_SEARCH','LIVE_DISCOVERY','LIVE_DATA','LIVE_CONTENT','LIVE_PLATFORM'].includes(mode)) return 'LIVE';
  if (['OFFICIAL_SOURCE','OFFICIAL'].includes(mode)) return 'OFFICIAL';
  return 'DISCOVERY';
}

function matches(s, { domain, q }) {
  if (domain && String(s.domain || '').toLowerCase() !== domain) return false;
  if (q) {
    const text = [s.id, s.name, s.description, s.category, s.domain, s.imageQuery]
      .filter(Boolean).join(' ').toLowerCase();
    if (!text.includes(q)) return false;
  }
  return true;
}

function diversify(items, limit) {
  const buckets = new Map();
  for (const item of items) {
    const key = item.service.domain || 'global';
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(item);
  }
  const domains = [...buckets.keys()];
  const out = [];
  let cursor = 0;
  while (out.length < limit && domains.length) {
    let progressed = false;
    for (let i = 0; i < domains.length && out.length < limit; i++) {
      const domain = domains[(cursor + i) % domains.length];
      const bucket = buckets.get(domain);
      if (bucket && bucket.length) {
        out.push(bucket.shift());
        progressed = true;
      }
    }
    cursor = (cursor + 1) % domains.length;
    if (!progressed) break;
  }
  return out;
}

async function feedForUser(req, options) {
  const services = catalog();
  const capabilityData = caps();
  const user = await currentUser(req);
  const saved = user ? (await read('saved', [])).filter(x => x.userId === user.id) : [];
  const savedIds = new Set(saved.map(x => x.serviceId));
  const domain = String(options.domain || '').trim().toLowerCase();
  const q = String(options.q || '').trim().toLowerCase();
  const limit = Math.max(1, Math.min(40, Number(options.limit || 18)));

  const eligible = services.filter(s => s && matches(s, { domain, q }));
  const items = eligible.map(s => ({ service: s, status: statusOf(s, capabilityData) }));

  const savedItems = items.filter(x => savedIds.has(x.service.id));
  const liveItems = items.filter(x => x.status === 'LIVE' && !savedIds.has(x.service.id));
  const officialItems = items.filter(x => x.status === 'OFFICIAL' && !savedIds.has(x.service.id));
  const discoveryItems = items.filter(x => x.status === 'DISCOVERY' && !savedIds.has(x.service.id));

  const selected = [
    ...diversify(savedItems, limit),
    ...diversify(liveItems, limit),
    ...diversify(officialItems, limit),
    ...diversify(discoveryItems, limit)
  ];

  const seen = new Set();
  const data = selected.filter(x => {
    if (seen.has(x.service.id)) return false;
    seen.add(x.service.id);
    return true;
  }).slice(0, limit).map(x => ({
    service: x.service,
    status: x.status,
    reason: savedIds.has(x.service.id) ? 'saved' : x.status === 'LIVE' ? 'live_now' : x.status === 'OFFICIAL' ? 'official' : 'discover'
  }));

  return {
    user: user ? { id: user.id } : null,
    personalized: Boolean(user && savedIds.size),
    count: data.length,
    data,
    policy: {
      liveMeansConnectedCapability: true,
      discoveryDoesNotMeanTransaction: true,
      noSyntheticMetrics: true
    }
  };
}

async function discoveryFeedRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/discovery/feed') return false;
  try {
    return json(res, 200, await feedForUser(req, Object.fromEntries(url.searchParams.entries())));
  } catch (error) {
    return json(res, 500, { error: 'Discovery feed failed', message: error?.message || 'Unknown error' });
  }
}

module.exports = { discoveryFeedRoute, feedForUser };
