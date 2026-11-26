'use strict';

// One World Matrix — consolidated global experience APIs (2026).
// All user-owned records are stored through the PostgreSQL repository adapter.
const crypto = require('crypto');
const { read, append, mutate, transaction, id } = require('../core/repository');
const { currentUser } = require('../core/auth');
const serviceIndex = require('../../app/data/service-catalog-2026.json');

const SERVICE_MAP = new Map((serviceIndex.services || []).map(item => [String(item.id), item]));
const FX_CACHE = new Map();
const FX_TTL_MS = 30 * 60 * 1000;
const MAP_STYLE_DEFAULT = 'https://tiles.openfreemap.org/styles/liberty';

function send(res, status, data) {
  if (res.writableEnded) return;
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(data));
}

async function readBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let done = false;
    req.on('data', chunk => {
      if (done) return;
      size += chunk.length;
      if (size > maxBytes) {
        done = true;
        const error = new Error('Request payload is too large');
        error.status = 413;
        reject(error);
        req.destroy();
        return;
      }
      chunks.push(Buffer.from(chunk));
    });
    req.on('end', () => {
      if (done) return;
      done = true;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch { const error = new Error('Invalid JSON payload'); error.status = 400; reject(error); }
    });
    req.on('error', error => { if (!done) { done = true; reject(error); } });
  });
}

async function requireUser(req, res) {
  const user = await currentUser(req);
  if (!user || !user.id) {
    send(res, 401, { error: 'AUTHENTICATION_REQUIRED', message: 'Sign in to continue.' });
    return null;
  }
  return user;
}

function publicUser(user, profile = {}) {
  return {
    id: user.id,
    name: profile.displayName || user.name || '',
    email: user.email || '',
    country: profile.country || user.country || null,
    city: profile.city || null,
    phone: profile.phone || null,
    phoneVerified: Boolean(profile.phoneVerified),
    currency: profile.currency || 'USD',
    language: profile.language || 'en',
    avatarUrl: profile.avatarUrl || null,
    createdAt: user.createdAt || null,
    kycStatus: profile.kycStatus || 'not_started'
  };
}

function cleanString(value, max = 200) {
  return String(value == null ? '' : value).trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max);
}

async function profileFor(userId) {
  return (await read('user_profiles', [])).find(row => row && row.userId === userId) || {};
}

function integrationStatus() {
  const yes = value => Boolean(String(value || '').trim());
  return {
    identity: {
      emailPassword: true,
      google: yes(process.env.GOOGLE_CLIENT_ID) && yes(process.env.GOOGLE_CLIENT_SECRET) && yes(process.env.GOOGLE_REDIRECT_URI),
      apple: yes(process.env.APPLE_CLIENT_ID) && yes(process.env.APPLE_REDIRECT_URI) && yes(process.env.APPLE_TEAM_ID) && yes(process.env.APPLE_KEY_ID) && yes(process.env.APPLE_PRIVATE_KEY),
      microsoft: yes(process.env.MICROSOFT_CLIENT_ID) && yes(process.env.MICROSOFT_CLIENT_SECRET) && yes(process.env.MICROSOFT_REDIRECT_URI),
      twilioVerify: yes(process.env.TWILIO_ACCOUNT_SID) && yes(process.env.TWILIO_AUTH_TOKEN) && yes(process.env.TWILIO_VERIFY_SERVICE_SID),
      sumsubKyc: yes(process.env.SUMSUB_APP_TOKEN) && yes(process.env.SUMSUB_SECRET_KEY) && yes(process.env.SUMSUB_LEVEL_NAME)
    },
    commerce: {
      stripe: yes(process.env.STRIPE_SECRET_KEY) && yes(process.env.STRIPE_WEBHOOK_SECRET),
      esimGo: yes(process.env.ESIM_GO_API_KEY),
      airalo: yes(process.env.AIRALO_API_BASE) && yes(process.env.AIRALO_API_TOKEN),
      insurance: yes(process.env.OWM_INSURANCE_API_BASE) && yes(process.env.OWM_INSURANCE_API_TOKEN),
      bnpl: yes(process.env.OWM_BNPL_API_BASE) && yes(process.env.OWM_BNPL_API_TOKEN),
      cardIssuer: yes(process.env.OWM_CARD_ISSUER_API_BASE) && yes(process.env.OWM_CARD_ISSUER_API_TOKEN),
      stablecoin: yes(process.env.OWM_STABLECOIN_API_BASE) && yes(process.env.OWM_STABLECOIN_API_TOKEN)
    },
    email: { passwordRecovery: yes(process.env.SENDGRID_API_KEY) && yes(process.env.OWM_EMAIL_FROM) },
    intelligence: {
      openai: yes(process.env.OPENAI_API_KEY),
      model: process.env.OWM_AI_MODEL || null
    },
    maps: {
      provider: process.env.OWM_MAP_PROVIDER || 'openfreemap',
      styleUrl: process.env.OWM_MAP_STYLE_URL || MAP_STYLE_DEFAULT,
      geocodingConfigured: yes(process.env.OWM_GEOCODING_API_KEY)
    }
  };
}

function sumsubSignature(method, path, bodyText, secret) {
  const ts = String(Math.floor(Date.now() / 1000));
  const data = ts + method.toUpperCase() + path + (bodyText || '');
  const signature = crypto.createHmac('sha256', secret).update(data).digest('hex');
  return { ts, signature };
}

async function sumsubRequest(method, path, payload = null) {
  const appToken = process.env.SUMSUB_APP_TOKEN || '';
  const secret = process.env.SUMSUB_SECRET_KEY || '';
  if (!appToken || !secret) throw new Error('SUMSUB_NOT_CONFIGURED');
  const bodyText = payload == null ? '' : JSON.stringify(payload);
  const signed = sumsubSignature(method, path, bodyText, secret);
  const response = await fetch(`https://api.sumsub.com${path}`, {
    method,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'X-App-Token': appToken,
      'X-App-Access-Ts': signed.ts,
      'X-App-Access-Sig': signed.signature
    },
    body: bodyText || undefined,
    signal: AbortSignal.timeout(15000)
  });
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { message: text.slice(0, 500) }; }
  if (!response.ok) {
    const error = new Error(data.description || data.message || `Sumsub returned ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function currencyExponent(currency) {
  const code = String(currency || 'USD').toUpperCase();
  if (/^(BIF|CLP|DJF|GNF|ISK|JPY|KMF|KRW|PYG|RWF|UGX|UYI|VND|VUV|XAF|XOF|XPF)$/.test(code)) return 0;
  if (/^(BHD|IQD|JOD|KWD|LYD|OMR|TND)$/.test(code)) return 3;
  return 2;
}

async function getListing(listingId) {
  if (!listingId) return null;
  const listing = (await read('business_listings', [])).find(row => row && String(row.id) === String(listingId) && row.status === 'active');
  if (!listing) return null;
  const business = (await read('businesses', [])).find(row => row && row.id === listing.businessId);
  if (!business) return null;
  return { listing, business };
}

async function getWalletSummary(userId, currency) {
  const ledger = (await read('wallet_ledger', [])).filter(row => row && row.userId === userId && row.status === 'posted');
  const grouped = {};
  for (const row of ledger) {
    const code = String(row.currency || currency || 'USD').toUpperCase();
    grouped[code] = (grouped[code] || 0) + (row.direction === 'debit' ? -1 : 1) * Number(row.amount || 0);
  }
  return {
    balances: Object.entries(grouped).map(([code, amount]) => ({ currency: code, amount: Number(amount.toFixed(currencyExponent(code))) })),
    primaryCurrency: currency || 'USD',
    hasFunds: Object.values(grouped).some(amount => amount > 0),
    transactions: ledger.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 30)
  };
}

function oauthConfig(provider) {
  const configs = {
    google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, redirectUri: process.env.GOOGLE_REDIRECT_URI, discovery: 'https://accounts.google.com/.well-known/openid-configuration' },
    apple: { clientId: process.env.APPLE_CLIENT_ID, redirectUri: process.env.APPLE_REDIRECT_URI, discovery: 'https://appleid.apple.com/.well-known/openid-configuration', teamId: process.env.APPLE_TEAM_ID, keyId: process.env.APPLE_KEY_ID, privateKey: process.env.APPLE_PRIVATE_KEY },
    microsoft: { clientId: process.env.MICROSOFT_CLIENT_ID, clientSecret: process.env.MICROSOFT_CLIENT_SECRET, redirectUri: process.env.MICROSOFT_REDIRECT_URI, discovery: 'https://login.microsoftonline.com/common/v2.0/.well-known/openid-configuration' }
  };
  return configs[provider] || null;
}

function b64url(value) { return Buffer.from(value).toString('base64url'); }
function randomToken(bytes = 32) { return crypto.randomBytes(bytes).toString('base64url'); }
function sha256Base64Url(value) { return crypto.createHash('sha256').update(value).digest('base64url'); }

function appleClientSecret(config) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'ES256', kid: config.keyId, typ: 'JWT' }));
  const payload = b64url(JSON.stringify({ iss: config.teamId, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: config.clientId }));
  const input = `${header}.${payload}`;
  const key = String(config.privateKey || '').replace(/\\n/g, '\n');
  const signature = crypto.sign('sha256', Buffer.from(input), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${input}.${signature}`;
}

async function openIdConfig(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('OAUTH_DISCOVERY_FAILED');
  return response.json();
}

async function verifyIdToken(idToken, config, provider, nonce) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('INVALID_ID_TOKEN');
  const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
  const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  if (!['RS256','ES256'].includes(header.alg)) throw new Error('UNSUPPORTED_ID_TOKEN_ALGORITHM');
  const metadata = await openIdConfig(config.discovery);
  const jwksResponse = await fetch(metadata.jwks_uri, { signal: AbortSignal.timeout(10000) });
  if (!jwksResponse.ok) throw new Error('OAUTH_JWKS_FAILED');
  const jwks = await jwksResponse.json();
  const jwk = (jwks.keys || []).find(key => key.kid === header.kid && (!key.alg || key.alg === header.alg));
  if (!jwk) throw new Error('OAUTH_SIGNING_KEY_NOT_FOUND');
  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const signature = Buffer.from(parts[2], 'base64url');
  const verified = crypto.verify('sha256', Buffer.from(`${parts[0]}.${parts[1]}`), header.alg === 'ES256' ? { key: publicKey, dsaEncoding: 'ieee-p1363' } : publicKey, signature);
  if (!verified) throw new Error('INVALID_ID_TOKEN_SIGNATURE');
  const now = Math.floor(Date.now() / 1000);
  if (!claims.sub || !claims.exp || Number(claims.exp) <= now || (claims.nbf && Number(claims.nbf) > now + 60)) throw new Error('ID_TOKEN_EXPIRED_OR_INVALID');
  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audiences.includes(config.clientId)) throw new Error('ID_TOKEN_AUDIENCE_MISMATCH');
  if (claims.nonce !== nonce) throw new Error('ID_TOKEN_NONCE_MISMATCH');
  if (provider === 'microsoft') {
    if (!String(claims.iss || '').startsWith('https://login.microsoftonline.com/') || !String(claims.iss || '').endsWith('/v2.0') || !claims.tid) throw new Error('ID_TOKEN_ISSUER_MISMATCH');
  } else if (claims.iss !== metadata.issuer && !(provider === 'google' && claims.iss === 'accounts.google.com')) throw new Error('ID_TOKEN_ISSUER_MISMATCH');
  const emailVerified = claims.email_verified === true || claims.email_verified === 'true';
  const email = cleanString(claims.email, 254).toLowerCase();
  if (!email || !emailVerified) throw new Error('VERIFIED_EMAIL_REQUIRED');
  return { subject: cleanString(claims.sub, 255), email, name: cleanString(claims.name || claims.given_name || email.split('@')[0], 100), emailVerified: true };
}

function oauthCallbackHtml(accessToken, origin) {
  const safeToken = JSON.stringify(accessToken);
  const safeOrigin = JSON.stringify(origin);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>One World sign-in</title><body><p>Signed in. You can close this window.</p><script>if(window.opener){window.opener.postMessage({type:'OWM_OAUTH_COMPLETE',accessToken:${safeToken}},${safeOrigin});window.close();}else{location.replace('/account.html');}</script></body></html>`;
}

async function startOAuth(provider, req, res) {
  const config = oauthConfig(provider);
  if (!config || !config.clientId || !config.redirectUri || (provider === 'apple' ? !config.teamId || !config.keyId || !config.privateKey : !config.clientSecret)) return send(res, 503, { error: 'OAUTH_PROVIDER_NOT_CONFIGURED', provider });
  const state = randomToken(32), nonce = randomToken(32), verifier = randomToken(48);
  const challenge = sha256Base64Url(verifier);
  await append('oauth_states', { id: id('oauth'), provider, state, nonce, verifier, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString() });
  const metadata = await openIdConfig(config.discovery);
  const params = new URLSearchParams({ client_id: config.clientId, redirect_uri: config.redirectUri, response_type: 'code', scope: 'openid email profile', state, nonce, code_challenge: challenge, code_challenge_method: 'S256' });
  if (provider === 'apple') params.set('response_mode', 'form_post');
  return send(res, 200, { provider, authorizationUrl: `${metadata.authorization_endpoint}?${params.toString()}`, expiresIn: 600 });
}

async function finishOAuth(provider, req, res, url) {
  const form = req.method === 'POST' ? await readFormBody(req) : Object.fromEntries(url.searchParams.entries());
  if (form.error) return send(res, 401, { error: 'OAUTH_ACCESS_DENIED', provider });
  const state = cleanString(form.state, 200), code = cleanString(form.code, 4000);
  if (!state || !code) return send(res, 400, { error: 'OAUTH_CALLBACK_INVALID' });
  let oauthState = null;
  await transaction(['oauth_states'], async tx => {
    const rows = await tx.read('oauth_states', []);
    const index = rows.findIndex(row => row && row.provider === provider && row.state === state);
    if (index >= 0) { oauthState = rows[index]; rows.splice(index, 1); await tx.write('oauth_states', rows); }
  });
  if (!oauthState || Date.parse(oauthState.expiresAt || '') <= Date.now()) return send(res, 401, { error: 'OAUTH_STATE_INVALID_OR_EXPIRED' });
  const config = oauthConfig(provider);
  if (!config || !config.clientId || !config.redirectUri) return send(res, 503, { error: 'OAUTH_PROVIDER_NOT_CONFIGURED' });
  const metadata = await openIdConfig(config.discovery);
  const clientSecret = provider === 'apple' ? appleClientSecret(config) : config.clientSecret;
  const tokenResponse = await fetch(metadata.token_endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: config.redirectUri, client_id: config.clientId, client_secret: clientSecret, code_verifier: oauthState.verifier }), signal: AbortSignal.timeout(15000) });
  const tokens = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || !tokens.id_token) return send(res, 401, { error: 'OAUTH_TOKEN_EXCHANGE_FAILED', message: 'The identity provider did not return a valid ID token.' });
  const identity = await verifyIdToken(tokens.id_token, config, provider, oauthState.nonce);
  const now = new Date();
  const accessToken = crypto.randomBytes(32).toString('hex');
  let user;
  await transaction(['users','sessions','oauth_identities'], async tx => {
    const users = await tx.read('users', []), identities = await tx.read('oauth_identities', []), sessions = await tx.read('sessions', []);
    const existingIdentity = identities.find(row => row && row.provider === provider && row.subject === identity.subject);
    user = existingIdentity ? users.find(row => row && row.id === existingIdentity.userId) : null;
    if (!user) user = users.find(row => row && String(row.email).toLowerCase() === identity.email);
    if (!user) {
      const randomPassword = crypto.randomBytes(48);
      const salt = crypto.randomBytes(16);
      const derived = crypto.scryptSync(randomPassword, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
      user = { id: id('usr'), name: identity.name, email: identity.email, passwordHash: `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`, emailVerified: true, createdAt: now.toISOString(), identityProvider: provider };
      users.push(user);
    }
    if (!identities.some(row => row && row.provider === provider && row.subject === identity.subject)) identities.push({ id: id('oidc'), userId: user.id, provider, subject: identity.subject, email: identity.email, createdAt: now.toISOString() });
    sessions.push({ id: id('ses'), token: accessToken, userId: user.id, createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString() });
    await tx.write('users', users); await tx.write('oauth_identities', identities); await tx.write('sessions', sessions);
  });
  const origin = process.env.OWM_PUBLIC_ORIGIN || `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host || 'localhost'}`;
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'` });
  res.end(oauthCallbackHtml(accessToken, origin));
}

async function readFormBody(req) {
  const chunks = []; let size = 0;
  const raw = await new Promise((resolve, reject) => {
    req.on('data', chunk => { size += chunk.length; if (size > 128 * 1024) { const e = new Error('Payload too large'); e.status = 413; reject(e); req.destroy(); } else chunks.push(Buffer.from(chunk)); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8'))); req.on('error', reject);
  });
  return Object.fromEntries(new URLSearchParams(raw).entries());
}

async function route(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const path = url.pathname;
  const method = req.method || 'GET';

  if (method === 'GET' && path === '/api/experience/config') {
    return send(res, 200, {
      version: '2026.1',
      catalog: { count: serviceIndex.services.length, domains: 13, source: 'service-catalog-2026' },
      map: { styleUrl: process.env.OWM_MAP_STYLE_URL || MAP_STYLE_DEFAULT, provider: process.env.OWM_MAP_PROVIDER || 'openfreemap', attribution: '© OpenStreetMap contributors · © OpenMapTiles · OpenFreeMap' },
      integrations: integrationStatus(),
      currencies: ['USD','EUR','GBP','EGP','SAR','AED','QAR','KWD','BHD','OMR','JOD','TRY','SDG','MAD','TND','ZAR','NGN','KES','GHS','INR','PKR','BDT','CNY','JPY','KRW','CAD','AUD','CHF','SEK','NOK','DKK','PLN','RON','BRL','MXN','USDC','USDT']
    });
  }

  if (method === 'GET' && path === '/api/experience/fx') {
    const from = cleanString(url.searchParams.get('from') || 'USD', 3).toUpperCase();
    const to = cleanString(url.searchParams.get('to') || 'EGP', 3).toUpperCase();
    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) return send(res, 400, { error: 'INVALID_CURRENCY' });
    if (from === to) return send(res, 200, { from, to, rate: 1, source: 'identity', indicative: true, retrievedAt: new Date().toISOString() });
    const cacheKey = `${from}:${to}`;
    const cached = FX_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.at < FX_TTL_MS) return send(res, 200, cached.value);
    try {
      const response = await fetch(`https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { signal: AbortSignal.timeout(8000) });
      const data = await response.json();
      const rate = Number(data?.rates?.[to]);
      if (!response.ok || !Number.isFinite(rate) || rate <= 0) return send(res, 502, { error: 'FX_RATE_UNAVAILABLE', from, to, message: 'No reference rate was returned for this currency pair.' });
      const value = { from, to, rate, date: data.date || null, source: 'Frankfurter / European Central Bank reference data', indicative: true, retrievedAt: new Date().toISOString(), disclaimer: 'Indicative reference rate only. The final provider rate, fees and taxes are shown before payment.' };
      FX_CACHE.set(cacheKey, { at: Date.now(), value });
      return send(res, 200, value);
    } catch (_) {
      return send(res, 503, { error: 'FX_PROVIDER_UNAVAILABLE', from, to, message: 'Live reference exchange rates are temporarily unavailable.' });
    }
  }

  if (method === 'GET' && path === '/api/experience/integrations') return send(res, 200, integrationStatus());

  const oauthStart = path.match(/^\/api\/experience\/oauth\/(google|apple|microsoft)\/start$/);
  if (method === 'GET' && oauthStart) return startOAuth(oauthStart[1], req, res);
  const oauthCallback = path.match(/^\/api\/experience\/oauth\/(google|apple|microsoft)\/callback$/);
  if ((method === 'GET' || method === 'POST') && oauthCallback) return finishOAuth(oauthCallback[1], req, res, url);

  if (method === 'GET' && path === '/api/experience/search') {
    const q = cleanString(url.searchParams.get('q'), 120).toLocaleLowerCase();
    const domain = cleanString(url.searchParams.get('domain'), 80).toLowerCase();
    const limit = Math.min(20, Math.max(1, Number(url.searchParams.get('limit')) || 10));
    if (!q) return send(res, 200, { count: 0, results: [], source: 'service-catalog-2026' });
    const terms = q.split(/\s+/).filter(Boolean);
    const results = serviceIndex.services.map(item => {
      const name = typeof item.name === 'string' ? item.name : item.name?.en || item.name?.ar || '';
      const domainName = item.domainName?.en || item.domainName?.ar || item.domain || '';
      const text = [name, item.description, item.category, domainName, item.id].filter(Boolean).join(' ').toLocaleLowerCase();
      const matched = terms.filter(term => text.includes(term)).length;
      const exact = text.includes(q) ? 3 : 0;
      return { item, score: matched + exact };
    }).filter(row => row.score > 0 && (!domain || String(row.item.domain || '').toLowerCase() === domain))
      .sort((a,b) => b.score-a.score || Number(a.item.order||9999)-Number(b.item.order||9999)).slice(0, limit)
      .map(({item,score}) => ({ id:item.id, name:item.name, domain:item.domain, domainName:item.domainName, category:item.category, description:item.description, visual:item.visual || null, score }));
    return send(res, 200, { count: results.length, results, source: 'service-catalog-2026', liveProviderResults: false });
  }

  const listingDetailMatch = path.match(/^\/api\/experience\/listings\/([^/]+)$/);
  if (method === 'GET' && listingDetailMatch) {
    const listingId = decodeURIComponent(listingDetailMatch[1]);
    const found = await getListing(listingId);
    if (!found) return send(res, 404, { error: 'ACTIVE_LISTING_NOT_FOUND' });
    const { listing, business } = found;
    const allReviews = (await read('reviews', [])).filter(row => row && row.status === 'published' && row.businessId === business.id && row.serviceId === listing.serviceId);
    const ratingRows = allReviews.sort((a,b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 20);
    const allRatings = allReviews;
    const averageRating = allRatings.length ? allRatings.reduce((sum,row) => sum + Number(row.rating || 0), 0) / allRatings.length : null;
    const coords = listing.coordinates && Number.isFinite(Number(listing.coordinates.latitude)) && Number.isFinite(Number(listing.coordinates.longitude))
      ? { latitude:Number(listing.coordinates.latitude), longitude:Number(listing.coordinates.longitude) } : null;
    const images = (Array.isArray(listing.imageUrls) ? listing.imageUrls : []).filter(value => {
      try { const parsed = new URL(String(value)); return parsed.protocol === 'https:'; } catch { return false; }
    }).slice(0, 12);
    const price = Number(listing.priceAmount ?? listing.price);
    const service = SERVICE_MAP.get(String(listing.serviceId));
    return send(res, 200, {
      listing: {
        id: listing.id, serviceId: listing.serviceId, serviceName: listing.serviceName || service?.name || null,
        title: listing.title || listing.serviceName || service?.name || 'Service offer',
        description: listing.description || '', priceAmount: Number.isFinite(price) && price > 0 ? price : null,
        currency: String(listing.currency || 'USD').toUpperCase(), pricingMode: Number.isFinite(price) && price > 0 ? 'fixed' : 'quote',
        imageUrls: images, coordinates: coords, availableNow: listing.availableNow === true,
        createdAt: listing.createdAt || null, updatedAt: listing.updatedAt || null,
        cancellationPolicy: cleanString(listing.cancellationPolicy || '', 1000),
        duration: cleanString(listing.duration || '', 120),
        bookingNotes: cleanString(listing.bookingNotes || '', 1500)
      },
      business: {
        id: business.id, name: business.businessName || 'Business provider',
        description: cleanString(business.description || '', 2500),
        country: business.country || null, city: business.city || null,
        website: business.website || null,
        verified: Boolean(business.verifiedAt || business.verificationStatus === 'verified'),
        verificationStatus: business.verificationStatus || 'unverified'
      },
      reviews: ratingRows.map(row => ({ id:row.id, rating:Number(row.rating), comment:cleanString(row.comment || '', 2000), customerName:cleanString(row.customerName || 'One World customer', 80), createdAt:row.createdAt || null })),
      rating: averageRating == null ? null : Number(averageRating.toFixed(1)),
      reviewCount: allRatings.length,
      liveAvailability: listing.availableNow === true ? 'provider_marked_available' : 'not_confirmed',
      source: 'one_world_business_listings'
    });
  }

  if (method === 'GET' && path === '/api/experience/listings') {
    const serviceId = cleanString(url.searchParams.get('serviceId'), 120);
    const country = cleanString(url.searchParams.get('country'), 2).toUpperCase();
    const q = cleanString(url.searchParams.get('q'), 120).toLowerCase();
    const minRating = Math.min(5, Math.max(0, Number(url.searchParams.get('minRating')) || 0));
    const minPrice = url.searchParams.has('minPrice') ? Math.max(0, Number(url.searchParams.get('minPrice'))) : null;
    const maxPrice = url.searchParams.has('maxPrice') ? Math.max(0, Number(url.searchParams.get('maxPrice'))) : null;
    const verifiedOnly = url.searchParams.get('verified') === 'true';
    const availableOnly = url.searchParams.get('availableNow') === 'true';
    const sort = cleanString(url.searchParams.get('sort') || 'rating_desc', 30);
    const limit = Math.min(48, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '12', 10) || 12));
    const offset = Math.min(10000, Math.max(0, Number.parseInt(url.searchParams.get('offset') || '0', 10) || 0));
    const userLat = url.searchParams.has('latitude') ? Number(url.searchParams.get('latitude')) : null;
    const userLon = url.searchParams.has('longitude') ? Number(url.searchParams.get('longitude')) : null;
    const validOrigin = Number.isFinite(userLat) && Number.isFinite(userLon) && Math.abs(userLat) <= 90 && Math.abs(userLon) <= 180;
    const distanceKm = (a,b) => { if (!validOrigin || !a || !b) return null; const rad = n => n * Math.PI / 180; const dLat = rad(a.latitude-userLat), dLon = rad(b.longitude-userLon); const h = Math.sin(dLat/2)**2 + Math.cos(rad(userLat))*Math.cos(rad(a.latitude))*Math.sin(dLon/2)**2; return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1-h)); };
    const [listings, businesses, reviews] = await Promise.all([read('business_listings', []), read('businesses', []), read('reviews', [])]);
    const businessMap = new Map(businesses.map(item => [String(item.id), item]));
    let result = listings.filter(item => item && item.status === 'active' && (!serviceId || item.serviceId === serviceId)).map(item => {
      const business = businessMap.get(String(item.businessId));
      if (!business) return null;
      const searchText = [item.title, item.description, item.serviceName, business.businessName, business.city, business.country].filter(Boolean).join(' ').toLowerCase();
      const published = reviews.filter(review => review && review.status === 'published' && review.businessId === business.id);
      const avg = published.length ? published.reduce((sum, review) => sum + Number(review.rating || 0), 0) / published.length : null;
      const price = Number(item.priceAmount ?? item.price);
      const verified = Boolean(business.verifiedAt || business.verificationStatus === 'verified');
      const coordinates = item.coordinates && Number.isFinite(Number(item.coordinates.latitude)) && Number.isFinite(Number(item.coordinates.longitude)) ? { latitude:Number(item.coordinates.latitude), longitude:Number(item.coordinates.longitude) } : null;
      return { id: item.id, listingId: item.id, businessId: business.id, serviceId: item.serviceId, serviceName: item.serviceName, title: item.title, description: item.description, businessName: business.businessName || 'Business provider', country: business.country || null, city: business.city || null, website: business.website || null, priceAmount: Number.isFinite(price) && price > 0 ? price : null, currency: item.currency || null, pricingMode: Number.isFinite(price) && price > 0 ? 'fixed' : 'quote', imageUrls: Array.isArray(item.imageUrls) ? item.imageUrls : [], coordinates, distanceKm: coordinates ? distanceKm(coordinates, coordinates) : null, availableNow: item.availableNow === true, rating: avg == null ? null : Number(avg.toFixed(1)), reviewCount: published.length, verified, createdAt: item.createdAt };
    }).filter(Boolean);
    result = result.filter(item => (!country || String(item.country || '').toUpperCase() === country) && (!q || [item.title,item.description,item.serviceName,item.businessName,item.city,item.country].filter(Boolean).join(' ').toLowerCase().includes(q)) && (!minRating || (item.rating != null && item.rating >= minRating)) && (!verifiedOnly || item.verified) && (!availableOnly || item.availableNow) && (minPrice == null || (item.priceAmount != null && item.priceAmount >= minPrice)) && (maxPrice == null || (item.priceAmount != null && item.priceAmount <= maxPrice)));
    if (sort === 'price_asc') result.sort((a,b) => (a.priceAmount ?? Number.MAX_SAFE_INTEGER) - (b.priceAmount ?? Number.MAX_SAFE_INTEGER));
    else if (sort === 'price_desc') result.sort((a,b) => (b.priceAmount ?? -1) - (a.priceAmount ?? -1));
    else if (sort === 'newest') result.sort((a,b) => String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
    else if (sort === 'distance' && validOrigin) result.sort((a,b) => (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER));
    else result.sort((a,b) => Number(b.rating ?? -1)-Number(a.rating ?? -1) || b.reviewCount-a.reviewCount);
    const total = result.length;
    const pageRows = result.slice(offset, offset + limit);
    return send(res, 200, { count: total, listings: pageRows, pagination: { limit, offset, total, hasMore: offset + pageRows.length < total }, filters: { serviceId, country, minRating, minPrice, maxPrice, verifiedOnly, availableOnly, sort }, source: 'one_world_business_listings' });
  }

  if (method === 'POST' && path === '/api/experience/password/reset/start') {
    const payload = await readBody(req);
    const email = cleanString(payload.email, 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: 'INVALID_EMAIL' });
    const users = await read('users', []);
    const user = users.find(row => row && String(row.email || '').toLowerCase() === email);
    if (!integrationStatus().email.passwordRecovery) return send(res, 503, { error: 'PASSWORD_RECOVERY_EMAIL_NOT_CONFIGURED', message: 'Password recovery email delivery is not configured on this server.' });
    const existing = (await read('password_reset_tokens', [])).filter(row => row && row.emailHash === crypto.createHash('sha256').update(email).digest('hex') && Date.parse(row.createdAt || '') > Date.now() - 60 * 60 * 1000);
    if (existing.length >= 3) return send(res, 429, { error: 'RESET_RATE_LIMITED', message: 'Too many recovery requests. Please try again later.' });
    // Do not disclose whether an account exists.
    if (user) {
      const rawToken = randomToken(32);
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const origin = String(process.env.OWM_PUBLIC_ORIGIN || `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host || 'localhost'}`).replace(/\/$/, '');
      const resetUrl = `${origin}/reset-password.html?token=${encodeURIComponent(rawToken)}`;
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      await append('password_reset_tokens', { id:id('pwreset'), userId:user.id, emailHash:crypto.createHash('sha256').update(email).digest('hex'), tokenHash, createdAt:new Date().toISOString(), expiresAt, usedAt:null });
      const emailPayload = { personalizations:[{to:[{email}]}], from:{email:process.env.OWM_EMAIL_FROM}, subject:'Reset your One World Matrix password', content:[{type:'text/plain',value:`We received a request to reset your One World Matrix password. Open this link within 30 minutes: ${resetUrl}\n\nIf you did not request this, ignore this email.`}] };
      const mailResponse = await fetch('https://api.sendgrid.com/v3/mail/send', { method:'POST', headers:{ Authorization:`Bearer ${process.env.SENDGRID_API_KEY}`, 'Content-Type':'application/json' }, body:JSON.stringify(emailPayload), signal:AbortSignal.timeout(12000) });
      if (!mailResponse.ok) { console.error(JSON.stringify({event:'password_recovery_email_failed',status:mailResponse.status})); return send(res, 502, { error:'PASSWORD_RECOVERY_DELIVERY_FAILED', message:'The recovery email could not be delivered. Try again later.' }); }
    }
    return send(res, 202, { success:true, message:'If an account matches that address, a password reset link will be sent.' });
  }

  if (method === 'POST' && path === '/api/experience/password/reset/complete') {
    const payload = await readBody(req);
    const rawToken = cleanString(payload.token, 200);
    const password = String(payload.password || '');
    if (!rawToken || password.length < 10 || password.length > 128 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) return send(res, 400, { error:'PASSWORD_POLICY', message:'Use 10–128 characters with at least one uppercase letter, one lowercase letter and one number.' });
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const salt = crypto.randomBytes(16);
    const derived = crypto.scryptSync(password, salt, 64, { N:32768, r:8, p:1, maxmem:256*1024*1024 });
    const passwordHash = `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
    let updated = false;
    await transaction(['password_reset_tokens','users','sessions'], async tx => {
      const resets = await tx.read('password_reset_tokens', []);
      const reset = resets.find(row => row && row.tokenHash === tokenHash && !row.usedAt && Date.parse(row.expiresAt || '') > Date.now());
      if (!reset) return;
      const users = await tx.read('users', []);
      const target = users.find(row => row && row.id === reset.userId);
      if (!target) return;
      const now = new Date().toISOString();
      target.passwordHash = passwordHash;
      target.passwordChangedAt = now;
      reset.usedAt = now;
      const sessions = await tx.read('sessions', []);
      await tx.write('users', users);
      await tx.write('sessions', sessions.filter(row => !row || row.userId !== reset.userId));
      await tx.write('password_reset_tokens', resets);
      updated = true;
    });
    if (!updated) return send(res, 400, { error:'RESET_TOKEN_INVALID_OR_EXPIRED' });
    return send(res, 200, { success:true, message:'Password updated. Sign in again with your new password.' });
  }

  if (path.startsWith('/api/experience/') && path !== '/api/experience/kyc/webhook') {
    const user = await requireUser(req, res);
    if (!user) return true;
    const profile = await profileFor(user.id);

    if (method === 'GET' && path === '/api/experience/privacy/export') {
      const [allOrders, allEvents, allReviews, allCart, allWallet, allLoyalty, allConversations, allMessages, allVault, allKyc, allEmergency, allBusinesses, allListings] = await Promise.all([
        read('orders', []), read('order_events', []), read('reviews', []), read('cart_items', []), read('wallet_ledger', []), read('loyalty_ledger', []), read('conversations', []), read('messages', []), read('digital_vault_items', []), read('kyc_applications', []), read('emergency_events', []), read('businesses', []), read('business_listings', [])
      ]);
      const conversations = allConversations.filter(row => row && Array.isArray(row.participantIds) && row.participantIds.includes(user.id));
      const conversationIds = new Set(conversations.map(row => row.id));
      const businesses = allBusinesses.filter(row => row && (row.ownerUserId === user.id || row.userId === user.id || row.createdByUserId === user.id));
      const businessIds = new Set(businesses.map(row => row.id));
      const exportData = {
        schema: 'OWM_PERSONAL_DATA_EXPORT_2026', exportedAt: new Date().toISOString(),
        account: { id: user.id, name: user.name || null, email: user.email || null, country: user.country || null, createdAt: user.createdAt || null },
        profile,
        orders: allOrders.filter(row => row && row.userId === user.id),
        orderEvents: allEvents.filter(row => row && row.userId === user.id),
        reviews: allReviews.filter(row => row && row.userId === user.id),
        cartItems: allCart.filter(row => row && row.userId === user.id),
        walletLedger: allWallet.filter(row => row && row.userId === user.id),
        loyaltyLedger: allLoyalty.filter(row => row && row.userId === user.id),
        conversations, messages: allMessages.filter(row => row && conversationIds.has(row.conversationId)),
        encryptedVaultItems: allVault.filter(row => row && row.userId === user.id),
        kycApplications: allKyc.filter(row => row && row.userId === user.id).map(row => ({ id: row.id, documentType: row.documentType, issuingCountry: row.issuingCountry, status: row.status, createdAt: row.createdAt, updatedAt: row.updatedAt })),
        emergencyEvents: allEmergency.filter(row => row && row.userId === user.id),
        businesses, businessListings: allListings.filter(row => row && businessIds.has(row.businessId))
      };
      return send(res, 200, exportData);
    }

    if (method === 'GET' && path === '/api/experience/privacy/requests') {
      const requests = (await read('privacy_requests', [])).filter(row => row && row.userId === user.id).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      return send(res, 200, { requests });
    }

    if (method === 'POST' && path === '/api/experience/privacy/requests') {
      const payload = await readBody(req, 16000);
      const requestType = cleanString(payload.type, 32).toLowerCase();
      const allowed = new Set(['access','correction','restriction','objection','deletion']);
      if (!allowed.has(requestType)) return send(res, 400, { error: 'INVALID_PRIVACY_REQUEST_TYPE' });
      const request = { id: id('privacy'), userId: user.id, type: requestType, details: cleanString(payload.details, 4000), status: 'received', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      await append('privacy_requests', request);
      return send(res, 201, { success: true, request, message: 'Your privacy request has been recorded for review. This does not automatically delete or alter account data.' });
    }

    if (method === 'GET' && path === '/api/experience/profile') {
      return send(res, 200, { user: publicUser(user, profile) });
    }

    if ((method === 'PATCH' || method === 'PUT') && path === '/api/experience/profile') {
      const payload = await readBody(req);
      const patch = {
        userId: user.id,
        displayName: cleanString(payload.displayName || payload.name || profile.displayName || user.name, 100),
        country: cleanString(payload.country || profile.country || user.country, 2).toUpperCase() || null,
        city: cleanString(payload.city || profile.city, 100) || null,
        phone: cleanString(payload.phone || profile.phone, 32) || null,
        phoneVerified: Boolean(profile.phoneVerified && cleanString(payload.phone || profile.phone, 32) === profile.phone),
        currency: cleanString(payload.currency || profile.currency || 'USD', 3).toUpperCase(),
        language: ['ar','en'].includes(payload.language || profile.language) ? (payload.language || profile.language) : 'en',
        avatarUrl: cleanString(payload.avatarUrl || profile.avatarUrl, 500) || null,
        updatedAt: new Date().toISOString()
      };
      if (!/^[A-Z]{3}$/.test(patch.currency)) return send(res, 400, { error: 'INVALID_CURRENCY' });
      await mutate('user_profiles', rows => {
        const index = rows.findIndex(row => row && row.userId === user.id);
        if (index < 0) rows.push(patch); else rows[index] = { ...rows[index], ...patch };
        return rows;
      });
      return send(res, 200, { success: true, user: publicUser(user, patch) });
    }

    if (method === 'GET' && path === '/api/experience/dashboard') {
      const [orders, apps, ledger] = await Promise.all([read('orders', []), read('kyc_applications', []), read('loyalty_ledger', [])]);
      const ownOrders = orders.filter(row => row && row.userId === user.id).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 12);
      const kyc = apps.filter(row => row && row.userId === user.id).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0] || null;
      const points = ledger.filter(row => row && row.userId === user.id && row.status === 'posted').reduce((sum,row) => sum + Number(row.points || 0), 0);
      const wallet = await getWalletSummary(user.id, profile.currency || 'USD');
      return send(res, 200, { user: publicUser(user, { ...profile, kycStatus: kyc?.status || profile.kycStatus }), orders: ownOrders, kyc: kyc ? { status: kyc.status, provider: kyc.provider, createdAt: kyc.createdAt, updatedAt: kyc.updatedAt } : null, loyalty: { points }, wallet });
    }

    if (method === 'POST' && path === '/api/experience/translate') {
      const payload = await readBody(req);
      const text = cleanString(payload.text, 5000);
      const targetLanguage = cleanString(payload.targetLanguage || 'en', 40);
      if (!text) return send(res, 400, { error:'TRANSLATION_TEXT_REQUIRED' });
      if (!process.env.OPENAI_API_KEY) return send(res, 503, { error:'TRANSLATION_PROVIDER_NOT_CONFIGURED', message:'AI translation is not configured on this server.' });
      const model = process.env.OWM_AI_MODEL || 'gpt-4.1-mini';
      const response = await fetch('https://api.openai.com/v1/responses', { method:'POST', headers:{ Authorization:`Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type':'application/json' }, body:JSON.stringify({ model, input:[{role:'system',content:`Translate the user-provided message accurately into ${targetLanguage}. Preserve names, numbers, addresses and intent. Return only the translation.`},{role:'user',content:text}] }), signal:AbortSignal.timeout(20000) });
      const data = await response.json().catch(()=>({}));
      if (!response.ok) return send(res, 502, { error:'TRANSLATION_PROVIDER_ERROR', message:'Translation provider request failed.' });
      const translatedText = data.output_text || (data.output || []).flatMap(item=>item.content||[]).map(item=>item.text||'').join('\n').trim();
      if (!translatedText) return send(res, 502, { error:'TRANSLATION_EMPTY' });
      return send(res, 200, { translatedText, targetLanguage, provider:'openai', model, externalProcessing:true, notice:'The text was sent to the configured AI provider for translation.' });
    }

    if (method === 'GET' && path === '/api/experience/kyc') {
      const rows = (await read('kyc_applications', [])).filter(row => row && row.userId === user.id).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const last = rows[0] || null;
      return send(res, 200, { application: last ? { id: last.id, status: last.status, provider: last.provider, documentType: last.documentType, issuingCountry: last.issuingCountry, createdAt: last.createdAt, updatedAt: last.updatedAt } : null, configured: integrationStatus().identity.sumsubKyc });
    }

    if (method === 'POST' && path === '/api/experience/kyc/refresh-token') {
      if (!integrationStatus().identity.sumsubKyc) return send(res, 503, { error: 'KYC_PROVIDER_NOT_CONFIGURED' });
      const userId = `owm_${String(user.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60)}`;
      const tokenData = await sumsubRequest('POST', '/resources/accessTokens/sdk', { userId, levelName: process.env.SUMSUB_LEVEL_NAME, ttlInSecs: 600 });
      return send(res, 200, { accessToken: tokenData.token, expiresIn: tokenData.expiresIn || 600 });
    }

    if (method === 'POST' && path === '/api/experience/kyc/start') {
      const payload = await readBody(req);
      const documentType = cleanString(payload.documentType, 24).toLowerCase();
      const issuingCountry = cleanString(payload.issuingCountry, 2).toUpperCase();
      if (!['passport','national_id','driving_license','residence_permit'].includes(documentType) || !/^[A-Z]{2}$/.test(issuingCountry)) return send(res, 400, { error: 'INVALID_KYC_INPUT' });
      const application = { id: id('kyc'), userId: user.id, provider: 'sumsub', status: 'draft', documentType, issuingCountry, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      if (integrationStatus().identity.sumsubKyc) {
        try {
          const userId = `owm_${String(user.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60)}`;
          const endpoint = '/resources/accessTokens/sdk';
          const tokenData = await sumsubRequest('POST', endpoint, { userId, levelName: process.env.SUMSUB_LEVEL_NAME, ttlInSecs: 600 });
          application.status = 'in_progress';
          application.providerApplicantId = userId;
          await append('kyc_applications', application);
          await mutate('user_profiles', rows => { const i = rows.findIndex(r => r && r.userId === user.id); const current = i >= 0 ? rows[i] : { userId: user.id }; current.kycStatus = 'in_progress'; current.updatedAt = new Date().toISOString(); if (i < 0) rows.push(current); else rows[i] = current; return rows; });
          return send(res, 201, { success: true, application: { id: application.id, status: application.status }, provider: 'sumsub', accessToken: tokenData.token, expiresIn: tokenData.expiresIn || 600 });
        } catch (error) {
          return send(res, error.status || 502, { error: 'KYC_PROVIDER_ERROR', message: error.message });
        }
      }
      await append('kyc_applications', application);
      return send(res, 201, { success: true, application: { id: application.id, status: application.status }, provider: 'sumsub', configured: false, message: 'KYC application saved. Sumsub sandbox/production credentials are not configured, so identity checks are not started.' });
    }

    if (method === 'POST' && path === '/api/experience/otp/start') {
      const payload = await readBody(req);
      const phone = cleanString(payload.phone, 32);
      if (!/^\+[1-9]\d{7,14}$/.test(phone)) return send(res, 400, { error: 'PHONE_MUST_BE_E164' });
      if (!integrationStatus().identity.twilioVerify) return send(res, 503, { error: 'PHONE_OTP_NOT_CONFIGURED', message: 'SMS verification provider is not configured.' });
      const endpoint = `https://verify.twilio.com/v2/Services/${process.env.TWILIO_VERIFY_SERVICE_SID}/Verifications`;
      const response = await fetch(endpoint, { method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ To: phone, Channel: payload.channel === 'whatsapp' ? 'whatsapp' : 'sms' }), signal: AbortSignal.timeout(12000) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return send(res, 502, { error: 'OTP_PROVIDER_ERROR', message: data.message || `Twilio returned ${response.status}` });
      await mutate('phone_verifications', rows => { rows.push({ id: id('otp'), userId: user.id, phone, provider: 'twilio', status: 'pending', createdAt: new Date().toISOString() }); return rows; });
      return send(res, 202, { success: true, status: data.status || 'pending', channel: payload.channel === 'whatsapp' ? 'whatsapp' : 'sms' });
    }

    if (method === 'POST' && path === '/api/experience/otp/verify') {
      const payload = await readBody(req);
      const phone = cleanString(payload.phone, 32);
      const code = cleanString(payload.code, 10);
      if (!/^\+[1-9]\d{7,14}$/.test(phone) || !/^\d{4,10}$/.test(code)) return send(res, 400, { error: 'INVALID_OTP_INPUT' });
      if (!integrationStatus().identity.twilioVerify) return send(res, 503, { error: 'PHONE_OTP_NOT_CONFIGURED' });
      const endpoint = `https://verify.twilio.com/v2/Services/${process.env.TWILIO_VERIFY_SERVICE_SID}/VerificationCheck`;
      const response = await fetch(endpoint, { method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ To: phone, Code: code }), signal: AbortSignal.timeout(12000) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.status !== 'approved') return send(res, 400, { error: 'OTP_NOT_APPROVED', status: data.status || 'failed' });
      await mutate('user_profiles', rows => { const i = rows.findIndex(r => r && r.userId === user.id); const row = i >= 0 ? rows[i] : { userId: user.id }; row.phone = phone; row.phoneVerified = true; row.updatedAt = new Date().toISOString(); if (i < 0) rows.push(row); else rows[i] = row; return rows; });
      return send(res, 200, { success: true, phoneVerified: true });
    }

    if (method === 'GET' && path === '/api/experience/cart') {
      const items = (await read('cart_items', [])).filter(row => row && row.userId === user.id).sort((a,b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      return send(res, 200, { count: items.length, items });
    }

    if (method === 'POST' && path === '/api/experience/cart') {
      const payload = await readBody(req);
      const serviceId = cleanString(payload.serviceId, 120);
      const service = SERVICE_MAP.get(serviceId);
      if (!service) return send(res, 404, { error: 'SERVICE_NOT_FOUND' });
      const quantity = Math.max(1, Math.min(20, Math.floor(Number(payload.quantity) || 1)));
      const listing = payload.listingId ? await getListing(cleanString(payload.listingId, 120)) : null;
      if (payload.listingId && !listing) return send(res, 404, { error: 'ACTIVE_LISTING_NOT_FOUND' });
      const entry = { id: id('cart'), userId: user.id, serviceId, serviceName: service.name, domain: service.domain, listingId: listing?.listing.id || null, businessId: listing?.business.id || null, quantity, details: payload.details && typeof payload.details === 'object' && !Array.isArray(payload.details) ? payload.details : {}, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      const outcome = await append('cart_items', entry, row => row && row.userId === user.id && row.serviceId === serviceId && row.listingId === entry.listingId && JSON.stringify(row.details || {}) === JSON.stringify(entry.details || {}));
      return send(res, outcome.inserted ? 201 : 200, { success: true, item: outcome.item || outcome.existing, inserted: outcome.inserted });
    }

    const cartItemMatch = path.match(/^\/api\/experience\/cart\/([^/]+)$/);
    if (method === 'DELETE' && cartItemMatch) {
      const itemId = decodeURIComponent(cartItemMatch[1]);
      let removed = false;
      await mutate('cart_items', rows => { const next = rows.filter(row => { const match = row && row.userId === user.id && String(row.id) === itemId; if (match) removed = true; return !match; }); return next; });
      return send(res, removed ? 200 : 404, removed ? { success: true } : { error: 'CART_ITEM_NOT_FOUND' });
    }

    if (method === 'POST' && path === '/api/experience/checkout') {
      const payload = await readBody(req);
      const cart = (await read('cart_items', [])).filter(row => row && row.userId === user.id);
      if (!cart.length) return send(res, 409, { error: 'CART_EMPTY' });
      const groupId = id('checkout');
      const currency = cleanString(payload.currency || profile.currency || 'USD', 3).toUpperCase();
      if (!/^[A-Z]{3}$/.test(currency)) return send(res, 400, { error: 'INVALID_CURRENCY' });
      const orders = [];
      for (const item of cart) {
        const listing = item.listingId ? await getListing(item.listingId) : null;
        const rawAmount = listing ? Number(listing.listing.priceAmount ?? listing.listing.price ?? 0) : 0;
        const validAmount = Number.isFinite(rawAmount) && rawAmount > 0;
        const order = {
          id: id('ord'), checkoutGroupId: groupId, userId: user.id,
          businessId: listing?.business.id || null, listingId: listing?.listing.id || null,
          serviceId: item.serviceId, serviceName: item.serviceName,
          status: validAmount ? 'awaiting_payment' : 'awaiting_quote',
          paymentStatus: 'not_started', fulfillmentStatus: 'pending',
          details: item.details || {}, quantity: item.quantity || 1,
          amount: validAmount ? Number((rawAmount * (item.quantity || 1)).toFixed(currencyExponent(listing.listing.currency || currency))) : 0,
          currency: String(listing?.listing.currency || currency).toUpperCase(),
          pricingStatus: validAmount ? 'provider_listing_price' : 'quote_required',
          quoteRequired: !validAmount,
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
        };
        orders.push(order);
      }
      await transaction(['orders', 'cart_items'], async tx => {
        const existing = await tx.read('orders', []);
        const cartRows = await tx.read('cart_items', []);
        await tx.write('orders', existing.concat(orders));
        await tx.write('cart_items', cartRows.filter(row => !row || row.userId !== user.id));
      });
      const totalsByCurrency = {};
      for (const order of orders) if (order.amount > 0) totalsByCurrency[order.currency] = Number(((totalsByCurrency[order.currency] || 0) + order.amount).toFixed(currencyExponent(order.currency)));
      const uniqueMerchants = new Set(orders.map(order => order.businessId || 'quote-required'));
      const uniqueCurrencies = new Set(orders.filter(order => order.amount > 0).map(order => order.currency));
      return send(res, 201, { success: true, checkoutGroupId: groupId, count: orders.length, orders, totalsByCurrency, singleSettlementCompatible: !orders.some(order => order.quoteRequired) && uniqueMerchants.size === 1 && uniqueCurrencies.size === 1, checkoutStatus: orders.some(order => order.quoteRequired) ? 'quote_required' : 'payment_ready', paymentNote: 'Orders are grouped under one checkout reference. Currency totals remain separate where currencies differ; each seller and payment must pass provider settlement checks before a charge can be created.' });
    }

    if (method === 'GET' && path === '/api/experience/orders') {
      const [allOrders, allReviews] = await Promise.all([read('orders', []), read('reviews', [])]);
      const orders = allOrders.filter(row => row && row.userId === user.id).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt))).map(row => ({ ...row, reviewed: allReviews.some(review => review && review.userId === user.id && review.orderId === row.id) }));
      return send(res, 200, { count: orders.length, orders });
    }

    const orderMatch = path.match(/^\/api\/experience\/orders\/([^/]+)$/);
    if (method === 'GET' && orderMatch) {
      const order = (await read('orders', [])).find(row => row && String(row.id) === decodeURIComponent(orderMatch[1]) && row.userId === user.id);
      if (!order) return send(res, 404, { error: 'ORDER_NOT_FOUND' });
      const events = (await read('order_events', [])).filter(row => row && row.orderId === order.id && row.userId === user.id).sort((a,b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      return send(res, 200, { order, events });
    }

    if (method === 'GET' && path === '/api/experience/wallet') {
      return send(res, 200, await getWalletSummary(user.id, profile.currency || 'USD'));
    }

    if (method === 'GET' && path === '/api/experience/loyalty') {
      const rows = (await read('loyalty_ledger', [])).filter(row => row && row.userId === user.id && row.status === 'posted').sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      return send(res, 200, { points: rows.reduce((sum,row) => sum + Number(row.points || 0), 0), entries: rows.slice(0, 50), program: 'One World Points' });
    }

    if (method === 'GET' && path === '/api/experience/reviews') {
      const serviceId = cleanString(url.searchParams.get('serviceId'), 120);
      const rows = (await read('reviews', [])).filter(row => row && row.status === 'published' && (!serviceId || row.serviceId === serviceId)).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 100);
      return send(res, 200, { count: rows.length, reviews: rows.map(row => ({ id: row.id, serviceId: row.serviceId, rating: row.rating, comment: row.comment, createdAt: row.createdAt, customerName: row.customerName || 'One World customer' })) });
    }

    if (method === 'POST' && path === '/api/experience/reviews') {
      const payload = await readBody(req);
      const orderId = cleanString(payload.orderId, 120);
      const rating = Math.round(Number(payload.rating));
      if (!orderId || rating < 1 || rating > 5) return send(res, 400, { error: 'INVALID_REVIEW' });
      const order = (await read('orders', [])).find(row => row && row.id === orderId && row.userId === user.id);
      if (!order) return send(res, 404, { error: 'ORDER_NOT_FOUND' });
      if (!['completed','fulfilled','delivered'].includes(String(order.status || '').toLowerCase()) && !['completed','fulfilled','delivered'].includes(String(order.fulfillmentStatus || '').toLowerCase())) return send(res, 409, { error: 'ORDER_NOT_COMPLETED' });
      const review = { id: id('revw'), userId: user.id, orderId, serviceId: order.serviceId, businessId: order.businessId || null, rating, comment: cleanString(payload.comment, 2000), status: 'published', customerName: cleanString(profile.displayName || user.name, 80), createdAt: new Date().toISOString() };
      const outcome = await append('reviews', review, row => row && row.orderId === orderId && row.userId === user.id);
      if (!outcome.inserted) return send(res, 409, { error: 'REVIEW_ALREADY_EXISTS' });
      return send(res, 201, { success: true, review });
    }

    if (method === 'GET' && path === '/api/experience/conversations') {
      const rows = (await read('conversations', [])).filter(row => row && Array.isArray(row.participantIds) && row.participantIds.includes(user.id)).sort((a,b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      return send(res, 200, { count: rows.length, conversations: rows });
    }

    if (method === 'POST' && path === '/api/experience/conversations') {
      const payload = await readBody(req);
      const businessId = cleanString(payload.businessId, 120);
      const business = (await read('businesses', [])).find(row => row && row.id === businessId);
      if (!business || !business.userId || business.userId === user.id) return send(res, 404, { error: 'PROVIDER_NOT_FOUND' });
      const conversation = { id: id('conv'), participantIds: [user.id, business.userId], businessId, serviceId: cleanString(payload.serviceId, 120) || null, subject: cleanString(payload.subject, 160), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      await append('conversations', conversation, row => row && row.businessId === businessId && Array.isArray(row.participantIds) && row.participantIds.includes(user.id));
      const saved = (await read('conversations', [])).find(row => row && row.businessId === businessId && Array.isArray(row.participantIds) && row.participantIds.includes(user.id));
      return send(res, 201, { success: true, conversation: saved || conversation });
    }

    const messagesMatch = path.match(/^\/api\/experience\/conversations\/([^/]+)\/messages$/);
    if (messagesMatch) {
      const conversationId = decodeURIComponent(messagesMatch[1]);
      const conversation = (await read('conversations', [])).find(row => row && row.id === conversationId && Array.isArray(row.participantIds) && row.participantIds.includes(user.id));
      if (!conversation) return send(res, 404, { error: 'CONVERSATION_NOT_FOUND' });
      if (method === 'GET') {
        const messages = (await read('messages', [])).filter(row => row && row.conversationId === conversationId).sort((a,b) => String(a.createdAt).localeCompare(String(b.createdAt)));
        return send(res, 200, { count: messages.length, messages });
      }
      if (method === 'POST') {
        const payload = await readBody(req);
        const text = cleanString(payload.text, 5000);
        if (!text) return send(res, 400, { error: 'MESSAGE_REQUIRED' });
        const message = { id: id('msg'), conversationId, senderId: user.id, text, createdAt: new Date().toISOString(), delivery: 'stored' };
        await append('messages', message);
        await mutate('conversations', rows => { const row = rows.find(x => x && x.id === conversationId); if (row) row.updatedAt = message.createdAt; return rows; });
        return send(res, 201, { success: true, message });
      }
    }

    if (method === 'POST' && path === '/api/experience/sos') {
      const payload = await readBody(req);
      const lat = Number(payload.latitude), lon = Number(payload.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return send(res, 400, { error: 'VALID_LOCATION_REQUIRED' });
      const event = { id: id('sos'), userId: user.id, latitude: lat, longitude: lon, accuracyMeters: Number(payload.accuracyMeters) || null, message: cleanString(payload.message, 500), consentedAt: new Date().toISOString(), status: 'RECORDED_NOT_DISPATCHED', createdAt: new Date().toISOString() };
      await append('emergency_events', event);
      return send(res, 202, { success: true, eventId: event.id, dispatchStatus: event.status, warning: 'This records your request inside One World. It does not contact local emergency services or dispatch responders.' });
    }

    const vaultItemMatch = path.match(/^\/api\/experience\/vault\/([^/]+)$/);
    if (method === 'GET' && vaultItemMatch) {
      const itemId = decodeURIComponent(vaultItemMatch[1]);
      const item = (await read('digital_vault_items', [])).find(row => row && row.userId === user.id && row.id === itemId);
      if (!item) return send(res, 404, { error: 'VAULT_ITEM_NOT_FOUND' });
      return send(res, 200, { item: { id: item.id, title: item.title, type: item.type, ciphertext: item.ciphertext, salt: item.salt, iv: item.iv, encryption: item.encryption } });
    }

    if (method === 'GET' && path === '/api/experience/vault') {
      const items = (await read('digital_vault_items', [])).filter(row => row && row.userId === user.id).map(row => ({ id: row.id, title: row.title, type: row.type, createdAt: row.createdAt, updatedAt: row.updatedAt, encrypted: true }));
      return send(res, 200, { count: items.length, items, mode: 'client-side-encrypted-payloads' });
    }

    if (method === 'PUT' && path === '/api/experience/vault') {
      const payload = await readBody(req, 2 * 1024 * 1024);
      const encryptedPayload = cleanString(payload.ciphertext, 1500000);
      const salt = cleanString(payload.salt, 128), iv = cleanString(payload.iv, 128);
      if (!encryptedPayload || !salt || !iv || !/^[A-Za-z0-9_-]{16,128}$/.test(salt) || !/^[A-Za-z0-9_-]{12,128}$/.test(iv)) return send(res, 400, { error: 'INVALID_ENCRYPTED_VAULT_ITEM' });
      const title = cleanString(payload.title, 100) || 'Encrypted document';
      const type = cleanString(payload.type, 30) || 'document';
      const item = { id: cleanString(payload.id, 120) || id('vault'), userId: user.id, title, type, ciphertext: encryptedPayload, salt, iv, encryption: 'PBKDF2-SHA256/AES-256-GCM', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      await mutate('digital_vault_items', rows => { const i = rows.findIndex(row => row && row.userId === user.id && row.id === item.id); if (i < 0) rows.push(item); else rows[i] = { ...rows[i], ...item, createdAt: rows[i].createdAt }; return rows; });
      return send(res, 201, { success: true, item: { id: item.id, title, type, encrypted: true } });
    }

    if (method === 'DELETE' && path.startsWith('/api/experience/vault/')) {
      const itemId = decodeURIComponent(path.split('/').pop());
      let removed = false;
      await mutate('digital_vault_items', rows => rows.filter(row => { const match = row && row.userId === user.id && row.id === itemId; if (match) removed = true; return !match; }));
      return send(res, removed ? 200 : 404, removed ? { success: true } : { error: 'VAULT_ITEM_NOT_FOUND' });
    }

    if (method === 'POST' && path === '/api/experience/concierge') {
      const payload = await readBody(req);
      const prompt = cleanString(payload.prompt, 4000);
      if (!prompt) return send(res, 400, { error: 'PROMPT_REQUIRED' });
      const q = prompt.toLowerCase();
      const keywords = q.split(/\s+/).filter(word => word.length > 1);
      const matches = (serviceIndex.services || []).map(service => ({ service, score: keywords.reduce((n, word) => n + (`${service.name} ${service.description} ${service.category} ${service.domain}`.toLowerCase().includes(word) ? 1 : 0), 0) })).filter(row => row.score > 0).sort((a,b) => b.score - a.score).slice(0, 8).map(row => row.service);
      if (!process.env.OPENAI_API_KEY) return send(res, 200, { mode: 'catalog_assisted_fallback', message: 'AI agent provider is not configured. These are local catalog matches, not an AI-generated or executed booking.', matches: matches.map(item => ({ id: item.id, name: item.name, domain: item.domain, url: `service.html?id=${encodeURIComponent(item.id)}` })), execution: 'NO_ACTION_TAKEN' });
      const model = process.env.OWM_AI_MODEL || 'gpt-4.1-mini';
      const response = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, input: [{ role: 'system', content: 'You are One World Matrix travel and services concierge. Produce a concise structured plan in the user language. You may recommend catalog services and list missing details. Never claim to have booked, paid, contacted a provider or verified availability. Never initiate financial or medical decisions. Output JSON with summary, steps, missingInformation, recommendedServiceIds.' }, { role: 'user', content: `Available service catalog: ${matches.map(item => `${item.id}: ${item.name} (${item.domain})`).join('\n')}\nUser request: ${prompt}` }], text: { format: { type: 'json_object' } } }), signal: AbortSignal.timeout(30000) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return send(res, 502, { error: 'AI_PROVIDER_ERROR', message: data.error?.message || `OpenAI returned ${response.status}` });
      const outputText = (data.output || []).flatMap(item => item.content || []).find(item => item.type === 'output_text')?.text || '';
      let plan;
      try { plan = JSON.parse(outputText); } catch { plan = { summary: outputText, steps: [], missingInformation: [], recommendedServiceIds: matches.map(x => x.id) }; }
      return send(res, 200, { mode: 'agentic_plan', model, plan, execution: 'PLAN_ONLY_REQUIRES_USER_APPROVAL', requestId: data.id || null });
    }

    if (method === 'GET' && path === '/api/experience/esim/catalog') {
      if (!integrationStatus().commerce.esimGo) return send(res, 503, { error: 'ESIM_PROVIDER_NOT_CONFIGURED', provider: 'esim-go' });
      const response = await fetch('https://api.esim-go.com/v2.5/catalogue', { headers: { 'X-API-Key': process.env.ESIM_GO_API_KEY, 'Accept': 'application/json' }, signal: AbortSignal.timeout(15000) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return send(res, 502, { error: 'ESIM_PROVIDER_ERROR', message: data.message || `eSIM Go returned ${response.status}` });
      return send(res, 200, { provider: 'esim-go', catalogue: data, transactional: false });
    }

    if (method === 'POST' && path === '/api/experience/esim/validate') {
      const payload = await readBody(req);
      if (!integrationStatus().commerce.esimGo) return send(res, 503, { error: 'ESIM_PROVIDER_NOT_CONFIGURED', provider: 'esim-go' });
      const item = cleanString(payload.item, 120);
      const quantity = Math.max(1, Math.min(10, Math.floor(Number(payload.quantity) || 1)));
      if (!item) return send(res, 400, { error: 'ESIM_BUNDLE_REQUIRED' });
      const response = await fetch('https://api.esim-go.com/v2.5/orders', { method: 'POST', headers: { 'X-API-Key': process.env.ESIM_GO_API_KEY, 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify({ type: 'validate', quantity, item }), signal: AbortSignal.timeout(15000) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return send(res, 502, { error: 'ESIM_VALIDATION_FAILED', message: data.message || `eSIM Go returned ${response.status}` });
      return send(res, 200, { provider: 'esim-go', validation: data, transactionCreated: false });
    }

    return send(res, 404, { error: 'EXPERIENCE_ENDPOINT_NOT_FOUND' });
  }

  // Sumsub sends this webhook outside of a user session. Validate its digest before mutation.
  if (method === 'POST' && path === '/api/experience/kyc/webhook') {
    const secret = process.env.SUMSUB_WEBHOOK_SECRET || '';
    if (!secret) return send(res, 503, { error: 'KYC_WEBHOOK_NOT_CONFIGURED' });
    const chunks = [];
    let size = 0;
    const raw = await new Promise((resolve, reject) => {
      req.on('data', chunk => { size += chunk.length; if (size > 1024 * 1024) { reject(new Error('Payload too large')); req.destroy(); } else chunks.push(Buffer.from(chunk)); });
      req.on('end', () => resolve(Buffer.concat(chunks)));
      req.on('error', reject);
    });
    const algorithm = String(req.headers['x-payload-digest-alg'] || 'HMAC_SHA256_HEX').toUpperCase();
    const digest = String(req.headers['x-payload-digest'] || '').toLowerCase();
    const algorithmMap = { HMAC_SHA1_HEX: 'sha1', HMAC_SHA256_HEX: 'sha256', HMAC_SHA512_HEX: 'sha512' };
    const cryptoAlgorithm = algorithmMap[algorithm];
    if (!cryptoAlgorithm) return send(res, 400, { error: 'UNSUPPORTED_KYC_WEBHOOK_ALGORITHM' });
    const expected = crypto.createHmac(cryptoAlgorithm, secret).update(raw).digest('hex').toLowerCase();
    const a = Buffer.from(digest, 'hex'), b = Buffer.from(expected, 'hex');
    if (!digest || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return send(res, 401, { error: 'INVALID_KYC_WEBHOOK_SIGNATURE' });
    let event;
    try { event = JSON.parse(raw.toString('utf8')); } catch { return send(res, 400, { error: 'INVALID_WEBHOOK_JSON' }); }
    if (event.type && event.type !== 'applicantReviewed') return send(res, 200, { received: true, ignored: true });
    const externalId = cleanString(event.externalUserId || event.applicantId || event.applicant?.externalUserId, 150);
    const reviewAnswer = cleanString(event.reviewResult?.reviewAnswer || event.reviewStatus, 40).toLowerCase();
    const nextStatus = reviewAnswer === 'green' || reviewAnswer === 'completed' ? 'verified' : reviewAnswer === 'red' ? 'rejected' : 'in_review';
    if (externalId) {
      const applications = await read('kyc_applications', []);
      const match = applications.find(row => row && row.providerApplicantId === externalId);
      if (match) {
        await mutate('kyc_applications', rows => { const row = rows.find(x => x && x.id === match.id); if (row) { row.status = nextStatus; row.updatedAt = new Date().toISOString(); row.reviewResultCode = cleanString(event.reviewResult?.reviewRejectType || event.reviewResult?.clientComment, 150) || null; } return rows; });
        await mutate('user_profiles', rows => { const row = rows.find(x => x && x.userId === match.userId); if (row) { row.kycStatus = nextStatus; row.updatedAt = new Date().toISOString(); } return rows; });
      }
    }
    return send(res, 200, { received: true });
  }

  return false;
}

async function experience2026Route(req, res) {
  try { return await route(req, res); }
  catch (error) {
    const status = Number(error.status) || 500;
    if (status >= 500) console.error(JSON.stringify({ event: 'experience_2026_route_error', code: error.code || 'EXPERIENCE_ROUTE_ERROR', path: new URL(req.url, 'http://localhost').pathname, timestamp: new Date().toISOString() }));
    return send(res, status, { error: status >= 500 ? 'EXPERIENCE_INTERNAL_ERROR' : error.message, message: status >= 500 ? 'The request could not be completed.' : error.message });
  }
}

module.exports = { experience2026Route, integrationStatus };
