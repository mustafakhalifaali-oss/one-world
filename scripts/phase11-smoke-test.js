#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.OW_SMOKE_PORT || 3221);
const BASE = `http://127.0.0.1:${PORT}`;
const failures = [];
const pass = m => console.log(`PASS: ${m}`);
const fail = m => { failures.push(m); console.error(`FAIL: ${m}`); };
function syntax(file) {
  const { spawnSync } = require('child_process');
  const r = spawnSync(process.execPath, ['--check', path.join(ROOT, file)], { encoding: 'utf8' });
  if (r.status === 0) pass(`syntax ${file}`);
  else fail(`syntax ${file}: ${r.stderr.trim()}`);
}
async function req(p, options={}) { const r = await fetch(`${BASE}${p}`, options); const text = await r.text(); let json=null; try { json=JSON.parse(text); } catch {} return {r,text,json}; }
(async()=>{
  console.log('=== ONE WORLD PHASE 1.1 SMOKE TEST ===');
  [
    'backend/server.js','backend/providers/http.js','backend/providers/serpapi.js','backend/providers/wikimedia.js',
    'backend/routes/images.js','backend/routes/travel.js','backend/routes/business.js',
    'app/js/platform.js','app/js/catalog-platform.js','app/js/business.js','app/js/travel.js','app/js/language.js'
  ].forEach(syntax);
  const index=fs.readFileSync(path.join(ROOT,'app/index.html'),'utf8');
  if(index.includes('\\n')) fail('index has literal \\n'); else pass('index has no literal \\n sequences');
  for (const marker of ['data/services.js','js/catalog-platform.js?v=3','css/catalog-platform.css?v=3']) index.includes(marker)?pass(`index loads ${marker}`):fail(`index missing ${marker}`);
  const mod=require(path.join(ROOT,'app/data/services.js')); const services=Array.isArray(mod)?mod:(mod.ONE_WORLD_SERVICES||[]);
  services.length===110?pass('service catalog=110'):fail(`service catalog=${services.length}`);
  const ids=new Set(services.map(x=>x.id)); ids.size===110?pass('service IDs unique'):fail('service IDs not unique');
  const aliases={living:'home'}; const domains=new Set(services.map(s=>aliases[s.domain]||s.domain)); domains.size===13?pass('canonical domains=13'):fail(`canonical domains=${domains.size}`);
  const child=spawn(process.execPath,['backend/server.js'],{cwd:ROOT,env:{...process.env,PORT:String(PORT)},stdio:'ignore'});
  await new Promise(r=>setTimeout(r,800));
  try {
    let x=await req('/api/health'); x.r.status===200?pass('/api/health=200'):fail(`/api/health=${x.r.status}`);
    x=await req('/api/images?q=airplane'); if([200,502].includes(x.r.status)) pass(`/api/images responds=${x.r.status}`); else fail(`/api/images=${x.r.status}`);
    x=await req('/js/catalog-platform.js?v=3'); x.r.status===200?pass('catalog JS=200'):fail(`catalog JS=${x.r.status}`);
    x=await req('/css/catalog-platform.css?v=3'); x.r.status===200?pass('catalog CSS=200'):fail(`catalog CSS=${x.r.status}`);
    x=await req('/api/travel/flights/search',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({origin:'CAI',destination:'MAD',departureDate:'2026-09-15',passengers:1,cabinClass:'economy'})});
    x.r.status===200?pass(`/api/travel/flights/search=200 (${x.json?.provider||'unknown'})`):fail(`/api/travel/flights/search=${x.r.status}`);
  } finally { child.kill('SIGTERM'); }
  if(failures.length){ console.error(`FAIL: ${failures.length} checks failed`); process.exit(1); }
  console.log('PASS: Phase 1.1 smoke test complete');
})().catch(e=>{ console.error('FAIL: smoke test crashed',e); process.exit(1); });
