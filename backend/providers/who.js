const { requestJSON } = require('./http');

const BASE = 'https://www.who.int/api/news/healthtopics';

async function searchHealthTopics(options = {}) {
  const query = String(options.query || '').trim().toLowerCase();

  const data = await requestJSON(BASE, { timeout: 30000 });
  const items = Array.isArray(data) ? data : [];

  const filtered = query
    ? items.filter(item => {
        const text = [
          item.Title,
          item.Summary,
          item.UrlName
        ].filter(Boolean).join(' ').toLowerCase();
        return text.includes(query);
      })
    : items;

  const limit = Math.max(1, Math.min(Number(options.limit) || 10, 20));
  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));
  const results = filtered.slice(offset, offset + limit);

  return {
    enabled: true,
    provider: 'who_health_topics',
    sourceUrl: BASE,
    count: results.length,
    hasMore: offset + results.length < filtered.length,
    nextOffset: offset + results.length < filtered.length
      ? offset + results.length
      : null,
    results: results.map((item, index) => ({
      id: item.healthtopics || item.UrlName || `who_health_${offset + index + 1}`,
      title: item.Title || null,
      summary: item.Summary || null,
      url: item.ItemDefaultUrl || item.ExternalURL || null,
      publishedAt: item.PublicationDate || null,
      source: 'World Health Organization'
    }))
  };
}

module.exports = { searchHealthTopics };
