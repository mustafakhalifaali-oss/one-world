#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
const BASE=process.env.OW_BASE_URL||'http://127.0.0.1:3000';
const root=new URL(BASE);
const get=p=>fetch(new URL(p,root));
function fail(m){ console.error(`RUNTIME_HTTP_FAIL: ${m}`); process.exitCode=1; }

const health=await get('/api/health');
if(health.status!==200) fail(`/api/health status=${health.status}`);

const htmlRes=await get('/');
if(htmlRes.status!==200) fail(`/ status=${htmlRes.status}`);
const html=await htmlRes.text();
if(/navigator\.serviceWorker\.register\(/.test(html)) fail('served HTML still registers service worker');
if(!/service-image-manifest\.js\?v=ow-img-final-[a-f0-9]{12}/.test(html)) fail('served HTML lacks hashed manifest');

const mr=await get('/data/service-image-manifest.js?runtime-test');
if(mr.status!==200) fail(`manifest status=${mr.status}`);
const src=await mr.text();
const ctx={window:{}}; vm.runInNewContext(src,ctx);
const manifest=ctx.window.ONE_WORLD_SERVICE_IMAGES||{};
const ids=Object.keys(manifest);
if(ids.length!==285) fail(`manifest entries=${ids.length}`);

let bad=0;
const queue=[...ids];
const workers=Array.from({length:16},async()=>{
  while(queue.length){
    const id=queue.shift();
    const p=manifest[id]?.path;
    if(typeof p!=='string'){ bad++; console.error(`BAD ${id} path missing`); continue; }
    const r=await get(`${p}?runtime=${Date.now()}`);
    const ct=(r.headers.get('content-type')||'').toLowerCase();
    if(r.status!==200 || !ct.includes('image/svg+xml')){
      bad++;
      console.error(`BAD ${id} status=${r.status} ct=${ct}`);
    } else {
      await r.arrayBuffer();
    }
  }
});
await Promise.all(workers);
if(bad) fail(`bad static images=${bad}`);
else console.log('RUNTIME_HTTP_ALL_285_STATIC=PASS');
