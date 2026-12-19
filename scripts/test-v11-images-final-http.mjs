#!/usr/bin/env node
/**
 * Served-runtime check. Start the backend first.
 *   node scripts/test-v11-images-final-http.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';

const BASE=process.env.OW_BASE_URL||'http://127.0.0.1:3000';
const root=new URL(BASE);
function fail(msg){console.error(`HTTP_IMAGE_TEST_FAIL: ${msg}`);process.exitCode=1;}
async function get(pathname, init){
  const res=await fetch(new URL(pathname,root),init);
  return res;
}

const home=await get('/');
if(home.status!==200) fail(`/ status=${home.status}`);
const html=await home.text();
if(!/service-image-manifest\.js\?v=ow-img-final-[a-f0-9]{12}/.test(html)) fail('served index has no final manifest version');
if(!/platform-v11\.js\?v=11&img=ow-img-final-[a-f0-9]{12}/.test(html)) fail('served index has no final V11 image version');
if(/serviceWorker\.register\(/.test(html)) fail('legacy service worker registration still served');

const manifestRes=await get('/data/service-image-manifest.js?v=runtime-check');
if(manifestRes.status!==200) fail(`manifest status=${manifestRes.status}`);
const manifestSource=await manifestRes.text();
const ctx={window:{}}; vm.runInNewContext(manifestSource,ctx);
const manifest=ctx.window.ONE_WORLD_SERVICE_IMAGES||{};
const ids=Object.keys(manifest);
if(ids.length!==285) fail(`manifest entries=${ids.length}`);

let bad=0;
const queue=[...ids];
const workers=Array.from({length:16},async()=>{
  while(queue.length){
    const id=queue.shift();
    const p=manifest[id]?.path;
    if(typeof p!=='string'){ bad++; continue; }
    const r=await get(p+'?v=runtime-check');
    const ct=r.headers.get('content-type')||'';
    const cc=r.headers.get('cache-control')||'';
    const text=await r.text();
    if(r.status!==200 || !ct.includes('image/svg+xml') || !/^public, max-age=31536000, immutable$/.test(cc) || !text.includes('data-ow-source="local-generated"')){
      bad++;
      console.error(`BAD ${id} status=${r.status} ct=${ct} cc=${cc}`);
    }
  }
});
await Promise.all(workers);
if(bad) fail(`bad image responses=${bad}`);
else console.log('IMAGE_HTTP_ALL_285=PASS');
