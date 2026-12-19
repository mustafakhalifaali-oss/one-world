#!/usr/bin/env node
/**
 * Final V11 image regression suite.
 * Run: node --test scripts/test-v11-images-final.test.mjs
 */
import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const EXPECTED = 285;
const SERVICES_FILE = path.join(ROOT,'app/data/services.js');
const MANIFEST_FILE = path.join(ROOT,'app/data/service-image-manifest.js');
const ASSET_DIR = path.join(ROOT,'app/assets/service-images');
const V11_FILE = path.join(ROOT,'app/js/platform-v11.js');
const INDEX_FILE = path.join(ROOT,'app/index.html');
const SW_FILE = path.join(ROOT,'app/sw.js');
const SERVER_FILE = path.join(ROOT,'backend/server.js');

let services;
let manifest;

function loadManifest(){
  const source=fs.readFileSync(MANIFEST_FILE,'utf8');
  const context={window:{}};
  vm.runInNewContext(source,context,{timeout:1000});
  return context.window.ONE_WORLD_SERVICE_IMAGES;
}
function sha(file){return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');}
function safeId(id){return String(id).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,100);}
function assetPath(id){return path.join(ASSET_DIR, path.basename(manifest[id].path));}

before(()=>{
  assert.ok(fs.existsSync(SERVICES_FILE),'services.js missing');
  assert.ok(fs.existsSync(MANIFEST_FILE),'service manifest missing');
  assert.ok(fs.existsSync(ASSET_DIR),'service asset directory missing');
  services=require(SERVICES_FILE).ONE_WORLD_SERVICES;
  manifest=loadManifest();
});

test('01 catalog remains exactly 285 services',()=>{
  assert.equal(services.length,EXPECTED);
});

test('02 service ids are unique',()=>{
  const ids=services.map(s=>s.id);
  assert.equal(new Set(ids).size,EXPECTED);
});

test('03 manifest keys exactly match catalog keys',()=>{
  const ids=services.map(s=>s.id);
  assert.equal(Object.keys(manifest).length,EXPECTED);
  assert.deepEqual(new Set(Object.keys(manifest)),new Set(ids));
});

test('04 every image uses a content-hashed local SVG URL',()=>{
  for(const s of services){
    const entry=manifest[s.id];
    assert.ok(entry,`${s.id}: missing manifest`);
    assert.match(entry.path,/^\/assets\/service-images\/[a-z0-9-]+\.[a-f0-9]{12}\.svg$/i,`${s.id}: invalid path ${entry.path}`);
    assert.doesNotMatch(entry.path,/^https?:\/\//i);
    assert.ok(fs.existsSync(assetPath(s.id)),`${s.id}: missing ${entry.path}`);
  }
});

test('05 exactly 285 service SVGs exist and no JPG/PNG legacy photos remain in service image directory',()=>{
  const files=fs.readdirSync(ASSET_DIR);
  assert.equal(files.filter(f=>f.endsWith('.svg')).length,EXPECTED);
  assert.equal(files.filter(f=>/\.(jpg|jpeg|png|webp|gif)$/i.test(f)).length,0);
});

test('06 all generated SVG files are content-unique',()=>{
  const hashes=services.map(s=>sha(assetPath(s.id)));
  assert.equal(new Set(hashes).size,EXPECTED);
});

test('07 service SVGs contain no remote image tag/reference and no old rejected labels',()=>{
  const banned=/(fighter|military|mig-29|warplane|steve jobs|apple keynote|historical doctor|caricature)/i;
  for(const s of services){
    const text=fs.readFileSync(assetPath(s.id),'utf8');
    assert.doesNotMatch(text,/<image\b/i,`${s.id}: embedded image tag`);
    assert.doesNotMatch(text,/(href|xlink:href)=["']https?:\/\//i,`${s.id}: remote image reference`);
    assert.doesNotMatch(text,banned,`${s.id}: forbidden legacy semantic`);
    assert.match(text,new RegExp(`data-ow-service-id="${s.id.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}"`));
  }
});

test('08 rejected screenshot services have explicit modern non-photo visual kinds',()=>{
  const expected={
    'community-community':'community',
    'community-family':'family',
    'community-children':'children',
    'living-real-estate':'real-estate',
    'living-rent-buy':'rent-buy',
    'work-jobs':'jobs',
    'health-doctors':'doctors',
    'travel-flights':'flights',
  };
  for(const [id,kind] of Object.entries(expected)){
    assert.equal(manifest[id].kind,kind,`${id}: wrong kind`);
    const text=fs.readFileSync(assetPath(id),'utf8');
    assert.match(text,new RegExp(`data-ow-kind="${kind}"`));
    assert.match(text,/data-ow-source="local-generated"/);
  }
});

test('09 V11 card image wiring is local-only and does not call /api/images',()=>{
  const source=fs.readFileSync(V11_FILE,'utf8');
  assert.doesNotMatch(source,/async\s+async\s+function/,'duplicate async syntax regression');
  assert.doesNotMatch(source,/\/api\/images\?q=/,'remote image API still wired into V11');
  assert.match(source,/ONE_WORLD_SERVICE_IMAGES/);
  assert.match(source,/function\s+serviceImage\s*\(/);
  assert.match(source,/assets\/service-images\//);
});

test('10 V11 JavaScript passes Node syntax check',()=>{
  execFileSync(process.execPath,['--check',V11_FILE],{stdio:'pipe'});
});

test('11 index loads the manifest before V11 with a versioned URL and includes stale-cache cleanup',()=>{
  const html=fs.readFileSync(INDEX_FILE,'utf8');
  const mi=html.indexOf('service-image-manifest.js');
  const pi=html.indexOf('platform-v11.js');
  assert.ok(mi>=0,'manifest script missing');
  assert.ok(pi>=0,'V11 script missing');
  assert.ok(mi<pi,'manifest must load before V11');
  assert.match(html,/service-image-manifest\.js\?v=ow-img-final-[a-f0-9]{12}/);
  assert.match(html,/platform-v11\.js\?v=11&img=ow-img-final-[a-f0-9]{12}/);
  assert.match(html,/getRegistrations\(\)/);
  assert.match(html,/caches\.keys\(\)/);
  assert.doesNotMatch(html,/navigator\.serviceWorker\.register\(/);
});

test('12 service worker is non-caching and self-removing',()=>{
  const sw=fs.readFileSync(SW_FILE,'utf8');
  assert.doesNotMatch(sw,/addEventListener\(['"]fetch['"]/);
  assert.match(sw,/self\.registration\.unregister\(\)/);
  assert.match(sw,/caches\.keys\(\)/);
});

test('13 backend gives mutable app files no-store and hashed SVGs immutable',()=>{
  const src=fs.readFileSync(SERVER_FILE,'utf8');
  assert.match(src,/isServiceImage/);
  assert.match(src,/public, max-age=31536000, immutable/);
  assert.match(src,/no-store/);
});

test('14 manifest versions match their corresponding asset hash',()=>{
  for(const s of services){
    const entry=manifest[s.id];
    const digest=sha12(fs.readFileSync(assetPath(s.id),'utf8'));
    // The manifest stores the same 12-char content hash used in the filename.
    assert.equal(entry.version,digest,`${s.id}: content hash mismatch`);
    assert.ok(entry.path.includes(`.${digest}.svg`),`${s.id}: filename/version mismatch`);
  }
});

function sha12(value){return crypto.createHash('sha256').update(value).digest('hex').slice(0,12);}
