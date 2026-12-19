'use strict';

const crypto = require('crypto');
const catalogIndex = require('../providers/global-catalog');

const PROVIDERS = Object.freeze([
  { id: 'frankfurter', name: 'Frankfurter', category: 'finance-data', capability: 'REFERENCE_FX', env: [], scope: 'Indicative reference exchange rates', note: 'Not a bank quote, card rate, cash rate or payment execution.' },
  { id: 'wikimedia', name: 'Wikimedia Commons', category: 'media', capability: 'LICENSED_MEDIA_DISCOVERY', env: [], scope: 'Image discovery with license and attribution metadata', note: 'Display creator, source and license attribution.' },
  { id: 'worldbank', name: 'World Bank Data', category: 'official-data', capability: 'MACROECONOMIC_DATA', env: [], scope: 'Global indicators and official country datasets', note: 'Data only; not a financial product.' },
  { id: 'who_health_topics', name: 'WHO Health Topics', category: 'health-information', capability: 'PUBLIC_HEALTH_INFORMATION', env: [], scope: 'Public health topics and information', note: 'Information discovery only; not diagnosis, treatment or clinician verification.' },
  { id: 'who_emergencies', name: 'WHO Emergencies', category: 'safety-information', capability: 'PUBLIC_EMERGENCY_INFORMATION', env: [], scope: 'Public emergency and crisis information', note: 'Information source; not emergency dispatch.' },
  { id: 'unesco_uis', name: 'UNESCO UIS', category: 'education-data', capability: 'EDUCATION_STATISTICS', env: [], scope: 'Education statistics and indicators', note: 'Statistics, not admissions or scholarship decisions.' },
  { id: 'crossref', name: 'Crossref', category: 'research', capability: 'SCHOLARLY_METADATA', env: [], optionalEnv: ['CROSSREF_MAILTO'], scope: 'Research metadata and DOI discovery', note: 'Metadata only; CROSSREF_MAILTO is recommended for polite API use.' },
  { id: 'openlibrary', name: 'Open Library', category: 'books', capability: 'BOOK_METADATA', env: [], scope: 'Book metadata discovery', note: 'Respect public API rate limits; do not use as a high-volume commercial database backend.' },
  { id: 'open_meteo', name: 'Open-Meteo', category: 'weather', capability: 'WEATHER_DATA', env: ['OPEN_METEO_API_KEY', 'OPEN_METEO_BASE_URL'], scope: 'Weather forecast data', note: 'Commercial use requires a subscription and customer API endpoint; free service is for evaluation/non-commercial use.' },
  { id: 'geoapify', name: 'Geoapify', category: 'places', capability: 'PLACES_DISCOVERY', env: ['GEOAPIFY_API_KEY'], scope: 'Place and business discovery', note: 'Not proof of provider licensing or service availability.' },
  { id: 'serpapi', name: 'SerpApi', category: 'search', capability: 'WEB_DISCOVERY', env: ['SERPAPI_KEY'], scope: 'Search result discovery', note: 'Discovery only; search results do not create a booking, order or verified listing.' },
  { id: 'scholarshipapi', name: 'Scholarship API', category: 'education', capability: 'SCHOLARSHIP_DISCOVERY', env: ['SCHOLARSHIP_API_KEY'], scope: 'Scholarship discovery', note: 'Review coverage, data rights and commercial terms before production.' },
  { id: 'maptiler', name: 'MapTiler', category: 'maps', capability: 'MAPS_GEOCODING', env: ['MAPTILER_API_KEY'], envAlternatives: [['MAPTILER_API_KEY', 'OWM_GEOCODING_API_KEY']], scope: 'Maps, geocoding and location search', note: 'Restrict keys by allowed origins and API usage; keep server credentials private.' },
  { id: 'openalex', name: 'OpenAlex', category: 'research', capability: 'RESEARCH_DISCOVERY', env: ['OPENALEX_API_KEY'], optionalEnv: ['OPENALEX_MAILTO'], scope: 'Scholarly works, authors and institutions', note: 'A verified API key is required for production requests; store it server-side and monitor usage budget.' },
  { id: 'eurostat', name: 'Eurostat', category: 'official-data', capability: 'EU_STATISTICS', env: [], scope: 'Official European statistical datasets', note: 'Public API; datasets are updated as the source releases new data.' },
  { id: 'adzuna', name: 'Adzuna', category: 'jobs', capability: 'JOB_SEARCH', env: ['ADZUNA_APP_ID', 'ADZUNA_APP_KEY'], approvalEnv: 'ADZUNA_COMMERCIAL_AGREEMENT_CONFIRMED', scope: 'Job advertisement search', note: 'Commercial use requires the applicable written agreement; not a job application/ATS workflow by itself.' },
  { id: 'amadeus', name: 'Amadeus', category: 'travel', capability: 'FLIGHT_OFFERS_SEARCH', env: ['AMADEUS_CLIENT_ID', 'AMADEUS_CLIENT_SECRET'], scope: 'Flight offer search', note: 'Existing OWM adapter is search-only; ticket issuance can require an approved consolidator and market clearance.' },
  { id: 'duffel', name: 'Duffel', category: 'travel', capability: 'FLIGHT_OFFERS_SEARCH_AND_ORDER_API', env: ['DUFFEL_ACCESS_TOKEN'], scope: 'Flight offers and airline order APIs', note: 'Wave 02 exposes offer search only; order creation/payment remains a separate controlled workflow.' },
  { id: 'stripe', name: 'Stripe Connect', category: 'payments', capability: 'PAYMENTS_AND_MARKETPLACE_PAYOUTS', env: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'], optionalEnv: ['STRIPE_SUCCESS_URL', 'STRIPE_CANCEL_URL'], scope: 'Existing Checkout and webhook flow', note: 'Seller onboarding, country eligibility, KYC, webhook events and platform terms must be completed before live payouts.' },
  { id: 'adyen', name: 'Adyen for Platforms', category: 'payments', capability: 'MARKETPLACE_PAYMENTS', env: ['ADYEN_API_KEY', 'ADYEN_MERCHANT_ACCOUNT', 'ADYEN_BALANCE_PLATFORM_ID'], scope: 'Alternative platform payment provider', note: 'Requires commercial approval, platform configuration and seller verification.' },
  { id: 'persona', name: 'Persona', category: 'identity', capability: 'IDENTITY_VERIFICATION', env: ['PERSONA_API_KEY', 'PERSONA_INQUIRY_TEMPLATE_ID', 'PERSONA_WEBHOOK_SECRET'], scope: 'Hosted/embedded identity inquiry and webhook results', note: 'Verification decisions must be bound to a user and processed through signature-verified webhooks.' },
  { id: 'veriff', name: 'Veriff', category: 'identity', capability: 'IDENTITY_VERIFICATION', env: ['VERIFF_API_KEY', 'VERIFF_SHARED_SECRET'], scope: 'Identity verification sessions and decision webhooks', note: 'Webhook signature validation, session binding and retention policy are required.' },
  { id: 'twilio_verify', name: 'Twilio Verify', category: 'messaging', capability: 'PHONE_AND_CHANNEL_VERIFICATION', env: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_VERIFY_SERVICE_SID'], scope: 'SMS, voice, email, WhatsApp and other Verify channels where enabled', note: 'Consent, E.164 normalization, abuse controls and delivery callbacks are required.' },
  { id: 'shippo', name: 'Shippo', category: 'logistics', capability: 'SHIPPING_RATES_LABELS_TRACKING', env: ['SHIPPO_API_TOKEN'], scope: 'Shipment rates, labels, tracking and returns', note: 'Carrier accounts, shipment data, customs forms and webhook handling may be required.' },
  { id: 'openai', name: 'OpenAI API', category: 'ai', capability: 'AI_RESPONSES', env: ['OPENAI_API_KEY'], optionalEnv: ['OWM_AI_MODEL'], scope: 'Server-side AI assistance', note: 'Use a dedicated project key, server-side secrets, spend limits and user permission-aware data retrieval.' },
  { id: 'google_places', name: 'Google Places API (New)', category: 'places', capability: 'PLACES_SEARCH_AUTOCOMPLETE_DETAILS', env: ['GOOGLE_MAPS_API_KEY'], scope: 'Place search, autocomplete and details', note: 'Requires Cloud billing and a restricted key. EEA content display rules must be reviewed when using non-Google maps.' },
  { id: 'nppes', name: 'CMS NPPES NPI Registry', category: 'health-directory', capability: 'US_PROVIDER_DIRECTORY', env: [], scope: 'US National Provider Identifier public registry', note: 'An NPI does not establish that a clinician is licensed or credentialed.' },
  { id: 'greenhouse', name: 'Greenhouse Job Board API', category: 'jobs', capability: 'EMPLOYER_JOB_BOARD', env: [], optionalEnv: ['GREENHOUSE_BOARD_TOKEN'], scope: 'Public job board feed for a specific employer', note: 'Not a global job aggregation API; application submission has separate authentication.' },
  { id: 'unsplash', name: 'Unsplash API', category: 'media', capability: 'PHOTO_DISCOVERY', env: ['UNSPLASH_ACCESS_KEY'], scope: 'Photo discovery', note: 'Use API-returned image URLs and retain required Unsplash and photographer attribution.' }
]);

const EXTENSION_TYPES = 487;
const EXTENSION_DOMAINS = 40;
const outboundRateWindows = new Map();
const globalOutboundRateWindows = new Map();
const OUTBOUND_INTEGRATION_PATHS = new Set([
  '/api/owm/integrations/maps/geocode',
  '/api/owm/integrations/jobs/search',
  '/api/owm/integrations/research/search',
  '/api/owm/integrations/europe/statistics',
  '/api/owm/integrations/health/nppes/search',
  '/api/owm/integrations/flights/search'
]);

function hasValue(name) {
  return Boolean(String(process.env[name] || '').trim());
}

function providerProjection(provider) {
  const requiredEnv = provider.env || [];
  const alternatives = provider.envAlternatives || [];
  const missingEnv = requiredEnv.filter(name => {
    const group = alternatives.find(names => names.includes(name));
    return group ? !group.some(hasValue) : !hasValue(name);
  });
  const approvalRequired = Boolean(provider.approvalEnv && process.env[provider.approvalEnv] !== 'true');
  const configured = missingEnv.length === 0;
  let configurationState = 'CREDENTIALS_CONFIGURED_NOT_VERIFIED';
  if (!requiredEnv.length) configurationState = 'NO_CREDENTIAL_REQUIRED_NOT_VERIFIED';
  if (missingEnv.length) configurationState = 'MISSING_CREDENTIALS';
  if (approvalRequired) configurationState = 'COMMERCIAL_APPROVAL_REQUIRED';
  return {
    id: provider.id,
    name: provider.name,
    category: provider.category,
    capability: provider.capability,
    scope: provider.scope,
    requiredEnv,
    missingEnv,
    optionalEnv: provider.optionalEnv || [],
    configured,
    requiresCredentials: requiredEnv.length > 0,
    approvalRequired,
    approvalEnv: provider.approvalEnv || null,
    configurationState,
    note: provider.note,
    liveVerified: false,
    liveExecutionEnabled: false
  };
}

function allProviderReadiness() {
  return PROVIDERS.map(providerProjection);
}

function send(res, status, data) {
  if (res.writableEnded) return;
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(data));
}

function cleanText(value, max = 180) {
  return String(value == null ? '' : value).trim().replace(/[\u0000-\u001F\u007F]/g, '').slice(0, max);
}

function requiredProvider(id) {
  const p = PROVIDERS.find(row => row.id === id);
  if (!p) throw Object.assign(new Error('Unknown integration'), { status: 404, code: 'INTEGRATION_NOT_FOUND' });
  const result = providerProjection(p);
  if (!result.configured) throw Object.assign(new Error('Integration credentials are not configured.'), { status: 503, code: 'INTEGRATION_NOT_CONFIGURED', details: { missingEnv: result.missingEnv } });
  if (result.approvalRequired) throw Object.assign(new Error('Required commercial agreement has not been confirmed.'), { status: 403, code: 'COMMERCIAL_APPROVAL_REQUIRED', details: { approvalEnv: result.approvalEnv } });
  return result;
}

async function readJsonBody(req, maxBytes = 16384) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    req.on('data', chunk => {
      if (settled) return;
      size += chunk.length;
      if (size > maxBytes) {
        settled = true;
        const error = Object.assign(new Error('Request payload too large.'), { status: 413, code: 'PAYLOAD_TOO_LARGE' });
        reject(error);
        req.destroy();
        return;
      }
      chunks.push(Buffer.from(chunk));
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch { reject(Object.assign(new Error('Invalid JSON body.'), { status: 400, code: 'INVALID_JSON' })); }
    });
    req.on('error', error => {
      if (!settled) {
        settled = true;
        reject(error);
      }
    });
  });
}

async function fetchJson(url, options = {}, timeoutMs = 10000) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      Accept: 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; }
  catch { throw Object.assign(new Error('Provider returned an invalid response.'), { status: 502, code: 'PROVIDER_INVALID_RESPONSE' }); }
  if (!response.ok) {
    throw Object.assign(new Error('External provider request failed.'), {
      status: response.status === 429 ? 503 : 502,
      code: response.status === 429 ? 'PROVIDER_RATE_LIMITED' : 'PROVIDER_REQUEST_FAILED',
      providerStatus: response.status
    });
  }
  return data;
}

function summaryPayload() {
  const rows = catalogIndex.READINESS_ROWS;
  const verification = {};
  const operation = {};
  for (const row of rows) {
    const v = row.verificationState || 'UNKNOWN';
    const s = row.operationalStage || 'UNKNOWN';
    verification[v] = (verification[v] || 0) + 1;
    operation[s] = (operation[s] || 0) + 1;
  }
  const providers = allProviderReadiness();
  const configured = providers.filter(row => row.requiresCredentials && row.configured && !row.approvalRequired).length;
  return {
    platform: 'One World Matrix',
    catalog: {
      canonicalServices: catalogIndex.CANONICAL_SERVICE_COUNT,
      version: catalogIndex.CATALOG_VERSION,
      schema: catalogIndex.CATALOG_SCHEMA,
      historicalV11Count: 285,
      extensionServiceTypes: EXTENSION_TYPES,
      extensionDomains: EXTENSION_DOMAINS,
      extensionIsTaxonomyNotListings: true
    },
    serviceReadiness: {
      total: rows.length,
      operationalStages: operation,
      verificationStates: verification,
      verifiedLive: verification.VERIFIED_LIVE || 0,
      reviewRequired: rows.filter(row => row.reviewRequired === true).length
    },
    integrations: {
      totalProviders: providers.length,
      credentialsConfigured: configured,
      missingCredentials: providers.filter(row => row.configurationState === 'MISSING_CREDENTIALS').length,
      commercialApprovalRequired: providers.filter(row => row.approvalRequired).length,
      liveVerified: providers.filter(row => row.liveVerified).length
    },
    builtAt: new Date().toISOString()
  };
}

function allowOutboundIntegrationRequest(req, pathname) {
  const now = Date.now();
  const client = req.socket && req.socket.remoteAddress ? req.socket.remoteAddress : 'unknown';
  const key = `${client}|${pathname}`;
  const globalKey = pathname;
  let slot = outboundRateWindows.get(key);
  if (!slot || now >= slot.resetAt) {
    slot = { count: 0, resetAt: now + 60_000 };
    outboundRateWindows.set(key, slot);
  }
  let globalSlot = globalOutboundRateWindows.get(globalKey);
  if (!globalSlot || now >= globalSlot.resetAt) {
    globalSlot = { count: 0, resetAt: now + 60_000 };
    globalOutboundRateWindows.set(globalKey, globalSlot);
  }
  slot.count += 1;
  globalSlot.count += 1;
  if (outboundRateWindows.size > 4000) {
    for (const [id, value] of outboundRateWindows) {
      if (value.resetAt <= now) outboundRateWindows.delete(id);
    }
  }
  const retryAfter = Math.max(1, Math.ceil((Math.min(slot.resetAt, globalSlot.resetAt) - now) / 1000));
  return { allowed: slot.count <= 12 && globalSlot.count <= 120, retryAfter };
}

function operationsAccessAllowed(req) {
  const expected = String(process.env.OWM_OPERATIONS_ACCESS_TOKEN || '');
  const supplied = String(req.headers['x-owm-operations-token'] || '');
  if (!expected || !supplied) return false;
  const expectedBuffer = Buffer.from(expected, 'utf8');
  const suppliedBuffer = Buffer.from(supplied, 'utf8');
  return expectedBuffer.length === suppliedBuffer.length && crypto.timingSafeEqual(expectedBuffer, suppliedBuffer);
}

function safeMapFeatures(data) {
  const features = Array.isArray(data.features) ? data.features : [];
  return features.slice(0, 10).map(item => ({
    id: item.id || null,
    name: item.text || item.place_name || null,
    placeName: item.place_name || null,
    placeType: item.place_type || [],
    coordinates: Array.isArray(item.center) ? item.center : null,
    context: Array.isArray(item.context) ? item.context.map(c => ({ id: c.id || null, text: c.text || null, shortCode: c.short_code || null })) : []
  }));
}

async function mapGeocode(url, res) {
  const q = cleanText(url.searchParams.get('q'), 180);
  if (q.length < 2) return send(res, 400, { error: 'QUERY_REQUIRED', message: 'Enter at least two characters.' });
  requiredProvider('maptiler');
  const apiKey = process.env.MAPTILER_API_KEY || process.env.OWM_GEOCODING_API_KEY;
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 5), 1), 10);
  const language = /^[a-z]{2}(-[A-Z]{2})?$/.test(url.searchParams.get('language') || 'en') ? (url.searchParams.get('language') || 'en') : 'en';
  const target = new URL(`https://api.maptiler.com/geocoding/${encodeURIComponent(q)}.json`);
  target.searchParams.set('key', apiKey);
  target.searchParams.set('limit', String(limit));
  target.searchParams.set('language', language);
  const data = await fetchJson(target, {}, 9000);
  return send(res, 200, {
    provider: 'MapTiler',
    capability: 'LIVE_GEOCODING',
    query: q,
    attribution: '© MapTiler © OpenStreetMap contributors',
    results: safeMapFeatures(data),
    count: Array.isArray(data.features) ? data.features.length : 0,
    disclaimer: 'Geocoding results are not proof of a provider address or business licence.'
  });
}

async function jobsSearch(url, res) {
  const q = cleanText(url.searchParams.get('q'), 120);
  if (q.length < 2) return send(res, 400, { error: 'QUERY_REQUIRED', message: 'Enter a job title or skill.' });
  const provider = requiredProvider('adzuna');
  const country = String(url.searchParams.get('country') || 'us').toLowerCase();
  if (!/^[a-z]{2}$/.test(country)) return send(res, 400, { error: 'INVALID_COUNTRY_CODE' });
  const target = new URL(`https://api.adzuna.com/v1/api/jobs/${country}/search/1`);
  target.searchParams.set('app_id', process.env.ADZUNA_APP_ID);
  target.searchParams.set('app_key', process.env.ADZUNA_APP_KEY);
  target.searchParams.set('results_per_page', String(Math.min(Math.max(Number(url.searchParams.get('limit') || 10), 1), 25)));
  target.searchParams.set('what', q);
  const where = cleanText(url.searchParams.get('where'), 100);
  if (where) target.searchParams.set('where', where);
  const data = await fetchJson(target, {}, 10000);
  const results = Array.isArray(data.results) ? data.results.slice(0, 25).map(item => ({
    id: item.id || null,
    title: item.title || null,
    company: item.company?.display_name || null,
    location: item.location?.display_name || null,
    description: item.description || null,
    url: item.redirect_url || null,
    createdAt: item.created || null,
    salary: Number.isFinite(Number(item.salary_min)) || Number.isFinite(Number(item.salary_max))
      ? { min: Number.isFinite(Number(item.salary_min)) ? Number(item.salary_min) : null, max: Number.isFinite(Number(item.salary_max)) ? Number(item.salary_max) : null, currency: item.salary_currency || null }
      : null
  })) : [];
  return send(res, 200, {
    provider: 'Adzuna',
    capability: 'LIVE_JOB_AD_SEARCH',
    country,
    query: q,
    count: results.length,
    totalAvailable: Number(data.count || 0),
    results,
    disclaimer: 'Job advertisements are sourced from third parties. Availability and application instructions must be confirmed with the employer. Commercial use must be covered by your written agreement with the provider.'
  });
}

async function researchSearch(url, res) {
  requiredProvider('openalex');
  const q = cleanText(url.searchParams.get('q'), 180);
  if (q.length < 2) return send(res, 400, { error: 'QUERY_REQUIRED', message: 'Enter a research topic, title, author or DOI.' });
  const target = new URL('https://api.openalex.org/works');
  target.searchParams.set('search', q);
  target.searchParams.set('per-page', String(Math.min(Math.max(Number(url.searchParams.get('limit') || 10), 1), 25)));
  if (process.env.OPENALEX_API_KEY) target.searchParams.set('api_key', process.env.OPENALEX_API_KEY);
  if (process.env.OPENALEX_MAILTO) target.searchParams.set('mailto', process.env.OPENALEX_MAILTO);
  const data = await fetchJson(target, {}, 12000);
  const results = Array.isArray(data.results) ? data.results.map(row => ({
    id: row.id || null,
    doi: row.doi || null,
    title: row.title || null,
    publicationYear: row.publication_year || null,
    type: row.type || null,
    citedByCount: Number(row.cited_by_count || 0),
    landingPageUrl: row.primary_location?.landing_page_url || row.doi || null,
    source: row.primary_location?.source?.display_name || null,
    authors: Array.isArray(row.authorships) ? row.authorships.slice(0, 5).map(a => a.author?.display_name).filter(Boolean) : []
  })) : [];
  return send(res, 200, {
    provider: 'OpenAlex',
    capability: 'LIVE_RESEARCH_DISCOVERY',
    query: q,
    count: results.length,
    results,
    disclaimer: 'Bibliographic discovery only. Check the publisher or repository for access and licensing.'
  });
}

async function europeStatistics(url, res) {
  const dataset = String(url.searchParams.get('dataset') || 'nama_10_gdp');
  if (!/^[A-Za-z0-9_]{2,64}$/.test(dataset)) return send(res, 400, { error: 'INVALID_DATASET_CODE' });
  const target = new URL(`https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/${encodeURIComponent(dataset)}`);
  target.searchParams.set('lang', 'en');
  const geo = String(url.searchParams.get('geo') || 'EU27_2020');
  if (!/^[A-Z0-9_]{2,32}$/.test(geo)) return send(res, 400, { error: 'INVALID_GEO_CODE' });
  target.searchParams.set('geo', geo);
  const time = String(url.searchParams.get('time') || '');
  if (time && !/^[0-9]{4}(-[A-Z0-9]+)?$/.test(time)) return send(res, 400, { error: 'INVALID_TIME_FILTER' });
  if (time) target.searchParams.set('time', time);
  const data = await fetchJson(target, {}, 12000);
  return send(res, 200, {
    provider: 'Eurostat',
    capability: 'LIVE_OFFICIAL_STATISTICS',
    dataset,
    geo,
    data,
    source: 'https://ec.europa.eu/eurostat/',
    note: 'Official statistics; check dataset dimensions, units and revision status before interpreting values.'
  });
}

async function nppesSearch(url, res) {
  const firstName = cleanText(url.searchParams.get('firstName'), 60);
  const lastName = cleanText(url.searchParams.get('lastName'), 60);
  const organization = cleanText(url.searchParams.get('organization'), 100);
  const city = cleanText(url.searchParams.get('city'), 80);
  const state = String(url.searchParams.get('state') || '').trim().toUpperCase();
  if (!firstName && !lastName && !organization && !city) {
    return send(res, 400, { error: 'SEARCH_CRITERIA_REQUIRED', message: 'Enter a provider name, organization or city.' });
  }
  if (state && !/^[A-Z]{2}$/.test(state)) return send(res, 400, { error: 'INVALID_STATE_CODE' });
  const target = new URL('https://npiregistry.cms.hhs.gov/api/');
  target.searchParams.set('version', '2.1');
  target.searchParams.set('limit', String(Math.min(Math.max(Number(url.searchParams.get('limit') || 10), 1), 20)));
  if (firstName) target.searchParams.set('first_name', firstName);
  if (lastName) target.searchParams.set('last_name', lastName);
  if (organization) target.searchParams.set('organization_name', organization);
  if (city) target.searchParams.set('city', city);
  if (state) target.searchParams.set('state', state);
  const data = await fetchJson(target, {}, 12000);
  const results = Array.isArray(data.results) ? data.results.map(row => {
    const basic = row.basic || {};
    const address = (row.addresses || []).find(item => item.address_purpose === 'LOCATION') || (row.addresses || [])[0] || {};
    return {
      npi: row.number || null,
      enumerationType: row.enumeration_type || null,
      name: [basic.first_name, basic.middle_name, basic.last_name].filter(Boolean).join(' ') || basic.organization_name || null,
      organization: basic.organization_name || null,
      credential: basic.credential || null,
      address: {
        city: address.city || null,
        state: address.state || null,
        postalCode: address.postal_code || null,
        countryCode: address.country_code || null
      },
      taxonomies: Array.isArray(row.taxonomies) ? row.taxonomies.slice(0, 5).map(item => ({
        code: item.code || null,
        description: item.desc || null,
        state: item.state || null,
        license: item.license || null,
        primary: Boolean(item.primary)
      })) : []
    };
  }) : [];
  return send(res, 200, {
    provider: 'CMS NPPES NPI Registry',
    capability: 'LIVE_US_PROVIDER_DIRECTORY_SEARCH',
    count: results.length,
    results,
    disclaimer: 'NPI directory results are identity-directory data only. An NPI or taxonomy record does not establish current professional licensure, good standing, insurance eligibility or service availability. Verify credentials with the relevant state licensing authority.'
  });
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

async function duffelFlightSearch(req, res) {
  requiredProvider('duffel');
  const body = await readJsonBody(req);
  const origin = String(body.origin || '').trim().toUpperCase();
  const destination = String(body.destination || '').trim().toUpperCase();
  const departureDate = String(body.departureDate || '');
  const returnDate = String(body.returnDate || '');
  const passengerCount = Math.min(Math.max(Number(body.passengers || 1), 1), 9);
  const cabinClass = String(body.cabinClass || 'economy').toLowerCase();
  if (!/^[A-Z]{3}$/.test(origin) || !/^[A-Z]{3}$/.test(destination) || origin === destination) {
    return send(res, 400, { error: 'INVALID_AIRPORT_CODES', message: 'Use distinct three-letter airport or city codes.' });
  }
  if (!validDate(departureDate) || (returnDate && !validDate(returnDate)) || (returnDate && returnDate < departureDate)) {
    return send(res, 400, { error: 'INVALID_TRAVEL_DATES' });
  }
  if (!['economy', 'premium_economy', 'business', 'first'].includes(cabinClass)) {
    return send(res, 400, { error: 'INVALID_CABIN_CLASS' });
  }
  const slices = [{ origin, destination, departure_date: departureDate }];
  if (returnDate) slices.push({ origin: destination, destination: origin, departure_date: returnDate });
  const target = new URL('https://api.duffel.com/air/offer_requests');
  target.searchParams.set('return_offers', 'true');
  target.searchParams.set('supplier_timeout', '10000');
  const data = await fetchJson(target, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.DUFFEL_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      'Duffel-Version': 'v2'
    },
    body: JSON.stringify({
      data: {
        slices,
        passengers: Array.from({ length: passengerCount }, () => ({ type: 'adult' })),
        cabin_class: cabinClass
      }
    })
  }, 12000);
  const request = data.data || {};
  const offers = Array.isArray(request.offers) ? request.offers.slice(0, 50).map(offer => ({
    id: offer.id || null,
    totalAmount: offer.total_amount || null,
    totalCurrency: offer.total_currency || null,
    expiresAt: offer.expires_at || null,
    owner: offer.owner?.name || null,
    slices: Array.isArray(offer.slices) ? offer.slices.map(slice => ({
      duration: slice.duration || null,
      segments: Array.isArray(slice.segments) ? slice.segments.map(segment => ({
        origin: segment.origin?.iata_code || segment.origin?.name || null,
        destination: segment.destination?.iata_code || segment.destination?.name || null,
        departingAt: segment.departing_at || null,
        arrivingAt: segment.arriving_at || null,
        carrier: segment.operating_carrier?.name || segment.marketing_carrier?.name || null,
        flightNumber: segment.operating_carrier_flight_number || null
      })) : []
    })) : []
  })) : [];
  return send(res, 200, {
    provider: 'Duffel',
    capability: 'LIVE_FLIGHT_OFFER_SEARCH',
    liveMode: request.live_mode === true,
    offerRequestId: request.id || null,
    count: offers.length,
    offers,
    disclaimer: 'Search results only. This endpoint does not create a booking, issue a ticket or charge a payment method.'
  });
}

async function operationsCenterRoute(req, res) {
  if (!req.url) return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const pathname = url.pathname;
  const protectedOperationsPath = pathname.startsWith('/api/owm/operations/') || pathname.startsWith('/api/owm/integrations/');
  if (protectedOperationsPath && !operationsAccessAllowed(req)) {
    const configured = Boolean(String(process.env.OWM_OPERATIONS_ACCESS_TOKEN || ''));
    return send(res, configured ? 401 : 503, {
      error: configured ? 'OPERATIONS_ACCESS_DENIED' : 'OPERATIONS_ACCESS_NOT_CONFIGURED',
      message: configured
        ? 'A valid Operations Center access token is required.'
        : 'The Operations Center access token is not configured on this server.'
    });
  }
  if (OUTBOUND_INTEGRATION_PATHS.has(pathname)) {
    const limit = allowOutboundIntegrationRequest(req, pathname);
    if (!limit.allowed) {
      res.writeHead(429, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': String(limit.retryAfter) });
      res.end(JSON.stringify({ error: 'INTEGRATION_RATE_LIMITED', message: 'Please wait before sending another request to this provider.' }));
      return true;
    }
  }
  try {
    if (req.method === 'GET' && pathname === '/api/owm/operations/summary') {
      return send(res, 200, summaryPayload());
    }
    if (req.method === 'GET' && pathname === '/api/owm/integrations/registry') {
      return send(res, 200, {
        count: PROVIDERS.length,
        providers: PROVIDERS.map(provider => ({
          id: provider.id,
          name: provider.name,
          category: provider.category,
          capability: provider.capability,
          scope: provider.scope,
          requiredEnv: provider.env || [],
          optionalEnv: provider.optionalEnv || [],
          approvalRequired: Boolean(provider.approvalEnv),
          note: provider.note
        }))
      });
    }
    if (req.method === 'GET' && pathname === '/api/owm/integrations/readiness') {
      const providers = allProviderReadiness();
      const counts = {};
      for (const provider of providers) counts[provider.configurationState] = (counts[provider.configurationState] || 0) + 1;
      return send(res, 200, { count: providers.length, counts, providers });
    }
    if (req.method === 'GET' && pathname === '/api/owm/integrations/maps/geocode') return await mapGeocode(url, res);
    if (req.method === 'GET' && pathname === '/api/owm/integrations/jobs/search') return await jobsSearch(url, res);
    if (req.method === 'GET' && pathname === '/api/owm/integrations/research/search') return await researchSearch(url, res);
    if (req.method === 'GET' && pathname === '/api/owm/integrations/europe/statistics') return await europeStatistics(url, res);
    if (req.method === 'GET' && pathname === '/api/owm/integrations/health/nppes/search') return await nppesSearch(url, res);
    if (req.method === 'POST' && pathname === '/api/owm/integrations/flights/search') return await duffelFlightSearch(req, res);
    return false;
  } catch (error) {
    const status = Number(error.status) || 502;
    const payload = {
      error: error.code || 'INTEGRATION_REQUEST_FAILED',
      message: status === 503 || status === 403 ? error.message : 'The external integration could not complete this request.',
      providerStatus: error.providerStatus || null
    };
    if (error.details) payload.details = error.details;
    return send(res, status, payload);
  }
}

module.exports = {
  operationsCenterRoute,
  allProviderReadiness,
  summaryPayload,
  PROVIDERS
};
