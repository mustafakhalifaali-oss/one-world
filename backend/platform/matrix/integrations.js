'use strict';

const fs = require('fs');
const path = require('path');

const cache = new Map();
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FX_CACHE_TTL_MS = 45 * 60 * 1000;
const inflight = new Map();
const mediaHits = new Map();
const flightHits = new Map();
const fxHits = new Map();
let amadeusToken = null;
let amadeusTokenExpiresAt = 0;

function cached(key, ttl, producer) {
  const now = Date.now();
  const current = cache.get(key);
  if (current && current.expiresAt > now) return Promise.resolve(current.value);
  if (inflight.has(key)) return inflight.get(key);
  const task = Promise.resolve().then(producer).then(value => {
    cache.set(key, { value, expiresAt: Date.now() + ttl });
    return value;
  }).finally(() => inflight.delete(key));
  inflight.set(key, task);
  return task;
}

function safeHttpsUrl(value) {
  try { const u = new URL(String(value || '')); return u.protocol === 'https:' ? u.href : ''; }
  catch (_) { return ''; }
}

function safeText(value, max = 180) {
  return String(value || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&#0*39;/g, "'").replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim().slice(0, max);
}

function enforceMediaLimit(ip) {
  const key = String(ip || 'unknown').slice(0, 80);
  const now = Date.now();
  const entry = mediaHits.get(key) || { start: now, count: 0 };
  if (now - entry.start > 60_000) { entry.start = now; entry.count = 0; }
  entry.count += 1;
  mediaHits.set(key, entry);
  if (mediaHits.size > 2000) {
    for (const [candidate, item] of mediaHits) if (now - item.start > 120_000) mediaHits.delete(candidate);
  }
  if (entry.count > 18) throw Object.assign(new Error('Image search rate limit reached. Please retry in a minute.'), { status: 429 });
}

function enforceFlightLimit(ip) {
  const key = String(ip || 'unknown').slice(0, 80);
  const now = Date.now();
  const entry = flightHits.get(key) || { start: now, count: 0 };
  if (now - entry.start > 60_000) { entry.start = now; entry.count = 0; }
  entry.count += 1;
  flightHits.set(key, entry);
  if (flightHits.size > 2000) {
    for (const [candidate, item] of flightHits) if (now - item.start > 120_000) flightHits.delete(candidate);
  }
  if (entry.count > 8) throw Object.assign(new Error('Flight-search rate limit reached. Please retry in a minute.'), { status: 429 });
}

function enforceFxLimit(ip) {
  const key = String(ip || 'unknown').slice(0, 80);
  const now = Date.now();
  const entry = fxHits.get(key) || { start: now, count: 0 };
  if (now - entry.start > 60_000) { entry.start = now; entry.count = 0; }
  entry.count += 1;
  fxHits.set(key, entry);
  if (fxHits.size > 2000) {
    for (const [candidate, item] of fxHits) if (now - item.start > 120_000) fxHits.delete(candidate);
  }
  if (entry.count > 30) throw Object.assign(new Error('Currency lookup rate limit reached. Please retry in a minute.'), { status: 429 });
}

async function fetchJson(url, headers = {}) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(12_000)
  });
  if (!response.ok) {
    const error = new Error(`External provider returned HTTP ${response.status}`);
    error.status = 502;
    throw error;
  }
  return response.json();
}

function mapUnsplashPhoto(photo) {
  const imageUrl = photo && photo.urls && photo.urls.regular;
  if (!imageUrl || !/^https:\/\/images\.unsplash\.com\//.test(imageUrl)) return null;
  const artistUrlRaw = safeHttpsUrl(photo.user && photo.user.links && photo.user.links.html);
  const sourceUrlRaw = safeHttpsUrl(photo.links && photo.links.html);
  const addReferral = value => {
    try { const u = new URL(value); u.searchParams.set('utm_source', 'one_world_matrix'); u.searchParams.set('utm_medium', 'referral'); return u.href; }
    catch (_) { return value; }
  };
  return {
    id: `unsplash:${photo.id}`, thumbnailUrl: imageUrl, imageUrl,
    alt: safeText(photo.alt_description || photo.description || 'One World Matrix visual', 240),
    artist: safeText(photo.user && photo.user.name, 100),
    artistUrl: artistUrlRaw ? addReferral(artistUrlRaw) : '',
    licenseName: 'Unsplash License', licenseUrl: 'https://unsplash.com/license',
    sourceName: 'Unsplash',
    sourceUrl: sourceUrlRaw ? addReferral(sourceUrlRaw) : 'https://unsplash.com/?utm_source=one_world_matrix&utm_medium=referral',
    attributionRequired: true
  };
}

async function searchUnsplash(query, limit) {
  const key = String(process.env.UNSPLASH_ACCESS_KEY || '').trim();
  if (!key) return null;
  const url = new URL('https://api.unsplash.com/search/photos');
  url.searchParams.set('query', query);
  url.searchParams.set('per_page', String(limit));
  url.searchParams.set('orientation', 'landscape');
  const result = await fetchJson(url, { Authorization: `Client-ID ${key}`, 'Accept-Version': 'v1' });
  const data = Array.isArray(result.results) ? result.results.map(mapUnsplashPhoto).filter(Boolean) : [];
  if (!data.length) return null;
  return { provider: 'unsplash', attribution: 'Photographs are hotlinked from Unsplash. Photographer and source credits are shown with each image.', data };
}

async function searchCommons(query, limit) {
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  url.searchParams.set('action', 'query');
  url.searchParams.set('format', 'json');
  url.searchParams.set('formatversion', '2');
  url.searchParams.set('generator', 'search');
  url.searchParams.set('gsrsearch', `filetype:bitmap ${query}`);
  url.searchParams.set('gsrnamespace', '6');
  url.searchParams.set('gsrlimit', String(limit));
  url.searchParams.set('prop', 'imageinfo');
  url.searchParams.set('iiprop', 'url|extmetadata');
  url.searchParams.set('iiurlwidth', '1100');
  const result = await fetchJson(url, {
    'User-Agent': 'OneWorldMatrix/1.0 (https://one-world-matrix-b37e9.containers.snapdeploy.app/; image discovery integration)',
    'Api-User-Agent': 'OneWorldMatrix/1.0'
  });
  const pages = Array.isArray(result.query && result.query.pages) ? result.query.pages : [];
  const data = pages.map(page => {
    const info = page.imageinfo && page.imageinfo[0];
    if (!info) return null;
    const meta = info.extmetadata || {};
    const licenseName = safeText(meta.LicenseShortName && meta.LicenseShortName.value, 100);
    const licenseUrl = safeHttpsUrl(safeText(meta.LicenseUrl && meta.LicenseUrl.value, 400));
    const thumb = safeHttpsUrl(info.thumburl || info.url);
    const imageUrl = safeHttpsUrl(info.url || thumb);
    const sourceUrl = safeHttpsUrl(info.descriptionurl) || `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title).replace(/%20/g, '_')}`;
    if (!thumb || !imageUrl || !licenseName || !licenseUrl) return null;
    const artist = safeText(meta.Artist && meta.Artist.value, 180) || 'Wikimedia Commons contributor';
    const description = safeText(meta.ImageDescription && meta.ImageDescription.value, 240) || safeText(page.title, 180);
    return {
      id: `commons:${page.pageid}`, thumbnailUrl: thumb, imageUrl, alt: description,
      artist, artistUrl: sourceUrl, licenseName, licenseUrl,
      sourceName: 'Wikimedia Commons', sourceUrl, attributionRequired: true
    };
  }).filter(Boolean);
  return { provider: 'wikimedia-commons', attribution: 'Images are retrieved from Wikimedia Commons. Each image includes its author, source page and license; verify license terms before any separate commercial reuse.', data };
}

async function searchImages(query, limit = 6, ip = 'unknown') {
  const clean = String(query || '').trim().replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').slice(0, 100);
  if (clean.length < 3) throw Object.assign(new Error('Provide at least three characters for image search.'), { status: 400 });
  const count = Math.min(Math.max(Number(limit) || 6, 1), 8);
  const cacheKey = `media:${clean.toLowerCase()}:${count}:${process.env.UNSPLASH_ACCESS_KEY ? 'unsplash' : 'commons'}`;
  const current = cache.get(cacheKey);
  if (current && current.expiresAt > Date.now()) return current.value;
  enforceMediaLimit(ip);
  return cached(cacheKey, CACHE_TTL_MS, async () => {
    if (process.env.UNSPLASH_ACCESS_KEY) {
      try {
        const unsplash = await searchUnsplash(clean, count);
        if (unsplash) return unsplash;
      } catch (error) {
        console.warn(JSON.stringify({ event: 'owm_unsplash_fallback', message: String(error.message || '').slice(0, 120) }));
      }
    }
    return searchCommons(clean, count);
  });
}

function loadCatalog() {
  const file = path.join(__dirname, 'extended-catalog.json');
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(value.domains) || value.domains.length !== 40) throw new Error('OWM_EXTENDED_CATALOG_INVALID');
  return value;
}

async function getFxRates(base, quotes, ip = 'unknown') {
  const baseCode = String(base || 'USD').toUpperCase();
  const quoteCodes = [...new Set(String(quotes || 'EUR,GBP,JPY,CNY,CAD,AUD,CHF').toUpperCase().split(',').map(x => x.trim()).filter(Boolean))];
  if (!/^[A-Z]{3}$/.test(baseCode) || !quoteCodes.length || quoteCodes.length > 10 || quoteCodes.some(x => !/^[A-Z]{3}$/.test(x))) {
    throw Object.assign(new Error('Use a valid ISO currency code and up to ten quote currencies.'), { status: 400 });
  }
  const filtered = quoteCodes.filter(x => x !== baseCode);
  if (!filtered.length) return { provider: 'Frankfurter', base: baseCode, date: new Date().toISOString().slice(0, 10), data: [] };
  const cacheKey = `fx:${baseCode}:${filtered.sort().join(',')}`;
  const current = cache.get(cacheKey);
  if (current && current.expiresAt > Date.now()) return current.value;
  enforceFxLimit(ip);
  return cached(cacheKey, FX_CACHE_TTL_MS, async () => {
    const url = new URL('https://api.frankfurter.dev/v2/rates');
    url.searchParams.set('base', baseCode);
    url.searchParams.set('quotes', filtered.join(','));
    const rows = await fetchJson(url);
    if (!Array.isArray(rows)) throw Object.assign(new Error('Unexpected currency provider response.'), { status: 502 });
    return {
      provider: 'Frankfurter',
      referenceOnly: true,
      note: 'Reference exchange rates only. Not a bank, cash-market, card, payment or guaranteed transaction rate.',
      date: rows[0] && rows[0].date || null,
      base: baseCode,
      data: rows.filter(row => row && row.base === baseCode && filtered.includes(row.quote) && Number.isFinite(Number(row.rate)))
        .map(row => ({ base: row.base, quote: row.quote, rate: Number(row.rate), date: row.date }))
    };
  });
}


async function getCurrencies() {
  return cached('fx-currencies:v2', 12 * 60 * 60 * 1000, async () => {
    const rows = await fetchJson('https://api.frankfurter.dev/v2/currencies');
    if (!Array.isArray(rows)) throw Object.assign(new Error('Unexpected currency catalogue response.'), { status: 502 });
    const data = rows.map(row => {
      if (typeof row === 'string') return { code: row.toUpperCase(), name: row.toUpperCase() };
      const code = String(row.iso_code || row.code || row.currency || '').toUpperCase();
      return { code, name: safeText(row.name || row.description || code, 100), symbol: safeText(row.symbol || '', 12) };
    }).filter(row => /^[A-Z]{3}$/.test(row.code)).sort((a,b) => a.code.localeCompare(b.code));
    return { provider: 'Frankfurter', referenceOnly: true, data };
  });
}

function validateFlightSearch(input = {}) {
  const origin = String(input.origin || input.originLocationCode || '').trim().toUpperCase();
  const destination = String(input.destination || input.destinationLocationCode || '').trim().toUpperCase();
  const departureDate = String(input.departureDate || '').trim();
  const returnDate = String(input.returnDate || '').trim();
  const adults = Number(input.adults || 1);
  const currencyCode = String(input.currencyCode || 'USD').trim().toUpperCase();
  const max = Math.min(Math.max(Number(input.max) || 8, 1), 20);
  const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) === value;
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination) || origin === destination) throw Object.assign(new Error('Use two different three-letter IATA airport/city codes.'), { status: 400 });
  if (!isDate(departureDate) || (returnDate && !isDate(returnDate))) throw Object.assign(new Error('Use valid dates in YYYY-MM-DD format.'), { status: 400 });
  if (returnDate && returnDate < departureDate) throw Object.assign(new Error('Return date must not precede departure date.'), { status: 400 });
  if (!Number.isInteger(adults) || adults < 1 || adults > 9) throw Object.assign(new Error('Adults must be from 1 to 9.'), { status: 400 });
  if (!/^[A-Z]{3}$/.test(currencyCode)) throw Object.assign(new Error('Currency must be a three-letter code.'), { status: 400 });
  return { origin, destination, departureDate, returnDate, adults, currencyCode, max };
}

async function getAmadeusAccessToken() {
  const clientId = String(process.env.AMADEUS_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.AMADEUS_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) return null;
  if (amadeusToken && amadeusTokenExpiresAt > Date.now() + 30_000) return amadeusToken;
  const env = String(process.env.AMADEUS_API_ENV || 'test').toLowerCase() === 'production' ? 'production' : 'test';
  const host = env === 'production' ? 'https://api.amadeus.com' : 'https://test.api.amadeus.com';
  const response = await fetch(`${host}/v1/security/oauth2/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
    signal: AbortSignal.timeout(12_000)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.access_token) {
    const error = new Error('Amadeus authorization failed. Check API credentials and environment.');
    error.status = response.status === 401 || response.status === 403 ? 502 : 503;
    throw error;
  }
  amadeusToken = payload.access_token;
  amadeusTokenExpiresAt = Date.now() + Math.max(60, Number(payload.expires_in) || 1799) * 1000;
  return amadeusToken;
}

async function searchFlights(input = {}, ip = 'unknown') {
  const params = validateFlightSearch(input);
  const clientId = String(process.env.AMADEUS_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.AMADEUS_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) return {
    provider: 'Amadeus', configured: false, searchOnly: true,
    message: 'Add AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET to the private server environment to enable flight-offer search.', data: []
  };
  const env = String(process.env.AMADEUS_API_ENV || 'test').toLowerCase() === 'production' ? 'production' : 'test';
  const host = env === 'production' ? 'https://api.amadeus.com' : 'https://test.api.amadeus.com';
  const cacheKey = `amadeus:${env}:${JSON.stringify(params)}`;
  const current = cache.get(cacheKey);
  if (current && current.expiresAt > Date.now()) return current.value;
  enforceFlightLimit(ip);
  return cached(cacheKey, 3 * 60 * 1000, async () => {
    const token = await getAmadeusAccessToken();
    const url = new URL(`${host}/v2/shopping/flight-offers`);
    url.searchParams.set('originLocationCode', params.origin);
    url.searchParams.set('destinationLocationCode', params.destination);
    url.searchParams.set('departureDate', params.departureDate);
    url.searchParams.set('adults', String(params.adults));
    url.searchParams.set('currencyCode', params.currencyCode);
    url.searchParams.set('max', String(params.max));
    if (params.returnDate) url.searchParams.set('returnDate', params.returnDate);
    const payload = await fetchJson(url, { Authorization: `Bearer ${token}` });
    const offers = Array.isArray(payload.data) ? payload.data : [];
    return {
      provider: 'Amadeus', environment: env, configured: true, searchOnly: true,
      note: 'Search results only. Ticket issuance, final price confirmation and payment require an authorized ticketing/consolidator flow.',
      dictionaries: payload.dictionaries || {},
      data: offers.map(offer => ({
        id: safeText(offer.id, 80),
        price: { total: safeText(offer.price && offer.price.total, 32), currency: safeText(offer.price && offer.price.currency, 3) },
        validatingAirlineCodes: Array.isArray(offer.validatingAirlineCodes) ? offer.validatingAirlineCodes.slice(0,5) : [],
        itineraries: (Array.isArray(offer.itineraries) ? offer.itineraries : []).map(itinerary => ({
          duration: safeText(itinerary.duration, 32),
          segments: (Array.isArray(itinerary.segments) ? itinerary.segments : []).map(segment => ({
            carrierCode: safeText(segment.carrierCode, 4), number: safeText(segment.number, 12),
            departure: { iataCode: safeText(segment.departure && segment.departure.iataCode, 3), at: safeText(segment.departure && segment.departure.at, 40) },
            arrival: { iataCode: safeText(segment.arrival && segment.arrival.iataCode, 3), at: safeText(segment.arrival && segment.arrival.at, 40) }
          }))
        }))
      }))
    };
  });
}

function integrationsInfo() {
  return [
    { id: 'wikimedia-commons', name: 'Wikimedia Commons', purpose: 'Search for category and page imagery with author and license metadata.', status: 'available', keyRequired: false, attributionRequired: true },
    { id: 'frankfurter', name: 'Frankfurter', purpose: 'Reference exchange rates for informational conversion only.', status: 'available', keyRequired: false, attributionRequired: false },
    { id: 'unsplash', name: 'Unsplash API', purpose: 'Optional premium-quality photo search when an approved API key is configured.', status: process.env.UNSPLASH_ACCESS_KEY ? 'configured' : 'requires_api_key', keyRequired: true, attributionRequired: true },
    { id: 'amadeus-flights', name: 'Amadeus Flight Offers Search', purpose: 'Flight search only; API credentials and separate ticketing/consolidator arrangements are needed for ticket issuance.', status: process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET ? 'configured' : 'requires_api_key', keyRequired: true, attributionRequired: false },
    { id: 'payments', name: 'Licensed payment provider', purpose: 'Payment processing; provider account, merchant onboarding and country coverage are required.', status: 'not_configured', keyRequired: true },
    { id: 'maps', name: 'Maps and geocoding', purpose: 'Production maps require a provider/service plan, attribution and usage controls.', status: 'planned', keyRequired: true }
  ];
}

module.exports = { getCatalog: loadCatalog, searchImages, getFxRates, getCurrencies, searchFlights, validateFlightSearch, integrationsInfo, _safeText: safeText };
