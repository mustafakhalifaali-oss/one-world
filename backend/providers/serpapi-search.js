const { requestJSON } = require('./http');

async function searchWeb(options = {}) {
  const apiKey = process.env.SERPAPI_KEY || '';
  if (!apiKey) {
    return {
      enabled: false,
      provider: 'serpapi_google_search',
      error: 'SERPAPI_KEY is not configured',
      results: []
    };
  }

  const query = String(options.query || '').trim();
  if (!query) {
    return {
      enabled: true,
      provider: 'serpapi_google_search',
      error: 'query is required',
      results: []
    };
  }

  const limit = Math.max(1, Math.min(Number(options.limit) || 10, 20));
  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));

  const params = new URLSearchParams({
    engine: 'google',
    q: query,
    num: String(limit),
    start: String(offset),
    hl: options.languageCode || 'en',
    api_key: apiKey
  });

  if (options.location) {
    params.set('location', String(options.location));
  }

  const data = await requestJSON(
    `https://serpapi.com/search.json?${params.toString()}`,
    { timeout: 60000 }
  );

  const organic = Array.isArray(data.organic_results)
    ? data.organic_results
    : [];

  return {
    enabled: true,
    provider: 'serpapi_google_search',
    count: organic.length,
    hasMore: organic.length >= limit,
    nextOffset: organic.length >= limit ? offset + limit : null,
    results: organic.map((item, index) => ({
      id: item.result_id || `${offset + index + 1}`,
      title: item.title || null,
      url: item.link || null,
      snippet: item.snippet || null,
      displayedUrl: item.displayed_link || null,
      source: 'serpapi_google_search'
    }))
  };
}

module.exports = { searchWeb };
