const { requestJSON } = require('./http');

const BASE = 'https://openlibrary.org/search.json';

async function searchBooks(options = {}) {
  const query = String(options.query || '').trim();
  if (!query) {
    return {
      enabled: true,
      provider: 'openlibrary',
      error: 'query is required',
      results: []
    };
  }

  const limit = Math.max(1, Math.min(Number(options.limit) || 10, 50));
  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));
  const lang = String(options.languageCode || 'en').slice(0, 2);

  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    offset: String(offset),
    lang,
    fields: 'key,title,author_name,first_publish_year,publisher,isbn,cover_i,edition_key'
  });

  const contact = process.env.OPENLIBRARY_CONTACT || 'contact@example.com';
  const userAgent = `One World Matrix/1.0 (Open Library discovery; ${contact})`;

  const data = await requestJSON(`${BASE}?${params.toString()}`, {
    timeout: 30000,
    headers: { 'User-Agent': userAgent }
  });

  const docs = Array.isArray(data.docs) ? data.docs : [];
  const total = Number(data.numFound || 0);

  return {
    enabled: true,
    provider: 'openlibrary',
    coverage: 'global_book_discovery',
    offset,
    limit,
    count: docs.length,
    total,
    hasMore: offset + docs.length < total,
    nextOffset: offset + docs.length < total ? offset + docs.length : null,
    results: docs.map((x) => ({
      id: x.key || (Array.isArray(x.edition_key) ? x.edition_key[0] : null),
      title: x.title || null,
      authors: Array.isArray(x.author_name) ? x.author_name : [],
      firstPublishYear: x.first_publish_year || null,
      publishers: Array.isArray(x.publisher) ? x.publisher.slice(0, 5) : [],
      isbn: Array.isArray(x.isbn) ? x.isbn.slice(0, 5) : [],
      coverUrl: x.cover_i ? `https://covers.openlibrary.org/b/id/${x.cover_i}-M.jpg` : null,
      url: x.key ? `https://openlibrary.org${x.key}` : null,
      source: 'Open Library'
    }))
  };
}

module.exports = { searchBooks };
