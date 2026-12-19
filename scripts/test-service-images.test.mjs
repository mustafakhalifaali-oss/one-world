#!/usr/bin/env node
/**
 * One World Matrix — image-system unit tests.
 * Run: node --test scripts/test-service-images.test.mjs
 */
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const EXPECTED = 285;
const servicesFile = path.join(ROOT, 'app', 'data', 'services.js');
const manifestFile = path.join(ROOT, 'app', 'data', 'service-image-manifest.js');
const assetDir = path.join(ROOT, 'app', 'assets', 'service-images');
const v11File = path.join(ROOT, 'app', 'js', 'platform-v11.js');
const indexFile = path.join(ROOT, 'app', 'index.html');
let services;
let manifest;

function safeId(id) {
  return String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
}
function loadManifest(file = manifestFile) {
  const source = fs.readFileSync(file, 'utf8');
  const context = { window: {} };
  vm.runInNewContext(source, context, { timeout: 1000 });
  assert.ok(context.window.ONE_WORLD_SERVICE_IMAGES, 'manifest must assign window.ONE_WORLD_SERVICE_IMAGES');
  return context.window.ONE_WORLD_SERVICE_IMAGES;
}
function sha(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

before(() => {
  assert.ok(fs.existsSync(servicesFile), `missing ${servicesFile}`);
  assert.ok(fs.existsSync(manifestFile), `missing ${manifestFile}`);
  assert.ok(fs.existsSync(assetDir), `missing ${assetDir}`);
  const data = require(servicesFile);
  services = data.ONE_WORLD_SERVICES;
  manifest = loadManifest();
});

test('catalog has exactly 285 core services', () => {
  assert.equal(services.length, EXPECTED);
});

test('catalog service ids are unique and safe', () => {
  const ids = services.map(s => s.id);
  assert.equal(new Set(ids).size, EXPECTED, 'duplicate service id');
  for (const id of ids) assert.equal(safeId(id), id.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0,120), `unsafe id ${id}`);
});

test('manifest has exactly the same 285 keys as the catalog', () => {
  const catalogIds = new Set(services.map(s => s.id));
  const manifestIds = Object.keys(manifest);
  assert.equal(manifestIds.length, EXPECTED);
  assert.deepEqual(new Set(manifestIds), catalogIds);
});

test('every manifest entry points to one local asset', () => {
  for (const service of services) {
    const entry = manifest[service.id];
    assert.ok(entry && typeof entry.path === 'string', `${service.id}: missing manifest entry`);
    assert.match(entry.path, /^\/assets\/service-images\/[a-z0-9-]+\.svg$/, `${service.id}: non-local/non-canonical path ${entry.path}`);
    assert.doesNotMatch(entry.path, /^https?:\/\//i);
    const disk = path.join(ROOT, 'app', entry.path.replace(/^\//, ''));
    assert.ok(fs.existsSync(disk), `${service.id}: missing file ${disk}`);
    assert.ok(fs.statSync(disk).size > 600, `${service.id}: asset too small`);
  }
});

test('asset filenames are one-to-one with service ids', () => {
  const files = fs.readdirSync(assetDir).filter(f => f.endsWith('.svg'));
  assert.equal(files.length, EXPECTED);
  const expected = services.map(s => `${safeId(s.id)}.svg`).sort();
  assert.deepEqual(files.sort(), expected);
});

test('no service uses the legacy unavailable placeholder or remote image source', () => {
  for (const [id, entry] of Object.entries(manifest)) {
    assert.ok(!entry.path.includes('_image-unavailable'), `${id}: legacy fallback in manifest`);
    assert.ok(!/^https?:\/\//i.test(entry.path), `${id}: remote URL in manifest`);
  }
  for (const file of fs.readdirSync(assetDir).filter(f => f.endsWith('.svg'))) {
    const source = fs.readFileSync(path.join(assetDir, file), 'utf8');
    assert.doesNotMatch(source, /(?:href|xlink:href)=["']https?:\/\//i, `${file}: remote image reference`);
    assert.doesNotMatch(source, /<image\b/i, `${file}: embedded raster/image tag not allowed`);
  }
});

test('each visual embeds matching service metadata', () => {
  for (const service of services) {
    const file = path.join(assetDir, `${safeId(service.id)}.svg`);
    const source = fs.readFileSync(file, 'utf8');
    assert.match(source, new RegExp(`data-ow-service-id="${service.id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}"`));
    if (service.domain) assert.match(source, new RegExp(`data-ow-domain="${service.domain}"`));
    assert.match(source, /<title id="title">[\s\S]*One World Matrix<\/title>/);
  }
});

test('all 285 visuals are content-unique', () => {
  const hashes = services.map(s => sha(path.join(assetDir, `${safeId(s.id)}.svg`)));
  assert.equal(new Set(hashes).size, EXPECTED, 'duplicate SVG contents detected');
});

test('known historical semantic failures are impossible in generated local SVGs', () => {
  const checks = [
    ['travel-flights', ['fighter', 'military', 'mig-29', 'warplane']],
    ['work-jobs', ['steve jobs', 'apple keynote']],
    ['health-doctors', ['caricature', 'historical doctor']],
  ];
  for (const [id, banned] of checks) {
    const entry = manifest[id];
    assert.ok(entry, `${id}: missing`);
    const file = path.join(ROOT, 'app', entry.path.replace(/^\//, ''));
    const source = fs.readFileSync(file, 'utf8').toLowerCase();
    for (const token of banned) assert.equal(source.includes(token), false, `${id}: banned semantic token ${token}`);
  }
});

test('V11 uses the local manifest and does not require /api/images for service-card imagery', () => {
  assert.ok(fs.existsSync(v11File), `missing ${v11File}`);
  const source = fs.readFileSync(v11File, 'utf8');
  assert.match(source, /ONE_WORLD_SERVICE_IMAGES/);
  assert.match(source, /function\s+serviceImage\s*\(/);
  assert.match(source, /\/assets\/service-images\//);
  assert.doesNotMatch(source, /jget\(['"]\/api\/images\?q=/, 'service cards must not depend on remote image API');
});

test('index loads the image manifest before platform-v11.js with a cache-busting version', () => {
  assert.ok(fs.existsSync(indexFile), `missing ${indexFile}`);
  const html = fs.readFileSync(indexFile, 'utf8');
  const mi = html.indexOf('service-image-manifest.js');
  const pi = html.indexOf('platform-v11.js');
  assert.ok(mi >= 0, 'service-image-manifest.js not referenced');
  assert.ok(pi >= 0, 'platform-v11.js not referenced');
  assert.ok(mi < pi, 'image manifest must load before platform-v11.js');
  const tag = html.slice(Math.max(0, mi - 160), mi + 180);
  assert.match(tag, /service-image-manifest\.js\?v=[^"']+/);
});
