'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PROJECT_ROOT = process.cwd();
const V11_FILE = path.join(PROJECT_ROOT, 'app', 'js', 'platform-v11.js');
const INDEX_FILE = path.join(PROJECT_ROOT, 'app', 'index.html');
const TARGET_FUNCTION = 'hydrateImages';
const CACHE_VERSION = 21;
const BOOT_MARKER = '/* ONE_WORLD_V11_IMAGE_BOOTSTRAP_V21 */';

function findFunctionRange(source, name) {
  const marker = new RegExp(`(?:async\\s+)?function\\s+${name}\\s*\\(`);
  const match = marker.exec(source);
  const start = match ? match.index : -1;
  if (start < 0) throw new Error(`Function not found: ${name}()`);

  const open = source.indexOf('{', start + match[0].length);
  if (open < 0) throw new Error(`Opening brace not found for ${name}()`);

  let depth = 0;
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  let template = false;

  for (let i = open; i < source.length; i += 1) {
    const c = source[i];
    const n = source[i + 1];

    if (lineComment) {
      if (c === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (c === '*' && n === '/') {
        blockComment = false;
        i += 1;
      }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (template) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '`') template = false;
      continue;
    }

    if (c === '/' && n === '/') {
      lineComment = true;
      i += 1;
      continue;
    }
    if (c === '/' && n === '*') {
      blockComment = true;
      i += 1;
      continue;
    }
    if (c === '\'' || c === '"') {
      quote = c;
      continue;
    }
    if (c === '`') {
      template = true;
      continue;
    }

    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) return { start, end: i + 1 };
    }
  }

  throw new Error(`Unbalanced braces in ${name}()`);
}

const REPLACEMENT = String.raw`async function hydrateImages(root=document){
  const rootNode = root && root.querySelectorAll ? root : document;
  const cards = () => Array.from(document.querySelectorAll('.ow11-service-card[data-service-id]'));
  const mediaOf = card => card.querySelector('.ow11-media');
  const registryUrl = '/data/ONE_WORLD_SERVICE_VISUAL_REGISTRY_WAVE17.json?v=17';
  const registryPromise = fetch(registryUrl, {cache:'no-store'})
    .then(r => { if(!r.ok) throw new Error('visual-registry-http-'+r.status); return r.json(); })
    .catch(() => ({services:{}}));

  const readCache = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const writeCache = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  const removeCache = key => { try { localStorage.removeItem(key); } catch {} };

  const safeUrl = raw => {
    if(!raw) return null;
    try {
      const u = new URL(String(raw), location.origin);
      if(u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      return u.href;
    } catch { return null; }
  };

  const extractImage = payload => {
    const candidates = [
      payload?.image,
      payload?.url,
      payload?.imageUrl,
      payload?.src,
      payload?.image?.url,
      payload?.image?.src,
      payload?.images?.[0]?.url,
      payload?.images?.[0]?.thumburl,
      payload?.results?.[0]?.image,
      payload?.results?.[0]?.url,
      payload?.results?.[0]?.thumbnail
    ];
    return candidates.map(safeUrl).find(Boolean) || null;
  };

  const preload = (url, timeoutMs=7000) => new Promise((resolve, reject) => {
    let done = false;
    const image = new Image();
    const timer = setTimeout(() => {
      if(done) return;
      done = true;
      image.src = '';
      reject(new Error('image-load-timeout'));
    }, timeoutMs);
    image.onload = () => {
      if(done) return;
      done = true;
      clearTimeout(timer);
      resolve(url);
    };
    image.onerror = () => {
      if(done) return;
      done = true;
      clearTimeout(timer);
      reject(new Error('image-load-failed'));
    };
    image.referrerPolicy = 'no-referrer';
    image.src = url;
  });

  const setBackground = (media, url) => {
    const cssUrl = String(url).replaceAll('\\','\\\\').replaceAll('"','\\"');
    media.style.backgroundImage = 'url("' + cssUrl + '")';
    media.classList.add('ready');
  };

  const loadCard = async (card, services) => {
    const media = mediaOf(card);
    if(!media) return;
    if(media.dataset.ow11ImageState === 'loading' || media.dataset.ow11ImageState === 'loaded') return;

    const id = String(card.dataset.serviceId || '').trim();
    if(!id) return;

    const service = services?.[id] || {};
    const heading = card.querySelector('h4')?.textContent?.trim() || '';
    const domain = card.querySelector('.ow11-meta span')?.textContent?.trim() || '';
    const query = String(service.imageQuery || [heading, domain].filter(Boolean).join(' ') || id).trim();
    if(!query) return;

    media.dataset.imageQuery = query;
    media.dataset.ow11ImageState = 'loading';
    const key = 'ow11_real_image_v3_' + id;

    const cached = safeUrl(readCache(key));
    if(cached){
      try{
        await preload(cached);
        setBackground(media, cached);
        media.dataset.ow11ImageState = 'loaded';
        return;
      }catch{
        removeCache(key);
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    try{
      const endpoint = '/api/images?q=' + encodeURIComponent(query) + '&limit=1';
      const response = await fetch(endpoint, {
        method:'GET',
        cache:'no-store',
        credentials:'same-origin',
        signal:controller.signal,
        headers:{Accept:'application/json'}
      });
      if(!response.ok) throw new Error('image-api-http-'+response.status);
      const payload = await response.json();
      const imageUrl = extractImage(payload);
      if(!imageUrl) throw new Error('image-api-no-valid-image');
      await preload(imageUrl);
      setBackground(media, imageUrl);
      writeCache(key, imageUrl);
      media.dataset.ow11ImageState = 'loaded';
    }catch(error){
      media.dataset.ow11ImageState = 'failed';
      if(window.console?.warn) window.console.warn('[OneWorld V11 image]', id, error?.message || error);
    }finally{
      clearTimeout(timeout);
    }
  };

  const registry = await registryPromise;
  const services = registry?.services || {};

  if('IntersectionObserver' in window){
    const io = new IntersectionObserver(entries => {
      for(const entry of entries){
        if(!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        const card = entry.target.closest('.ow11-service-card[data-service-id]');
        if(card) void loadCard(card, services);
      }
    }, {rootMargin:'700px 0px', threshold:0.01});

    const observe = scope => {
      const list = scope === document ? cards() : Array.from(scope.querySelectorAll('.ow11-service-card[data-service-id]'));
      for(const card of list){
        const media = mediaOf(card);
        if(!media || media.dataset.ow11ImageObserved === '1') continue;
        media.dataset.ow11ImageObserved = '1';
        io.observe(media);
      }
    };

    observe(rootNode);

    if(window.__ONE_WORLD_V11_IMAGE_MUTATION__) window.__ONE_WORLD_V11_IMAGE_MUTATION__.disconnect();
    if(window.__ONE_WORLD_V11_IMAGE_INTERSECTION__) window.__ONE_WORLD_V11_IMAGE_INTERSECTION__.disconnect();

    const mo = new MutationObserver(() => observe(document));
    mo.observe(document.body, {childList:true, subtree:true});
    window.__ONE_WORLD_V11_IMAGE_MUTATION__ = mo;
    window.__ONE_WORLD_V11_IMAGE_INTERSECTION__ = io;
  }else{
    const targets = cards().map(mediaOf).filter(Boolean).slice(0, 12);
    await Promise.allSettled(targets.map(media => {
      const card = media.closest('.ow11-service-card[data-service-id]');
      return card ? loadCard(card, services) : Promise.resolve();
    }));
  }
}`;

function addBootstrap(source) {
  if (source.includes(BOOT_MARKER)) return source;
  const range = findFunctionRange(source, TARGET_FUNCTION);
  const insertion = `\n${BOOT_MARKER}\nsetTimeout(() => { try { hydrateImages(document); } catch (error) { console.warn('[OneWorld V11 image bootstrap]', error?.message || error); } }, 0);\n`;
  return source.slice(0, range.end) + insertion + source.slice(range.end);
}

function patchSource(source) {
  const range = findFunctionRange(source, TARGET_FUNCTION);
  let result = source.slice(0, range.start) + REPLACEMENT + source.slice(range.end);
  result = addBootstrap(result);
  return result;
}

function patchIndex(source) {
  return source.replace(/js\/platform-v11\.js\?v=\d+/, `js/platform-v11.js?v=${CACHE_VERSION}`);
}

function main() {
  if(!fs.existsSync(V11_FILE)) throw new Error(`Missing ${V11_FILE}`);
  const original = fs.readFileSync(V11_FILE, 'utf8');
  const backup = `${V11_FILE}.backup-before-image-fix-${Date.now()}`;
  fs.copyFileSync(V11_FILE, backup);

  try {
    const patched = patchSource(original);
    new vm.Script(patched, {filename: V11_FILE});
    fs.writeFileSync(V11_FILE, patched, 'utf8');

    if(fs.existsSync(INDEX_FILE)){
      const index = fs.readFileSync(INDEX_FILE, 'utf8');
      fs.writeFileSync(INDEX_FILE, patchIndex(index), 'utf8');
    }

    const written = fs.readFileSync(V11_FILE, 'utf8');
    if(!written.includes('/api/images?q=')) throw new Error('Post-write verification failed: image API hook missing');
    if(!written.includes('IntersectionObserver')) throw new Error('Post-write verification failed: lazy loader missing');
    if(!written.includes(BOOT_MARKER)) throw new Error('Post-write verification failed: bootstrap missing');

    console.log('V11_IMAGE_FIX=APPLIED');
    console.log(`BACKUP=${backup}`);
    console.log('SOURCE=/api/images');
    console.log('REGISTRY=/data/ONE_WORLD_SERVICE_VISUAL_REGISTRY_WAVE17.json');
    console.log(`CACHE_VERSION=${CACHE_VERSION}`);
  } catch(error) {
    fs.copyFileSync(backup, V11_FILE);
    throw new Error(`Patch aborted and original restored. ${error.message}`);
  }
}

if (require.main === module) main();

module.exports = {findFunctionRange, patchSource, patchIndex};
