#!/usr/bin/env node
/**
 * Applies the final local-image wiring to V11 without redesigning the UI.
 * Run from ~/one-world AFTER build-service-visuals.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const V11 = path.join(ROOT, 'app', 'js', 'platform-v11.js');
const INDEX = path.join(ROOT, 'app', 'index.html');
const MANIFEST = path.join(ROOT, 'app', 'data', 'service-image-manifest.js');
const VERSION = (() => {
  const s = fs.readFileSync(MANIFEST, 'utf8');
  const m = s.match(/Version:\s*([^*\s]+)/);
  if (!m) throw new Error('Cannot determine image manifest version');
  return m[1];
})();

function fail(msg) {
  console.error(`V11_IMAGE_PATCH_FAIL: ${msg}`);
  process.exit(1);
}
function backup(file) {
  const dst = `${file}.bak-image-final-${Date.now()}`;
  fs.copyFileSync(file, dst);
  console.log(`BACKUP=${dst}`);
}
function replaceFunction(source, name, replacement) {
  const needle = `function ${name}(`;
  const start = source.indexOf(needle);
  if (start < 0) return { source, changed: false };
  const brace = source.indexOf('{', start);
  if (brace < 0) throw new Error(`${name}: opening brace not found`);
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
    else if (c === '}') {
      depth--;
      if (depth === 0) {
        return { source: source.slice(0, start) + replacement + source.slice(i + 1), changed: true };
      }
    }
  }
  throw new Error(`${name}: closing brace not found`);
}

if (!fs.existsSync(V11)) fail(`missing ${V11}`);
if (!fs.existsSync(INDEX)) fail(`missing ${INDEX}`);
if (!fs.existsSync(MANIFEST)) fail(`missing ${MANIFEST}`);

let v11 = fs.readFileSync(V11, 'utf8');
backup(V11);
backup(INDEX);

const serviceImageFn = `function serviceImage(s){
    const m=window.ONE_WORLD_SERVICE_IMAGES||{};
    const p=m?.[s?.id]?.path;
    if(typeof p!=='string') return '';
    if(!p.startsWith('/assets/service-images/')) return '';
    if(/^https?:\\/\\//i.test(p)) return '';
    const clean=p.split(/[?#]/)[0];
    if(!/^\\/assets\\/service-images\\/[a-z0-9-]+\\.svg$/i.test(clean)) return '';
    return clean+'?v=${VERSION}';
  }`;

const cardFn = `function card(s){
    const d=domainOf(s);
    const [st,cl]=statusOf(s);
    const title=currentServiceField(s,'name')||s.name;
    const desc=currentServiceField(s,'description')||s.description;
    const art=serviceImage(s);
    const mediaStyle=art?\`background-image:url("\${esc(art)}")\`:'';
    return \`<article class="ow11-service-card" data-service-id="\${esc(s.id)}"><div class="ow11-media\${art?' ready':''}" style="\${mediaStyle}"><div class="fallback">\${d[3]}</div></div><div class="ow11-card-body"><div class="ow11-meta"><span>\${esc(domainLabel(d))}</span><span class="ow11-live-pill \${cl}">\${st}</span></div><h4>\${esc(title)}</h4><p>\${esc(desc)}</p><div class="ow11-card-actions"><span class="ow11-meta">\${st==='LIVE'?(lang()==='ar'?'متصل':'Connected'):(lang()==='ar'?'اكتشاف':'Discovery')}</span><button class="ow11-open" data-service-id="\${esc(s.id)}">\${lang()==='ar'?'فتح':'Open'}</button></div></div></article>\`;
  }`;

const hydrateFn = `async function hydrateImages(){
    // V11 service cards are local-first. No remote image API is required for catalog visuals.
    return Promise.resolve();
  }`;

let r = replaceFunction(v11, 'serviceImage', serviceImageFn);
if (!r.changed) {
  const marker = 'function card(';
  const idx = v11.indexOf(marker);
  if (idx < 0) fail('neither serviceImage nor card() exists in platform-v11.js');
  v11 = v11.slice(0, idx) + serviceImageFn + '\n  ' + v11.slice(idx);
} else v11 = r.source;

r = replaceFunction(v11, 'card', cardFn);
if (!r.changed) fail('card() not found');
v11 = r.source;

r = replaceFunction(v11, 'hydrateImages', hydrateFn);
if (r.changed) v11 = r.source;

// Final invariant: V11 image cards must not reference the remote image route.
if (/\/api\/images\?q=/.test(v11)) {
  // Remove only the old remote hydrator implementation if replacement was blocked by syntax drift.
  // A second pass replaces the whole function using a structural parser.
  const rr = replaceFunction(v11, 'hydrateImages', hydrateFn);
  if (!rr.changed || /\/api\/images\?q=/.test(rr.source)) fail('remote /api/images dependency remains in V11');
  v11 = rr.source;
}

fs.writeFileSync(V11, v11, 'utf8');

let html = fs.readFileSync(INDEX, 'utf8');
const manifestTag = `<script src="data/service-image-manifest.js?v=${VERSION}"></script>`;
const manifestRe = /<script\s+[^>]*src=["'][^"']*service-image-manifest\.js[^"']*["'][^>]*><\/script>/i;
if (manifestRe.test(html)) {
  html = html.replace(manifestRe, manifestTag);
} else {
  const platformPos = html.search(/<script\s+[^>]*src=["'][^"']*platform-v11\.js[^"']*["'][^>]*><\/script>/i);
  if (platformPos < 0) fail('platform-v11.js script tag not found in index.html');
  const platformTagMatch = html.slice(platformPos).match(/<script\s+[^>]*src=["'][^"']*platform-v11\.js[^"']*["'][^>]*><\/script>/i);
  html = html.slice(0, platformPos) + manifestTag + '\n  ' + html.slice(platformPos);
}
// Keep the V11 baseline while bumping only the image/cache version.
html = html.replace(/(platform-v11\.js\?v=11)([^"']*)/i, `$1&img=${VERSION}`);
fs.writeFileSync(INDEX, html, 'utf8');

console.log(`V11_IMAGE_PATCH_OK=1`);
console.log(`IMAGE_VERSION=${VERSION}`);
