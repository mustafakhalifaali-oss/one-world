const { requestJSON } = require('./http');
const BASE = 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/uis001/records';

async function searchEducationData(options = {}) {
  const limit = Math.max(1, Math.min(Number(options.limit) || 20, 100));
  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));
  const country = String(options.country || '').trim().toUpperCase();
  const query = String(options.query || '').trim();
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset), lang: 'en' });
  if (country) params.set('refine', `country_id:${country}`);
  if (query) params.set('q', query);
  const data = await requestJSON(`${BASE}?${params.toString()}`, { timeout: 20000 });
  const results = Array.isArray(data.results) ? data.results : [];
  const total = Number(data.total_count || 0);
  return {
    enabled: true,
    provider: 'unesco_uis',
    scope: 'education_statistics',
    offset,
    limit,
    count: results.length,
    total,
    hasMore: offset + results.length < total,
    nextOffset: offset + results.length < total ? offset + results.length : null,
    results: results.map(x => ({ ...x }))
  };
}

module.exports = { searchEducationData };
