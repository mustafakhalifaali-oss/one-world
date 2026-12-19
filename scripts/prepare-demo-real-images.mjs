#!/usr/bin/env node
'use strict';

/**
 * One World Matrix — final V11 demo image materializer
 * Target: Node.js v20+
 *
 * Design:
 * 1. Restore V11's serviceImage() to its manifest-backed implementation.
 * 2. Resolve a small, curated set of real service images from Wikimedia Commons.
 * 3. Download thumbnails to the local app/assets/service-images directory.
 * 4. Update the existing V11 service-image manifest.
 * 5. Record attribution metadata.
 *
 * This deliberately avoids client-side hotlinking/CORS and avoids rebuilding 285 images.
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const REGISTRY_FILE = path.join(ROOT, 'app', 'data', 'ONE_WORLD_SERVICE_VISUAL_REGISTRY_WAVE17.json');
const MANIFEST_FILE = path.join(ROOT, 'app', 'data', 'service-image-manifest.js');
const V11_FILE = path.join(ROOT, 'app', 'js', 'platform-v11.js');
const INDEX_FILE = path.join(ROOT, 'app', 'index.html');
const IMAGE_DIR = path.join(ROOT, 'app', 'assets', 'service-images');
const ATTRIBUTION_FILE = path.join(ROOT, 'app', 'data', 'service-image-attribution.json');

const USER_AGENT = 'OneWorldMatrix/0.1 (service-image-demo; Wikimedia Commons API)';
const API = 'https://commons.wikimedia.org/w/api.php';
const REQUEST_TIMEOUT_MS = 12000;
const MAX_RETRIES = 4;
const MIN_BYTES = 8000;

const DEMO_QUERIES = {
  'travel-travel': 'travel tourism destination landscape',
  'travel-flights': 'commercial passenger airplane airport flight',
  'travel-hotels': 'hotel room accommodation resort',
  'travel-hospitality': 'hotel hospitality reception',
  'travel-transport-trips': 'public transport train bus trip',
  'work-jobs': 'office workplace employees career',
  'education-scholarships': 'university students education scholarship',
  'health-doctors': 'doctor medical clinic healthcare',
  'global-currency-exchange': 'currency exchange banknotes money',
  'living-real-estate': 'apartment building real estate home'
};

function fail(message, cause) {
  const detail = cause ? `\nCause: ${cause instanceof Error ? cause.message : String(cause)}` : '';
  throw new Error(`${message}${detail}`);
}

function ensureFile(file, label) {
  if (!fs.existsSync(file)) fail(`${label} not found: ${file}`);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`Invalid JSON: ${file}`, error);
  }
}

function safeId(value) {
  return String(value)
    .replace(/[^A-Za-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function findFunctionRange(source, functionName) {
  const marker = `function ${functionName}(`;
  const start = source.indexOf(marker);
  if (start === -1) fail(`Function not found: ${functionName}()`);

  const open = source.indexOf('{', start);
  if (open === -1) fail(`Opening brace not found for ${functionName}()`);

  let depth = 0;
  let quote = null;
  let template = false;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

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
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === '`') {
      template = true;
      continue;
    }
    if (c === '{') {
      depth += 1;
      continue;
    }
    if (c === '}') {
      depth -= 1;
      if (depth === 0) return { start, end: i + 1 };
    }
  }

  fail(`Unbalanced braces in ${functionName}()`);
}

function restoreManifestBackedServiceImage() {
  ensureFile(V11_FILE, 'V11 JavaScript');
  const source = fs.readFileSync(V11_FILE, 'utf8');
  const range = findFunctionRange(source, 'serviceImage');
  const replacement = "function serviceImage(s){const m=window.ONE_WORLD_SERVICE_IMAGES||{};return m[s.id]?.path||'/assets/service-images/_image-unavailable.svg'}";
  const backup = `${V11_FILE}.backup-before-final-local-images-${Date.now()}`;
  fs.writeFileSync(backup, source, 'utf8');

  const patched = source.slice(0, range.start) + replacement + source.slice(range.end);
  try {
    new vm.Script(patched, { filename: V11_FILE });
  } catch (error) {
    fs.copyFileSync(backup, V11_FILE);
    fail('V11 syntax validation failed; original restored.', error);
  }

  fs.writeFileSync(V11_FILE, patched, 'utf8');
  return backup;
}

function buildSearchUrl(query) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: query,
    gsrnamespace: '6',
    gsrlimit: '12',
    prop: 'imageinfo',
    iiprop: 'url|mime|size|extmetadata',
    iiurlwidth: '1000',
    format: 'json',
    formatversion: '2',
    origin: '*'
  });
  return `${API}?${params.toString()}`;
}

function tokenSet(text) {
  return new Set(String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
}

function scoreCandidate(page, query) {
  const info = page?.imageinfo?.[0] || {};
  const mime = String(info.mime || '').toLowerCase();
  if (!mime.startsWith('image/')) return -Infinity;
  if (mime === 'image/svg+xml' || mime === 'image/gif') return -Infinity;
  if (!info.thumburl && !info.url) return -Infinity;

  const title = String(page?.title || '').replace(/^File:/i, '');
  const text = `${title} ${query}`;
  const a = tokenSet(title);
  const q = tokenSet(query);
  let score = 0;

  for (const word of q) {
    if (a.has(word)) score += 10;
    else if (title.toLowerCase().includes(word)) score += 3;
  }

  if (mime === 'image/jpeg' || mime === 'image/webp') score += 3;
  const bytes = Number(info.size || 0);
  if (bytes >= 20000) score += 2;
  if (bytes >= 100000) score += 2;
  if (/logo|icon|diagram|map|flag|chart|screenshot|poster|symbol/i.test(title)) score -= 8;
  if (/child|children/i.test(title) && /doctor|medical|clinic|health/i.test(query)) score += 1;
  if (/aircraft|airplane|airport/i.test(title) && /flight|airplane|airport/i.test(query)) score += 4;
  if (/hotel|resort|room/i.test(title) && /hotel|accommodation|resort/i.test(query)) score += 4;
  if (/doctor|physician|clinic|hospital/i.test(title) && /doctor|medical|clinic|healthcare/i.test(query)) score += 4;
  if (/university|student|school/i.test(title) && /university|student|education/i.test(query)) score += 4;
  if (/office|workplace|employee/i.test(title) && /office|workplace|employees|career/i.test(query)) score += 4;
  if (/currency|money|banknote|cash/i.test(title) && /currency|money|banknotes/i.test(query)) score += 4;
  if (/apartment|house|building|real estate/i.test(title) && /apartment|building|real estate|home/i.test(query)) score += 4;

  return score;
}

function chooseCandidate(pages, query) {
  return pages
    .map(page => ({ page, score: scoreCandidate(page, query) }))
    .filter(item => Number.isFinite(item.score))
    .sort((a, b) => b.score - a.score)[0]?.page || null;
}

async function fetchWithRetry(url, options = {}) {
  let lastError;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'User-Agent': USER_AGENT,
          Accept: options.accept || 'application/json,image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          ...(options.headers || {})
        }
      });
      if (response.ok) return response;
      if (![429, 500, 502, 503, 504].includes(response.status)) {
        throw new Error(`HTTP ${response.status}`);
      }
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timer);
    }
    await sleep(800 * (2 ** attempt));
  }
  throw lastError || new Error('request-failed');
}

async function resolveCommonsImage(query) {
  const response = await fetchWithRetry(buildSearchUrl(query));
  let data;
  try {
    data = await response.json();
  } catch (error) {
    fail('Wikimedia API returned invalid JSON.', error);
  }
  const pages = Array.isArray(data?.query?.pages) ? data.query.pages : [];
  const chosen = chooseCandidate(pages, query);
  if (!chosen) throw new Error(`No suitable image candidate for query: ${query}`);
  const info = chosen.imageinfo?.[0] || {};
  const imageUrl = info.thumburl || info.url;
  if (!/^https:\/\/upload\.wikimedia\.org\//i.test(imageUrl || '')) {
    throw new Error('Resolved image URL is not an allowed Wikimedia upload URL');
  }
  return {
    imageUrl,
    title: String(chosen.title || '').replace(/^File:/i, ''),
    sourceUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(chosen.title || '')}`,
    mime: String(info.thumbmime || info.mime || 'image/jpeg'),
    size: Number(info.size || 0),
    artist: info.extmetadata?.Artist?.value || '',
    license: info.extmetadata?.LicenseShortName?.value || '',
    licenseUrl: info.extmetadata?.LicenseUrl?.value || ''
  };
}

function extensionFor(mime, url) {
  const m = String(mime || '').toLowerCase();
  if (m === 'image/webp') return '.webp';
  if (m === 'image/png') return '.png';
  if (m === 'image/jpeg' || m === 'image/jpg') return '.jpg';
  const clean = String(url || '').split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return '.png';
  if (clean.endsWith('.webp')) return '.webp';
  return '.jpg';
}

async function downloadImage(imageUrl, targetFile) {
  const response = await fetchWithRetry(imageUrl, { accept: 'image/avif,image/webp,image/apng,image/jpeg,image/png;q=0.9,*/*;q=0.5' });
  const mime = String(response.headers.get('content-type') || '').split(';')[0].toLowerCase();
  if (!mime.startsWith('image/')) throw new Error(`Downloaded resource is not an image: ${mime || 'unknown'}`);

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < MIN_BYTES) throw new Error(`Downloaded image is too small: ${buffer.length} bytes`);

  fs.writeFileSync(targetFile, buffer);
  return { bytes: buffer.length, mime };
}

function readExistingManifest() {
  if (!fs.existsSync(MANIFEST_FILE)) return {};
  const source = fs.readFileSync(MANIFEST_FILE, 'utf8');
  const match = source.match(/window\.ONE_WORLD_SERVICE_IMAGES\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
  if (!match) return {};
  try { return JSON.parse(match[1]); } catch { return {}; }
}

function writeManifest(manifest) {
  fs.writeFileSync(
    MANIFEST_FILE,
    'window.ONE_WORLD_SERVICE_IMAGES = ' + JSON.stringify(manifest, null, 2) + ';\n',
    'utf8'
  );
}

function bumpV11Version() {
  if (!fs.existsSync(INDEX_FILE)) return;
  let source = fs.readFileSync(INDEX_FILE, 'utf8');
  source = source.replace(/js\/platform-v11\.js\?v=\d+/, 'js/platform-v11.js?v=22');
  fs.writeFileSync(INDEX_FILE, source, 'utf8');
}

async function main() {
  ensureFile(REGISTRY_FILE, 'Visual registry');
  const registry = readJson(REGISTRY_FILE);
  const services = registry?.services;
  if (!services || typeof services !== 'object') fail('Visual registry does not contain an object at services.');

  fs.mkdirSync(IMAGE_DIR, { recursive: true });
  const manifest = readExistingManifest();
  const attribution = fs.existsSync(ATTRIBUTION_FILE) ? readJson(ATTRIBUTION_FILE) : {};
  const backups = [];

  backups.push(restoreManifestBackedServiceImage());

  let resolved = 0;
  const missing = [];

  for (const [serviceId, query] of Object.entries(DEMO_QUERIES)) {
    if (!services[serviceId]) {
      missing.push({ serviceId, reason: 'service-not-in-registry' });
      continue;
    }

    try {
      const result = await resolveCommonsImage(query);
      const stem = `${safeId(serviceId)}-real`;
      const ext = extensionFor(result.mime, result.imageUrl);
      const filename = `${stem}${ext}`;
      const filePath = path.join(IMAGE_DIR, filename);
      const downloaded = await downloadImage(result.imageUrl, filePath);

      manifest[serviceId] = {
        path: `/assets/service-images/${filename}`,
        name: services[serviceId].name || serviceId,
        imageQuery: services[serviceId].imageQuery || query,
        domain: services[serviceId].domain || 'global',
        source: 'Wikimedia Commons',
        sourceUrl: result.sourceUrl,
        title: result.title
      };

      attribution[serviceId] = {
        source: 'Wikimedia Commons',
        title: result.title,
        sourceUrl: result.sourceUrl,
        imageUrl: result.imageUrl,
        artist: result.artist,
        license: result.license,
        licenseUrl: result.licenseUrl,
        downloadedAt: new Date().toISOString(),
        bytes: downloaded.bytes,
        mime: downloaded.mime
      };

      resolved += 1;
      console.log(`REAL_IMAGE ${resolved}/${Object.keys(DEMO_QUERIES).length} ${serviceId} -> ${filename}`);
    } catch (error) {
      missing.push({ serviceId, reason: error instanceof Error ? error.message : String(error) });
      console.error(`IMAGE_FAILED ${serviceId}: ${error instanceof Error ? error.message : error}`);
    }
  }

  writeManifest(manifest);
  fs.writeFileSync(ATTRIBUTION_FILE, JSON.stringify(attribution, null, 2) + '\n', 'utf8');
  bumpV11Version();

  // Self-validation: verify all resolved demo mappings point to real local files.
  for (const [serviceId, query] of Object.entries(DEMO_QUERIES)) {
    const item = manifest[serviceId];
    if (!item?.path) continue;
    const local = path.join(ROOT, 'app', item.path.replace(/^\//, ''));
    if (!fs.existsSync(local) || fs.statSync(local).size < MIN_BYTES) {
      fail(`Post-write validation failed for ${serviceId}: ${local}`);
    }
  }

  const total = Object.keys(services).length;
  console.log('\nFINAL IMAGE PIPELINE RESULT');
  console.log(`REGISTRY_SERVICES=${total}`);
  console.log(`REAL_DEMO_IMAGES=${resolved}`);
  console.log(`MANIFEST_ENTRIES=${Object.keys(manifest).length}`);
  console.log(`V11_SERVICE_IMAGE_MODE=MANIFEST_LOCAL`);
  console.log(`BACKUP=${backups[0]}`);

  if (missing.length) {
    console.log('FAILED_OR_MISSING=');
    for (const item of missing) console.log(`- ${item.serviceId}: ${item.reason}`);
  }

  if (resolved === 0) {
    fail('No real demo images were downloaded. V11 was restored to manifest-backed mode, but no remote asset was materialized.');
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  main().catch(error => {
    console.error(`FINAL_IMAGE_FIX_FAILED: ${error.message}`);
    process.exitCode = 1;
  });
}

export {
  safeId,
  buildSearchUrl,
  scoreCandidate,
  chooseCandidate,
  extensionFor
};
