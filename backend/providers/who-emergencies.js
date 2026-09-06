const { requestJSON } = require('./http');

const BASE = 'https://www.who.int/api/emergencies/healthtopics';

async function searchEmergencyTopics(options = {}) {
  const query = String(options.query || '').trim().toLowerCase();
  const limit = Math.max(1, Math.min(Number(options.limit) || 20, 50));
  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));

  const data = await requestJSON(BASE, { timeout: 20000 });
  const items = Array.isArray(data)
    ? data
    : (Array.isArray(data.Items) ? data.Items : (Array.isArray(data.healthtopics) ? data.healthtopics : []));

  const filtered = query
    ? items.filter((x) => `${x.Title || x.title || ''} ${x.Summary || x.summary || ''}`.toLowerCase().includes(query))
    : items;

  const page = filtered.slice(offset, offset + limit);

  return {
    enabled: true,
    provider: 'who_emergency_healthtopics',
    scope: 'global WHO emergency health information; not a local emergency dispatch service',
    offset,
    limit,
    count: page.length,
    hasMore: offset + page.length < filtered.length,
    nextOffset: offset + page.length < filtered.length ? offset + page.length : null,
    results: page.map((x) => ({
      id: x.Id || x.id || x.UrlName || x.urlName || null,
      title: x.Title || x.title || null,
      summary: x.Summary || x.summary || null,
      url: x.ItemDefaultUrl || x.itemDefaultUrl || x.Url || x.url || null,
      source: 'WHO Emergencies'
    }))
  };
}

module.exports = { searchEmergencyTopics };
