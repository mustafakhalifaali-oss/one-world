'use strict';

const DEFAULTS = {
  escoBaseUrl: process.env.OW_ESCO_BASE_URL || 'https://ec.europa.eu/esco/api',
  escoVersion: process.env.OW_ESCO_VERSION || '1.2.1',
  onetBaseUrl: process.env.OW_ONET_BASE_URL || 'https://api-v2.onetcenter.org',
  onetApiKey: process.env.ONET_API_KEY || '',
  timeoutMs: Number(process.env.OW_PROVIDER_TIMEOUT_MS || 12000)
};

function clean(v) { return String(v == null ? '' : v).trim(); }
function arr(v) { return Array.isArray(v) ? v : (v ? [v] : []); }
function tokens(v) { return clean(v).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 1); }

async function getJson(url, options = {}, timeoutMs = DEFAULTS.timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal, headers: { accept: 'application/json', ...(options.headers || {}) } });
    const text = await res.text();
    let body; try { body = JSON.parse(text); } catch { body = { raw: text }; }
    if (!res.ok) throw new Error(`HTTP_${res.status}:${JSON.stringify(body).slice(0,500)}`);
    return body;
  } finally { clearTimeout(timer); }
}

function normalizeEsco(body) {
  const items = arr(body?._embedded?.results || body?.results || body?.occupation || body?.concepts || body?.items);
  return items.map((x, i) => ({
    source: 'ESCO',
    id: x.uri || x.id || x.code || `esco-${i}`,
    title: x.preferredLabel || x.title || x.label || x.altLabel || '',
    description: x.description || x.scopeNote || '',
    uri: x.uri || null,
    raw: x
  })).filter(x => x.title || x.uri);
}

function normalizeOnet(body) {
  const items = arr(body?.occupation || body?.occupations || body?.element);
  return items.map((x, i) => ({
    source: 'ONET',
    id: x.code || x.id || `onet-${i}`,
    title: x.title || x.name || '',
    description: x.description || '',
    uri: x.href || null,
    tags: x.tags || {},
    raw: x
  })).filter(x => x.title || x.id);
}

async function escoSearch({ keyword, type = 'occupation', language = 'en' }) {
  if (!clean(keyword)) throw new Error('keyword is required');
  const u = new URL(`${DEFAULTS.escoBaseUrl.replace(/\/$/, '')}/search`);
  u.searchParams.set('text', clean(keyword));
  u.searchParams.set('type', type);
  u.searchParams.set('language', language);
  u.searchParams.set('selectedVersion', DEFAULTS.escoVersion);
  const body = await getJson(u.toString());
  return { provider: 'ESCO', retrievedAt: new Date().toISOString(), items: normalizeEsco(body), raw: body };
}

async function onetSearch({ keyword }) {
  if (!clean(keyword)) throw new Error('keyword is required');
  if (!DEFAULTS.onetApiKey) return { provider: 'ONET', state: 'BLOCKED_MISSING_CREDENTIAL', items: [], reason: 'ONET_API_KEY is not configured' };
  const u = new URL(`${DEFAULTS.onetBaseUrl.replace(/\/$/, '')}/online/search`);
  u.searchParams.set('keyword', clean(keyword));
  const body = await getJson(u.toString(), { headers: { 'X-API-Key': DEFAULTS.onetApiKey } });
  return { provider: 'ONET', retrievedAt: new Date().toISOString(), items: normalizeOnet(body), raw: body };
}

async function onetOccupation({ code }) {
  if (!clean(code)) throw new Error('code is required');
  if (!DEFAULTS.onetApiKey) return { provider: 'ONET', state: 'BLOCKED_MISSING_CREDENTIAL', item: null, reason: 'ONET_API_KEY is not configured' };
  const u = `${DEFAULTS.onetBaseUrl.replace(/\/$/, '')}/online/occupations/${encodeURIComponent(clean(code))}/`;
  const body = await getJson(u, { headers: { 'X-API-Key': DEFAULTS.onetApiKey } });
  return { provider: 'ONET', retrievedAt: new Date().toISOString(), item: body };
}

function scoreItem(item, queryTokens, skillTokens) {
  const hay = tokens(`${item.title} ${item.description}`);
  const qHits = queryTokens.filter(t => hay.includes(t)).length;
  const sHits = skillTokens.filter(t => hay.includes(t)).length;
  const base = queryTokens.length ? qHits / queryTokens.length : 0;
  const skill = skillTokens.length ? sHits / skillTokens.length : 0;
  return Number((0.65 * base + 0.35 * skill).toFixed(4));
}

async function matchCareer({ keyword, skills = [], language = 'en' }) {
  const query = clean(keyword);
  if (!query) throw new Error('keyword is required');
  const skillText = arr(skills).join(' ');
  const [esco, onet] = await Promise.allSettled([
    escoSearch({ keyword: query, type: 'occupation', language }),
    onetSearch({ keyword: query })
  ]);
  const results = [];
  if (esco.status === 'fulfilled') results.push(...esco.value.items.map(x => ({ ...x, score: scoreItem(x, tokens(query), tokens(skillText)) })));
  if (onet.status === 'fulfilled') results.push(...onet.value.items.map(x => ({ ...x, score: scoreItem(x, tokens(query), tokens(skillText)) })));
  results.sort((a,b) => b.score - a.score || a.title.localeCompare(b.title));
  return {
    capability: 'CAREER_OCCUPATION_SKILL_MATCHING',
    state: results.length ? 'EXECUTED' : 'NO_PROVIDER_RESULTS',
    transactional: false,
    vacancySearch: false,
    note: 'This adapter matches occupations/skills using official taxonomies. It does not fabricate or claim live job vacancies.',
    providers: { esco: esco.status, onet: onet.status },
    results: results.slice(0, 50),
    retrievedAt: new Date().toISOString()
  };
}

async function route(req, res) {
  const u = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (!u.pathname.startsWith('/api/runtime/work-economy/career')) return false;
  const send = (status, body) => { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); res.end(JSON.stringify(body)); };
  try {
    if (req.method === 'GET' && u.pathname === '/api/runtime/work-economy/career/search') {
      const keyword = u.searchParams.get('keyword') || u.searchParams.get('q') || '';
      const language = u.searchParams.get('language') || 'en';
      const [esco, onet] = await Promise.allSettled([escoSearch({ keyword, type: 'occupation', language }), onetSearch({ keyword })]);
      return send(200, { capability:'CAREER_OCCUPATION_DISCOVERY', transactional:false, results:{ esco: esco.status==='fulfilled'?esco.value: {state:'ERROR',error:esco.reason?.message}, onet: onet.status==='fulfilled'?onet.value:{state:'ERROR',error:onet.reason?.message}}, retrievedAt:new Date().toISOString() });
    }
    if (req.method === 'POST' && u.pathname === '/api/runtime/work-economy/career/match') {
      let raw=''; for await (const c of req) raw += c; const body = raw ? JSON.parse(raw) : {};
      return send(200, await matchCareer(body));
    }
    if (req.method === 'GET' && /^\/api\/runtime\/work-economy\/career\/onet\/.+/.test(u.pathname)) {
      const code = decodeURIComponent(u.pathname.split('/').pop());
      return send(200, await onetOccupation({code}));
    }
    return false;
  } catch (e) { return send(502, { state:'PROVIDER_ERROR', error:e.message, transactional:false }); }
}

module.exports = { route, escoSearch, onetSearch, onetOccupation, matchCareer, DEFAULTS };
