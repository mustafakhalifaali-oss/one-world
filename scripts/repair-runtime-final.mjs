#!/usr/bin/env node
/**
 * One World Matrix — runtime recovery + image/static fix.
 * Safe by default: backs up before changing and never overwrites server.js
 * unless it is syntactically broken or the known M16R async routing fix is absent.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const REF_SERVER = path.join(ROOT, 'reference', 'server.js');
const SERVER = path.join(ROOT, 'backend', 'server.js');
const PROD = path.join(ROOT, 'backend', 'core', 'production.js');
const INDEX = path.join(ROOT, 'app', 'index.html');
const SW = path.join(ROOT, 'app', 'sw.js');
const MANIFEST = path.join(ROOT, 'app', 'data', 'service-image-manifest.js');
const V11 = path.join(ROOT, 'app', 'js', 'platform-v11.js');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');

const exists = f => fs.existsSync(f);
const read = f => fs.readFileSync(f, 'utf8');
const write = (f, s) => fs.writeFileSync(f, s, 'utf8');
const backup = f => {
  if (!exists(f)) return null;
  const out = `${f}.bak-final-runtime-${stamp}`;
  fs.copyFileSync(f, out);
  return out;
};
const sha12 = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 12);

for (const f of [SERVER, PROD, INDEX, MANIFEST, V11]) {
  if (!exists(f)) throw new Error(`MISSING=${f}`);
  backup(f);
}
if (exists(SW)) backup(SW);

// 1) Recover server routing only when necessary.
let server = read(SERVER);
const knownGood = exists(REF_SERVER) ? read(REF_SERVER) : '';
const goodAsync = 'const handledProviderActivationImpact = await providerActivationImpactRoute(req, res);';
const badAsync = 'const handledProviderActivationImpact = providerActivationImpactRoute(req, res);';

if (server.includes(badAsync) && !server.includes(goodAsync)) {
  server = server.replace(badAsync, goodAsync);
  write(SERVER, server);
} else {
  // Do not replace a healthy project server just because it differs from the reference.
  try {
    const { spawnSync } = await import('node:child_process');
    const r = spawnSync(process.execPath, ['--check', SERVER], { encoding: 'utf8' });
    if (r.status !== 0 && knownGood) {
      write(SERVER, knownGood);
      server = knownGood;
      console.log('SERVER_RESTORED_FROM_M16R_REFERENCE=yes');
    }
  } catch {}
}
server = read(SERVER);
if (!server.includes(goodAsync)) {
  throw new Error('SERVER_ASYNC_ROUTING_FIX_NOT_PRESENT');
}

// 2) Skip rate limit for every non-API request. API limits stay active.
let prod = read(PROD);
if (!prod.includes('STATIC_ASSET_RATE_LIMIT_BYPASS')) {
  const marker = 'function rateLimit(req, pathname) {';
  if (!prod.includes(marker)) throw new Error('RATE_LIMIT_FUNCTION_NOT_FOUND');
  const guard = `${marker}\n  // STATIC_ASSET_RATE_LIMIT_BYPASS\n  // Static assets are not API operations and must not consume API quota.\n  if (!String(pathname || '').startsWith('/api/')) {\n    return { allowed: true, remaining: null, resetAt: 0, skipped: true };\n  }`;
  prod = prod.replace(marker, guard);
  write(PROD, prod);
}

// 3) Remove accidental duplicate async and remote service-card image fetching.
let v11 = read(V11);
v11 = v11.replace(/\basync\s+async\s+function\s+hydrateImages\s*\(/g, 'async function hydrateImages(');
// Service cards must remain local-manifest-first. This disables the old runtime hydrator.
if (/function hydrateImages\s*\(/.test(v11)) {
  v11 = v11.replace(
    /(?:async\s+)?function hydrateImages\s*\([^)]*\)\s*\{[\s\S]*?\n\}/m,
    'function hydrateImages(){ return Promise.resolve(); }'
  );
}
if (/\/api\/images\?q=/.test(v11)) {
  v11 = v11.replace(/(?:async\s+)?function hydrateImages[\s\S]*?\n\}/m, 'function hydrateImages(){ return Promise.resolve(); }');
}
write(V11, v11);

// 4) Deterministic manifest cache-busting in index.html.
let html = read(INDEX);
const manifestVersion = `ow-img-final-${sha12(read(MANIFEST))}`;
const manifestTag = `<script src="data/service-image-manifest.js?v=${manifestVersion}"></script>`;
const manifestRe = /<script\s+[^>]*src=["'][^"']*service-image-manifest\.js[^"']*["'][^>]*><\/script>/i;
if (manifestRe.test(html)) html = html.replace(manifestRe, manifestTag);
else {
  const platformRe = /<script\s+[^>]*src=["'][^"']*platform-v11\.js[^"']*["'][^>]*><\/script>/i;
  const m = platformRe.exec(html);
  if (!m) throw new Error('PLATFORM_V11_SCRIPT_TAG_NOT_FOUND');
  html = html.slice(0, m.index) + manifestTag + '\n  ' + html.slice(m.index);
}

const platformTagRe = /<script\s+[^>]*src=["'][^"']*platform-v11\.js[^"']*["'][^>]*><\/script>/i;
if (platformTagRe.test(html)) {
  html = html.replace(platformTagRe, `<script src="js/platform-v11.js?v=11&img=${manifestVersion}"></script>`);
}

// Remove all legacy service-worker registrations from HTML.
html = html.replace(/<script\b[^>]*>[\s\S]*?navigator\.serviceWorker\.register\([\s\S]*?<\/script>/gi, '');
if (!html.includes('OW_SW_CLEANUP_FINAL_V1')) {
  const cleanup = `<script>\n/* OW_SW_CLEANUP_FINAL_V1 */\n(async function(){\n  try {\n    if ('serviceWorker' in navigator) {\n      const regs = await navigator.serviceWorker.getRegistrations();\n      await Promise.all(regs.map(r => r.unregister()));\n    }\n    if ('caches' in window) {\n      const keys = await caches.keys();\n      await Promise.all(keys.map(k => caches.delete(k)));\n    }\n  } catch (_) {}\n})();\n</script>`;
  html = html.replace(/<\/body>/i, `${cleanup}\n</body>`);
}
write(INDEX, html);

// 5) Service worker becomes a one-shot cleanup worker with NO fetch interception.
const sw = `/* One World Matrix — legacy cache cleanup worker. */\nself.addEventListener('install', event => {\n  event.waitUntil(self.skipWaiting());\n});\nself.addEventListener('activate', event => {\n  event.waitUntil((async () => {\n    const keys = await caches.keys();\n    await Promise.all(keys.map(k => caches.delete(k)));\n    await self.clients.claim();\n    await self.registration.unregister();\n  })());\n});\n`;
write(SW, sw);

console.log('RUNTIME_RECOVERY_FINAL=APPLIED');
console.log('SERVER_ASYNC_PROVIDER_IMPACT=FIXED');
console.log('API_RATE_LIMIT=/api/*');
console.log('STATIC_RATE_LIMIT=BYPASSED');
console.log(`IMAGE_MANIFEST_VERSION=${manifestVersion}`);
console.log('SERVICE_WORKER_FETCH=REMOVED');
console.log('SERVICE_WORKER_SELF_UNREGISTER=yes');
