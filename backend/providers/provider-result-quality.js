'use strict';

function text(v) {
  return String(v == null ? '' : v).trim();
}

function normalizeUrl(v) {
  const value = text(v);
  if (!value) return '';
  try {
    const u = new URL(value);
    u.hash = '';
    u.search = '';
    return u.toString().replace(/\/$/, '').toLowerCase();
  } catch {
    return value.toLowerCase().replace(/\/$/, '');
  }
}

function resultTitle(item) {
  return text(item.name || item.title || item.school || item.university || item.provider || item.company);
}

function resultUrl(item) {
  return item.url || item.website || item.link || item.sourceUrl || item.coverUrl || '';
}

function resultLocation(item) {
  return [item.address, item.city, item.country, typeof item.location === 'string' ? item.location : '']
    .map(text).filter(Boolean).join(', ');
}

function imageUrl(item) {
  return item.image || item.imageUrl || item.thumbnail || item.photo ||
    (Array.isArray(item.photos) && item.photos[0] && item.photos[0].url) ||
    item.coverUrl || '';
}

function canonicalKey(item) {
  const id = text(item.id || item.result_id || item.key || item.DOI || '');
  if (id) return `id:${id.toLowerCase()}`;
  const url = normalizeUrl(resultUrl(item));
  if (url) return `url:${url}`;
  return `name:${resultTitle(item).toLowerCase()}|loc:${resultLocation(item).toLowerCase()}`;
}

function score(item) {
  let s = 0;
  if (resultTitle(item)) s += 4;
  if (resultUrl(item)) s += 3;
  if (resultLocation(item)) s += 2;
  if (imageUrl(item)) s += 2;
  if (text(item.description || item.snippet || item.abstract)) s += 1;
  if (Number.isFinite(Number(item.distance))) s += Math.max(0, 3 - Math.min(3, Number(item.distance) / 10000));
  if (Number.isFinite(Number(item.rating))) s += Math.min(3, Number(item.rating) / 2);
  if (text(item.source || item.provider || item.datasource)) s += 1;
  return s;
}

function enrich(item, index) {
  const title = resultTitle(item) || `Result ${index + 1}`;
  const url = resultUrl(item);
  const image = imageUrl(item);
  return {
    ...item,
    title: item.title || title,
    name: item.name || title,
    canonicalKey: canonicalKey(item),
    qualityScore: Number(score(item).toFixed(2)),
    media: image ? { image } : null,
    sourceLink: url || null,
    displayLocation: resultLocation(item) || null
  };
}

function cleanResults(results, options = {}) {
  const list = Array.isArray(results) ? results : [];
  const seen = new Set();
  const rejected = { empty: 0, duplicate: 0 };
  const enriched = [];

  list.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object') { rejected.empty += 1; return; }
    const item = enrich(raw, index);
    const hasIdentity = Boolean(item.name || item.title || item.url || item.sourceLink || item.id);
    if (!hasIdentity) { rejected.empty += 1; return; }
    if (seen.has(item.canonicalKey)) { rejected.duplicate += 1; return; }
    seen.add(item.canonicalKey);
    enriched.push(item);
  });

  const beforeOrder = enriched.map(x => x.canonicalKey).join('|');
  enriched.sort((a, b) => b.qualityScore - a.qualityScore);
  const afterOrder = enriched.map(x => x.canonicalKey).join('|');
  const limit = Number(options.limit);
  const trimmed = Number.isFinite(limit) && limit > 0 ? enriched.slice(0, Math.floor(limit)) : enriched;
  return {
    results: trimmed,
    quality: {
      input: list.length,
      output: trimmed.length,
      duplicatesRemoved: rejected.duplicate,
      emptyRemoved: rejected.empty,
      reordered: beforeOrder !== afterOrder
    }
  };
}

function normalizeProviderResponse(response, options = {}) {
  if (!response || typeof response !== 'object') return response;
  const cleaned = cleanResults(response.results, options);
  return { ...response, ...cleaned, count: cleaned.results.length, quality: cleaned.quality };
}

module.exports = { canonicalKey, cleanResults, normalizeProviderResponse };
