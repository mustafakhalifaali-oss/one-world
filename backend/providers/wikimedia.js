'use strict';

const { requestJSON } = require('./http');

async function imageSearch(query, limit = 1) {
  const q = String(query || '').trim();
  if (!q) return { provider: 'wikimedia_commons', results: [], image: null };

  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: q,
    gsrlimit: String(Math.min(Math.max(Number(limit) || 1, 1), 3)),
    gsrnamespace: '6',
    prop: 'imageinfo',
    iiprop: 'url',
    iiurlwidth: '900',
    format: 'json',
    origin: '*'
  });

  const data = await requestJSON(
    `https://commons.wikimedia.org/w/api.php?${params}`,
    {
      timeout: 12000,
      headers: {
        'User-Agent': 'OneWorldTechnologies/0.1'
      }
    }
  );

  const pages = data?.query?.pages
    ? Object.values(data.query.pages)
    : [];

  const results = pages.map(page => {
    const info = Array.isArray(page.imageinfo)
      ? page.imageinfo[0]
      : null;
    if (!info) return null;
    return {
      title: String(page.title || '').replace(/^File:/, ''),
      url: info.thumburl || info.url || null,
      originalUrl: info.url || null,
      source: 'Wikimedia Commons'
    };
  }).filter(Boolean);

  return {
    provider: 'wikimedia_commons',
    query: q,
    count: results.length,
    results,
    image: results[0]?.url || null
  };
}

module.exports = { imageSearch };
