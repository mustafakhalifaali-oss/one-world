#!/usr/bin/env node
const fs=require('fs');
const path=require('path');
const http=require('http');

function assert(cond,msg){if(!cond) throw new Error(msg);}
function get(pathname){return new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port:3000,path:pathname,method:'GET'},res=>{let body='';res.on('data',c=>body+=c);res.on('end',()=>resolve({status:res.statusCode,body,headers:res.headers}));});req.on('error',reject);req.end();});}
(async()=>{
  const root=path.resolve(__dirname,'..');
  const html=fs.readFileSync(path.join(root,'app/index.html'),'utf8');
  const js=fs.readFileSync(path.join(root,'app/js/platform-v6.js'),'utf8');
  const css=fs.readFileSync(path.join(root,'app/css/platform-v6.css'),'utf8');
  assert(html.includes('id="domainGrid"'),'domainGrid missing');
  assert(html.includes('id="servicesSection"'),'servicesSection missing');
  assert(!html.includes('All 110 services'),'numeric all-services button should not be the primary service presentation');
  assert(js.includes('SERVICE_DOMAIN_ORDER'),'domain service rails missing');
  assert(js.includes('ow6-service-rail-track'),'horizontal rail renderer missing');
  assert(!js.includes('groups[d]||0} services'),'domain counts should not be rendered');
  assert(css.includes('L5-C.2 SERVICE NETWORK'),'rail css missing');
  assert(css.includes('overflow-x:auto'),'horizontal rail overflow missing');
  const d=require(path.join(root,'app/data/services.js'));
  const services=d.ONE_WORLD_SERVICES;
  assert(Array.isArray(services)&&services.length===110,`expected 110 services, got ${services?.length}`);
  const domains=[...new Set(services.map(s=>s.domain))];
  assert(domains.length===13,`expected 13 domains, got ${domains.length}`);
  for(const domain of domains) assert(services.filter(s=>s.domain===domain).length>0,`empty domain ${domain}`);
  const r=await get('/');
  assert(r.status===200,`root ${r.status}`);
  assert(r.body.includes('id="domainGrid"'),'served page missing service rail host');
  const live=await get('/api/platform/live');
  assert(live.status===200,`live ${live.status}`);
  const svc=await get('/api/services');
  assert(svc.status===200,'services endpoint failed');
  const payload=JSON.parse(svc.body);
  assert(Array.isArray(payload.services)&&payload.services.length===110,'api service count mismatch');
  console.log(JSON.stringify({status:'PASS',services:110,domains:13,allServicesVisibleByDomain:true,horizontalRails:true,domainCountsHidden:true,root:200,live:200,apiServices:200},null,2));
})().catch(e=>{console.error('FAIL:',e.message);process.exit(1);});
