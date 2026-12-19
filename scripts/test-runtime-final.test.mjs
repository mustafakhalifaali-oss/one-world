import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const P = p => path.join(ROOT, p);
const SERVER=P('backend/server.js');
const PROD=P('backend/core/production.js');
const INDEX=P('app/index.html');
const SW=P('app/sw.js');
const MANIFEST=P('app/data/service-image-manifest.js');
const V11=P('app/js/platform-v11.js');
const SERVICES=P('app/data/services.js');

for(const f of [SERVER,PROD,INDEX,SW,MANIFEST,V11,SERVICES]) assert.ok(fs.existsSync(f),`missing ${f}`);
const read=f=>fs.readFileSync(f,'utf8');
const sha12=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,12);

test('1 server keeps the M16R async provider-impact routing fix',()=>{
  assert.match(read(SERVER),/const handledProviderActivationImpact = await providerActivationImpactRoute\(req, res\);/);
  assert.doesNotMatch(read(SERVER),/const handledProviderActivationImpact = providerActivationImpactRoute\(req, res\);/);
});

test('2 production rate limiter bypasses static requests but retains API limiting',()=>{
  const s=read(PROD);
  assert.match(s,/STATIC_ASSET_RATE_LIMIT_BYPASS/);
  assert.match(s,/startsWith\('\/api\/'\)/);
  assert.match(s,/DEFAULT_RATE_MAX\s*=\s*120/);
});

test('3 all backend JavaScript parses',()=>{
  for(const f of [SERVER,PROD]){
    const r=spawnSync(process.execPath,['--check',f],{encoding:'utf8'});
    assert.equal(r.status,0,`${f}\n${r.stderr}`);
  }
});

test('4 V11 has no duplicate async and no remote service-image hydrator',()=>{
  const s=read(V11);
  assert.doesNotMatch(s,/async\s+async\s+function/);
  assert.doesNotMatch(s,/\/api\/images\?q=/);
  assert.match(s,/ONE_WORLD_SERVICE_IMAGES/);
});

test('5 index uses content-hashed image manifest and no SW registration',()=>{
  const s=read(INDEX);
  const v=`ow-img-final-${sha12(read(MANIFEST))}`;
  assert.match(s,new RegExp(`service-image-manifest\\.js\\?v=${v}`));
  assert.doesNotMatch(s,/navigator\.serviceWorker\.register\(/);
  assert.match(s,/OW_SW_CLEANUP_FINAL_V1/);
});

test('6 service worker does not intercept fetch and unregisters itself',()=>{
  const s=read(SW);
  assert.doesNotMatch(s,/addEventListener\s*\(\s*['"]fetch['"]/);
  assert.doesNotMatch(s,/respondWith\s*\(/);
  assert.match(s,/self\.registration\.unregister\(\)/);
  assert.match(s,/caches\.keys\(\)/);
});

test('7 catalog remains exactly 285 services',()=>{
  const s=read(SERVICES);
  const hits=s.match(/\bid\s*:/g);
  assert.equal(hits?.length,285);
});

test('8 manifest has exactly 285 local SVG entries',()=>{
  const s=read(MANIFEST);
  const count=(s.match(/"path"\s*:\s*"\/assets\/service-images\//g)||[]).length;
  assert.equal(count,285);
  assert.doesNotMatch(s,/https?:\/\//i);
  assert.doesNotMatch(s,/_image-unavailable/i);
});

test('9 platform-v11.js parses',()=>{
  const r=spawnSync(process.execPath,['--check',V11],{encoding:'utf8'});
  assert.equal(r.status,0,`${V11}\n${r.stderr}`);
});

test('10 rejected services use modern local semantic SVG kinds',()=>{
  const src=read(MANIFEST);
  const expected={
    'community-community':'community',
    'community-family':'family',
    'community-children':'children',
    'living-real-estate':'real-estate',
    'living-rent-buy':'rent-buy',
    'work-jobs':'jobs',
    'health-doctors':'doctors',
    'travel-flights':'flights'
  };
  for(const [id,kind] of Object.entries(expected)){
    const re=new RegExp(`"${id}"\\s*:\\s*\\{[\\s\\S]*?"kind"\\s*:\\s*"${kind}"`);
    assert.match(src,re,`${id} must map to ${kind}`);
  }
});

test('11 no legacy photo extensions are referenced by the service manifest',()=>{
  const s=read(MANIFEST);
  assert.doesNotMatch(s,/\/assets\/service-images\/[^"']+\\.(?:jpg|jpeg|png|webp)\b/i);
});
