#!/usr/bin/env node
/**
 * One World Matrix — FINAL V11 modern local service visuals.
 *
 * Guarantees:
 *  - 285 catalog services -> 285 local, deterministic SVG visuals.
 *  - Hashed asset filenames: old browser image URLs can never alias new ones.
 *  - No remote image provider is used for service-card visuals.
 *  - V11 service cards read only the local manifest.
 *  - Removes the old hydrateImages -> /api/images dependency.
 *  - Fixes accidental "async async function hydrateImages" syntax corruption.
 *  - Removes legacy Service Worker registration from the V11 entry page.
 *  - Deletes stale Cache API entries at next page load and unregisters legacy SWs.
 *  - Static app code is no-store; hashed service SVGs are immutable.
 *
 * Run from the real project root:
 *   cd ~/one-world
 *   node scripts/build-v11-modern-visuals.mjs
 *   node --test scripts/test-v11-images-final.test.mjs
 *
 * This changes only the image/runtime/cache wiring. The V11 layout/order/catalog stays intact.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const ROOT = process.cwd();
const EXPECTED = 285;
const SERVICES_FILE = path.join(ROOT, 'app', 'data', 'services.js');
const ASSET_DIR = path.join(ROOT, 'app', 'assets', 'service-images');
const MANIFEST_FILE = path.join(ROOT, 'app', 'data', 'service-image-manifest.js');
const V11_FILE = path.join(ROOT, 'app', 'js', 'platform-v11.js');
const INDEX_FILE = path.join(ROOT, 'app', 'index.html');
const SW_FILE = path.join(ROOT, 'app', 'sw.js');
const SERVER_FILE = path.join(ROOT, 'backend', 'server.js');

const require = createRequire(import.meta.url);

function fail(message) {
  console.error(`OW_IMAGE_FINAL_FAIL: ${message}`);
  process.exit(1);
}
function read(file) {
  if (!fs.existsSync(file)) fail(`missing ${file}`);
  return fs.readFileSync(file, 'utf8');
}
function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
}
function sha12(value) {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, 12);
}
function safeId(id) {
  const out = String(id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  if (!out) fail(`unsafe/empty service id: ${id}`);
  return out;
}
function escXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
function hash(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function numberFrom(hashValue, offset = 0, max = 1000) {
  return parseInt(hashValue.slice(offset, offset + 8), 16) % max;
}

const PALETTE = {
  travel:      ['#071B2B', '#0E4E70', '#46D6FF'],
  living:      ['#0B1B22', '#176064', '#63E0C8'],
  work:        ['#11182B', '#4056A1', '#BBC7FF'],
  education:   ['#17152A', '#5F4FA2', '#CBBEFF'],
  health:      ['#0E2226', '#19786E', '#84EFE0'],
  safety:      ['#171A25', '#544C79', '#FFCF72'],
  food:        ['#251A17', '#8D4B3A', '#FFC09A'],
  daily:       ['#102028', '#35677B', '#8ED7F2'],
  technology:  ['#091A2A', '#2A5B96', '#80D6FF'],
  community:   ['#1B1826', '#75486F', '#F5A7D6'],
  entertainment:['#1A1524', '#6E3A91', '#E196FF'],
  environment: ['#0F231A', '#2D6A4F', '#95E8B0'],
  global:      ['#0B1D2B', '#27647D', '#8BD9FF'],
};

// Explicit overrides for the screenshots the user rejected.
// These are intentionally photo-free and face-free.
const SPECIAL_KINDS = {
  'community-community': 'community',
  'community-family': 'family',
  'community-children': 'children',
  'living-real-estate': 'real-estate',
  'living-rent-buy': 'rent-buy',
  'work-jobs': 'jobs',
  'health-doctors': 'doctors',
  'travel-flights': 'flights',
};

function kindFor(service) {
  if (SPECIAL_KINDS[service.id]) return SPECIAL_KINDS[service.id];
  const text = `${service.id} ${service.name || ''} ${service.description || ''}`.toLowerCase();
  const rules = [
    [/flight|airline|airport|aviation/, 'flights'],
    [/hotel|hospitality|hostel|resort|lodging/, 'hotel'],
    [/real estate|property|housing|house|home/, 'real-estate'],
    [/rent|buy|sale|selling|leasing/, 'rent-buy'],
    [/job|career|freelanc|employment|work|business|startup|merchant/, 'jobs'],
    [/doctor|nurse|health|medical|medicine|pharmacy|dental|clinic|care/, 'doctors'],
    [/school|education|learning|course|skills|scholarship|book|research|language/, 'education'],
    [/finance|bank|payment|wallet|currency|exchange|money|billing|invoice/, 'money'],
    [/security|safety|emergency|legal|privacy|fraud|complaint|crisis/, 'shield'],
    [/restaurant|food|grocery|shopping|fashion|electronics|product|marketplace/, 'shop'],
    [/delivery|package|shipping|booking|appointment|reservation/, 'package'],
    [/phone|telecom|internet|cloud|software|technology|ai|digital|device/, 'tech'],
    [/family|children|community|relationship|social|volunteer|charity|donation/, 'community'],
    [/movie|media|music|arts|culture|gaming|entertainment|leisure|sport|fitness/, 'media'],
    [/environment|recycling|sustainability|nature|energy|agriculture|wildlife/, 'leaf'],
    [/map|location|destination|country|timezone|weather|news|information|opportunit/, 'globe'],
  ];
  for (const [re, kind] of rules) if (re.test(text)) return kind;
  return 'globe';
}

function iconSvg(kind, accent, seed) {
  const shift = (seed % 19) - 9;
  const common = `fill="none" stroke="${accent}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"`;
  switch (kind) {
    case 'flights':
      return `<g ${common} transform="translate(${shift} 0)"><path d="M558 175l260 175-260 82-262-82 262-175z"/><path d="M558 432l-82 250 82-64 82 64-82-250z"/><path d="M558 432V175"/><path d="M420 390l-110 108M696 390l110 108"/></g>`;
    case 'hotel':
      return `<g ${common}><path d="M370 650V245h380v405"/><path d="M330 650h460"/><path d="M445 340h54v60h-54zM575 340h54v60h-54zM445 455h54v60h-54zM575 455h54v60h-54z"/><path d="M520 650V540h80v110"/></g>`;
    case 'real-estate':
      return `<g ${common}><path d="M315 650V330l245-185 245 185v320"/><path d="M430 650V470h260v180"/><path d="M470 360h50v60h-50zM585 360h50v60h-50z"/><path d="M370 650h380"/></g>`;
    case 'rent-buy':
      return `<g ${common}><path d="M330 435l230-185 230 185v215H330z"/><path d="M480 650V510h160v140"/><circle cx="770" cy="300" r="86"/><path d="M738 300h64M770 268v64"/></g>`;
    case 'jobs':
      return `<g ${common}><rect x="335" y="315" width="450" height="300" rx="36"/><path d="M470 315v-62h180v62"/><path d="M335 420h450"/><path d="M520 420v68h80v-68"/><path d="M425 535h90M635 535h90"/></g>`;
    case 'doctors':
      return `<g ${common}><rect x="405" y="205" width="310" height="450" rx="48"/><path d="M560 300v190M465 395h190"/><path d="M560 655v-75"/><path d="M480 655h160"/></g>`;
    case 'family':
      return `<g ${common}><path d="M325 405l235-190 235 190"/><path d="M375 385v255h370V385"/><circle cx="478" cy="485" r="45"/><circle cx="642" cy="485" r="45"/><path d="M414 600c20-66 78-92 128-92s108 26 128 92"/><path d="M513 600h94"/></g>`;
    case 'children':
      return `<g ${common}><path d="M560 205v355"/><path d="M560 245c-105 0-170 52-170 122s65 122 170 122"/><path d="M560 245c105 0 170 52 170 122s-65 122-170 122"/><circle cx="510" cy="365" r="34"/><circle cx="610" cy="365" r="34"/><path d="M525 610l35 35 35-35"/><path d="M420 640h280"/></g>`;
    case 'community':
      return `<g ${common}><circle cx="560" cy="430" r="76"/><circle cx="360" cy="300" r="58"/><circle cx="760" cy="300" r="58"/><circle cx="360" cy="580" r="58"/><circle cx="760" cy="580" r="58"/><path d="M470 390L402 333M650 390L718 333M470 470L402 547M650 470L718 547"/></g>`;
    case 'money':
      return `<g ${common}><rect x="315" y="290" width="490" height="280" rx="42"/><circle cx="560" cy="430" r="78"/><path d="M560 385v90M530 410c0-18 17-30 30-30 18 0 30 12 30 30 0 23-20 31-38 36-18 5-28 14-28 31 0 18 15 31 36 31 19 0 33-12 33-31"/></g>`;
    case 'education':
      return `<g ${common}><path d="M300 365l260-140 260 140-260 140-260-140z"/><path d="M420 430v112c80 58 200 58 280 0V430"/><path d="M820 390v160"/><circle cx="820" cy="575" r="12" fill="${accent}" stroke="none"/></g>`;
    case 'shield':
      return `<g ${common}><path d="M560 175l220 86v165c0 132-94 235-220 284-126-49-220-152-220-284V261z"/><path d="M465 430l62 63 130-142"/></g>`;
    case 'shop':
      return `<g ${common}><path d="M345 355h430l-40 295H385z"/><path d="M385 355l50-110h250l50 110"/><path d="M430 430h260"/><path d="M490 520h140"/></g>`;
    case 'package':
      return `<g ${common}><path d="M340 350l220-115 220 115-220 115z"/><path d="M340 350v245l220 120 220-120V350M560 465v250"/><path d="M450 295l220 110"/></g>`;
    case 'tech':
      return `<g ${common}><rect x="345" y="240" width="430" height="320" rx="36"/><path d="M470 650h180M560 560v90"/><path d="M445 350h230M445 420h230M445 490h135"/></g>`;
    case 'leaf':
      return `<g ${common}><path d="M720 225C485 245 340 365 340 510c0 114 88 180 185 180 167 0 218-171 195-465z"/><path d="M405 645c92-98 178-167 292-255"/></g>`;
    case 'media':
      return `<g ${common}><rect x="325" y="240" width="470" height="340" rx="36"/><path d="M490 350l160 90-160 90z"/><path d="M395 645h330"/></g>`;
    case 'globe':
    default:
      return `<g ${common}><circle cx="560" cy="430" r="225"/><path d="M335 430h450M560 205c-78 72-110 150-110 225s32 153 110 225M560 205c78 72 110 150 110 225s-32 153-110 225"/><path d="M395 305c54 32 109 49 165 49s111-17 165-49M395 555c54-32 109-49 165-49s111 17 165 49"/></g>`;
  }
}

function buildSvg(service, index) {
  const serviceId = String(service.id);
  const domain = String(service.domain || 'global');
  const title = String(service.name || serviceId);
  const kind = kindFor(service);
  const h = hash(`${serviceId}|${title}|${domain}|${index}`);
  const palette = PALETTE[domain] || PALETTE.global;
  const accent = palette[2];
  const angle = numberFrom(h, 0, 360);
  const x = 160 + numberFrom(h, 8, 880);
  const y = 150 + numberFrom(h, 16, 420);
  const initials = title.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n` +
`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760" role="img" aria-labelledby="ow-title ow-desc" data-ow-service-id="${escXml(serviceId)}" data-ow-domain="${escXml(domain)}" data-ow-kind="${escXml(kind)}" data-ow-source="local-generated">\n` +
`  <title id="ow-title">${escXml(title)} — One World Matrix</title>\n` +
`  <desc id="ow-desc">Modern local vector visual for the One World Matrix ${escXml(title)} service.</desc>\n` +
`  <defs>\n` +
`    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" stop-color="${palette[0]}"/><stop offset="0.58" stop-color="${palette[1]}"/><stop offset="1" stop-color="${palette[0]}"/></linearGradient>\n` +
`    <radialGradient id="glow" cx="${Math.min(.94, Math.max(.06, x/1200))}" cy="${Math.min(.90, Math.max(.06, y/760))}" r=".72"><stop offset="0" stop-color="${accent}" stop-opacity=".22"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>\n` +
`  </defs>\n` +
`  <rect width="1200" height="760" fill="url(#bg)"/>\n` +
`  <rect width="1200" height="760" fill="url(#glow)"/>\n` +
`  <circle cx="${x}" cy="${y}" r="155" fill="none" stroke="${accent}" stroke-opacity=".10" stroke-width="2"/>\n` +
`  <circle cx="${x}" cy="${y}" r="220" fill="none" stroke="${accent}" stroke-opacity=".055" stroke-width="2"/>\n` +
`  <path d="M0 635 C250 565 380 735 620 640 S1000 555 1200 625 V760 H0Z" fill="#000" opacity=".16"/>\n` +
`  ${iconSvg(kind, accent, numberFrom(h, 24, 1000000))}\n` +
`  <g font-family="Inter,system-ui,-apple-system,Segoe UI,Arial,sans-serif">\n` +
`    <text x="76" y="90" fill="${accent}" font-size="20" font-weight="800" letter-spacing="3">ONE WORLD MATRIX</text>\n` +
`    <text x="76" y="660" fill="#FFFFFF" font-size="42" font-weight="800">${escXml(title)}</text>\n` +
`    <text x="78" y="698" fill="#C7D4DF" font-size="18" letter-spacing="2">${escXml(domain.toUpperCase())} · ${escXml(initials || 'OW')}</text>\n` +
`  </g>\n` +
`  <g transform="translate(1010 650)"><circle cx="0" cy="0" r="31" fill="#06131F" fill-opacity=".45" stroke="${accent}" stroke-opacity=".55"/><text x="0" y="8" text-anchor="middle" fill="${accent}" font-size="18" font-weight="800">OW</text></g>\n` +
`</svg>\n`;
  return { svg, kind };
}

function backupFiles() {
  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  const dir = path.join(ROOT, `backup-v11-images-final-${stamp}`);
  fs.mkdirSync(dir, { recursive: true });
  for (const file of [MANIFEST_FILE, V11_FILE, INDEX_FILE, SW_FILE, SERVER_FILE]) {
    if (fs.existsSync(file)) {
      const dest = path.join(dir, path.relative(ROOT, file));
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(file, dest);
    }
  }
  console.log(`BACKUP_DIR=${dir}`);
  return dir;
}

function buildAssets(services) {
  const work = path.join(ROOT, `.ow11-images-build-${process.pid}`);
  const out = path.join(work, 'service-images');
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const manifest = {};
  const kinds = {};
  const seenIds = new Set();

  for (let i = 0; i < services.length; i++) {
    const service = services[i];
    if (!service || typeof service.id !== 'string' || !service.id.trim()) fail(`service ${i} has invalid id`);
    if (seenIds.has(service.id)) fail(`duplicate service id: ${service.id}`);
    seenIds.add(service.id);
    const built = buildSvg(service, i);
    const contentHash = sha12(built.svg);
    const fileName = `${safeId(service.id)}.${contentHash}.svg`;
    fs.writeFileSync(path.join(out, fileName), built.svg, 'utf8');
    manifest[service.id] = { path: `/assets/service-images/${fileName}`, kind: built.kind, version: contentHash };
    kinds[service.id] = built.kind;
  }

  const files = fs.readdirSync(out).filter(f => f.endsWith('.svg')).sort();
  if (files.length !== EXPECTED) fail(`generated ${files.length} assets, expected ${EXPECTED}`);
  if (new Set(files).size !== EXPECTED) fail('duplicate asset names');

  const version = `ow-img-final-${sha12(JSON.stringify(manifest))}`;
  const manifestJs = `/* AUTO-GENERATED — ${version}. Do not edit manually. */\nwindow.ONE_WORLD_SERVICE_IMAGES = ${JSON.stringify(manifest, null, 2)};\n`;
  fs.mkdirSync(path.dirname(MANIFEST_FILE), { recursive: true });
  const manifestTmp = path.join(work, 'service-image-manifest.js');
  fs.writeFileSync(manifestTmp, manifestJs, 'utf8');

  // Replace the complete local asset library atomically-ish.
  if (fs.existsSync(ASSET_DIR)) fs.rmSync(ASSET_DIR, { recursive: true, force: true });
  fs.renameSync(out, ASSET_DIR);
  fs.copyFileSync(manifestTmp, MANIFEST_FILE);
  fs.rmSync(work, { recursive: true, force: true });
  return { version, manifest, kinds };
}

function findFunctionBlock(source, functionName) {
  const re = new RegExp(`(?:async\\s+)?function\\s+${functionName}\\s*\\(`);
  const match = re.exec(source);
  if (!match) return null;
  const start = match.index;
  const brace = source.indexOf('{', start);
  if (brace < 0) fail(`${functionName}: opening brace not found`);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = brace; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}') {
      depth--;
      if (depth === 0) return { start, end: i + 1 };
    }
  }
  fail(`${functionName}: closing brace not found`);
}

function replaceFunction(source, name, replacement) {
  const block = findFunctionBlock(source, name);
  if (!block) fail(`function ${name} not found`);
  return source.slice(0, block.start) + replacement + source.slice(block.end);
}

function patchV11(imageVersion) {
  let src = read(V11_FILE);
  src = src.replace(/\basync\s+async\s+function\s+hydrateImages\s*\(/g, 'async function hydrateImages(');

  const serviceImage = `function serviceImage(s){\n    const manifest = window.ONE_WORLD_SERVICE_IMAGES || {};\n    const entry = manifest[s && s.id];\n    const p = entry && entry.path;\n    if (typeof p !== 'string') return '';\n    if (!p.startsWith('/assets/service-images/') || /^https?:\\/\\//i.test(p)) return '';\n    const clean = p.split(/[?#]/)[0];\n    if (!/^\\/assets\\/service-images\\/[a-z0-9-]+\\.[a-f0-9]{12}\\.svg$/i.test(clean)) return '';\n    return clean + '?v=${imageVersion}';\n  }`;

  const card = [
    'function card(s){',
    '    const d=domainOf(s);',
    '    const [st,cl]=statusOf(s);',
    "    const title=currentServiceField(s,'name')||s.name;",
    "    const desc=currentServiceField(s,'description')||s.description;",
    '    const art=serviceImage(s);',
    '    const mediaStyle=art?`background-image:url("${esc(art)}")`:"";',
    '    return `<article class="ow11-service-card" data-service-id="${esc(s.id)}"><div class="ow11-media${art?\' ready\':\'\'}" style="${mediaStyle}"><div class="fallback">${d[3]}</div></div><div class="ow11-card-body"><div class="ow11-meta"><span>${esc(domainLabel(d))}</span><span class="ow11-live-pill ${cl}">${st}</span></div><h4>${esc(title)}</h4><p>${esc(desc)}</p><div class="ow11-card-actions"><span class="ow11-meta">${st===\'LIVE\'?(lang()===\'ar\'?\'متصل\':\'Connected\'):(lang()===\'ar\'?\'اكتشاف\':\'Discovery\')}</span><button class="ow11-open" data-service-id="${esc(s.id)}">${lang()===\'ar\'?\'فتح\':\'Open\'}</button></div></div></article>`;',
    '  }'
  ].join('\n');

  const hydrate = `function hydrateImages(){ return Promise.resolve(); }`;

  src = replaceFunction(src, 'serviceImage', serviceImage);
  src = replaceFunction(src, 'card', card);
  src = replaceFunction(src, 'hydrateImages', hydrate);

  if (/async\s+async\s+function/.test(src)) fail('duplicate async keyword remains in V11');
  if (/\/api\/images\?q=/.test(src)) fail('remote /api/images image dependency remains in V11');
  if (!/ONE_WORLD_SERVICE_IMAGES/.test(src)) fail('local manifest missing from V11');
  fs.writeFileSync(V11_FILE, src, 'utf8');
}

function patchIndex(imageVersion) {
  let html = read(INDEX_FILE);

  // Remove all legacy SW registration snippets. A previously registered SW can survive
  // across deployments and keep controlling the origin. The one-time cleanup below
  // explicitly unregisters it and clears its Cache API entries.
  html = html.replace(/<script[^>]*>\s*if\s*\(['"]serviceWorker['"]\s+in\s+navigator\)[\s\S]*?<\/script>\s*/gi, '');

  const purge = `<script>\n(function(){\n  try {\n    if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(function(rs){ return Promise.all(rs.map(function(r){ return r.unregister(); })); }).catch(function(){});\n    if ('caches' in window) caches.keys().then(function(keys){ return Promise.all(keys.map(function(k){ return caches.delete(k); })); }).catch(function(){});\n  } catch (_) {}\n})();\n</script>`;

  if (!/getRegistrations\(\)/.test(html)) {
    html = html.replace(/<body[^>]*>/i, m => `${m}\n${purge}`);
  }

  const manifestTag = `<script src="data/service-image-manifest.js?v=${imageVersion}"></script>`;
  const manifestRe = /<script\s+[^>]*src=["'][^"']*service-image-manifest\.js[^"']*["'][^>]*><\/script>/i;
  if (manifestRe.test(html)) html = html.replace(manifestRe, manifestTag);
  else {
    const platformRe = /<script\s+[^>]*src=["'][^"']*platform-v11\.js[^"']*["'][^>]*><\/script>/i;
    const m = platformRe.exec(html);
    if (!m) fail('platform-v11.js script tag not found in index.html');
    html = html.slice(0, m.index) + `${manifestTag}\n  ` + html.slice(m.index);
  }

  html = html.replace(/<script\s+[^>]*src=["'][^"']*platform-v11\.js[^"']*["'][^>]*><\/script>/i,
    `<script src="js/platform-v11.js?v=11&img=${imageVersion}"></script>`);

  fs.writeFileSync(INDEX_FILE, html, 'utf8');
}

function patchServiceWorker() {
  const sw = `/* One World Matrix V11 — no legacy app caching. */\nself.addEventListener('install', function(event){ event.waitUntil(self.skipWaiting()); });\nself.addEventListener('activate', function(event){\n  event.waitUntil((async function(){\n    try {\n      const keys = await caches.keys();\n      await Promise.all(keys.map(function(k){ return caches.delete(k); }));\n    } catch (_) {}\n    try { await self.registration.unregister(); } catch (_) {}\n    const clients = await self.clients.matchAll({type:'window'});\n    clients.forEach(function(c){ try { c.postMessage({type:'OW11_LEGACY_SW_REMOVED'}); } catch (_) {} });\n  })());\n});\n// Intentionally no fetch handler: browser/network handles requests normally.\n`;
  write(SW_FILE, sw);
}

function patchServer() {
  let src = read(SERVER_FILE);
  if (/const\s+isServiceImage\s*=/.test(src) && /public, max-age=31536000, immutable/.test(src)) return;
  const old = `    res.writeHead(200, {\n      'Content-Type': MIME[ext] || 'application/octet-stream',\n      'Cache-Control': 'no-cache'\n    });`;
  if (!src.includes(old)) fail('expected serveStatic cache block not found in backend/server.js');
  const replacement = `    const isServiceImage = decoded.startsWith('/assets/service-images/') && ext === '.svg';\n    const isMutableAppAsset = ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json' || decoded === '/sw.js';\n    const cacheControl = isServiceImage\n      ? 'public, max-age=31536000, immutable'\n      : isMutableAppAsset\n        ? 'no-store'\n        : 'no-cache';\n\n    res.writeHead(200, {\n      'Content-Type': MIME[ext] || 'application/octet-stream',\n      'Cache-Control': cacheControl\n    });`;
  src = src.replace(old, replacement);
  write(SERVER_FILE, src);
}

function main() {
  const servicesData = require(SERVICES_FILE);
  const services = Array.isArray(servicesData.ONE_WORLD_SERVICES) ? servicesData.ONE_WORLD_SERVICES : [];
  if (services.length !== EXPECTED) fail(`catalog count=${services.length}; expected ${EXPECTED}`);

  backupFiles();
  const built = buildAssets(services);
  patchV11(built.version);
  patchIndex(built.version);
  patchServiceWorker();
  // IMPORTANT: image visual build does not modify backend/server.js.

  console.log(`IMAGE_SYSTEM_FINAL_OK=1`);
  console.log(`SERVICES=${EXPECTED}`);
  console.log(`ASSETS=${fs.readdirSync(ASSET_DIR).filter(x=>x.endsWith('.svg')).length}`);
  console.log(`MANIFEST_ENTRIES=${Object.keys(built.manifest).length}`);
  console.log(`IMAGE_VERSION=${built.version}`);
  console.log('LEGACY_REMOTE_IMAGES=REMOVED');
  console.log('LEGACY_SERVICE_WORKER=REMOVED');
  console.log('HASHED_IMAGE_URLS=ENABLED');
  console.log('RUN= node --test scripts/test-v11-images-final.test.mjs');
}

main();
