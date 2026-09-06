'use strict';

const { imageSearch } = require('../providers/wikimedia');

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(JSON.stringify(body));
}

async function imagesRoute(req, res) {
  if (req.method !== 'GET') return false;

  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  if (url.pathname !== '/api/images') return false;

  const q = String(url.searchParams.get('q') || '').trim();
  if (!q) return send(res, 400, { error: 'q is required' });

  function fallbackAsset(query) {
    const text = String(query || '').toLowerCase();
    const rules = [
      [/hotel|travel|flight|transport|visa|destination/, 'travel'],
      [/home|house|real estate|housing/, 'home'],
      [/job|work|finance|business|economy/, 'work'],
      [/university|education|school|course|scholarship|book|research/, 'education'],
      [/doctor|health|hospital|clinic|pharmacy|dental/, 'health'],
      [/security|emergency|safety|government/, 'safety'],
      [/food|shop|grocery|market|product/, 'food'],
      [/technology|phone|software|internet|communication/, 'technology'],
      [/family|community/, 'community'],
      [/music|movie|culture|entertainment/, 'entertainment'],
      [/environment|climate|nature/, 'environment']
    ];
    const key = rules.find(([re]) => re.test(text))?.[1] || 'global';
    return `/assets/l5/${key}.svg`;
  }

  try {
    const result = await imageSearch(q, 1);
    if (result?.image) return send(res, 200, result);
    return send(res, 200, { ...result, fallback: true, image: fallbackAsset(q) });
  } catch (error) {
    return send(res, 200, {
      provider: 'one_world_local_visual',
      query: q,
      count: 0,
      results: [],
      fallback: true,
      image: fallbackAsset(q),
      providerError: error.message
    });
  }
}

module.exports = { imagesRoute };
