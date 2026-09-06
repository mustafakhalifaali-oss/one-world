const { requestJSON } = require('./http');

async function searchWorks(options = {}) {
  const query = String(options.query || '').trim();
  if (!query) {
    return { enabled: true, provider: 'crossref', error: 'query is required', results: [] };
  }
  const rows = Math.max(1, Math.min(Number(options.limit) || 10, 20));
  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));
  const params = new URLSearchParams({
    query,
    rows: String(rows),
    offset: String(offset)
  });
  const mailto = process.env.CROSSREF_MAILTO || '';
  if (mailto) params.set('mailto', mailto);

  const userAgent = `One World Matrix/1.0${mailto ? ` (mailto:${mailto})` : ''}`;

  const data = await requestJSON(
    `https://api.crossref.org/works?${params.toString()}`,
    {
      timeout: 30000,
      headers: {
        'User-Agent': userAgent
      }
    }
  );
  const items = Array.isArray(data?.message?.items) ? data.message.items : [];
  return {
    enabled: true,
    provider: 'crossref',
    count: items.length,
    hasMore: items.length >= rows,
    nextOffset: items.length >= rows ? offset + rows : null,
    results: items.map(item => ({
      id: item.DOI || item.URL || null,
      title: Array.isArray(item.title) ? item.title[0] : null,
      url: item.URL || (item.DOI ? `https://doi.org/${item.DOI}` : null),
      publisher: item.publisher || null,
      published: item.published?.['date-parts']?.[0] || null,
      type: item.type || null
    }))
  };
}

module.exports = { searchWorks };
