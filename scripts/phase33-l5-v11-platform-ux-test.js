const fs=require('fs');
const path=require('path');
const http=require('http');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'app','index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'app','css','platform-v11.css'),'utf8');
const js=fs.readFileSync(path.join(root,'app','js','platform-v11.js'),'utf8');
const servicesModule=require(path.join(root,'app','data','services.js'));
const services=servicesModule.ONE_WORLD_SERVICES || [];
function assert(ok,msg){if(!ok)throw new Error(msg)}
function get(pathname){return new Promise((resolve,reject)=>{const req=http.get({host:'127.0.0.1',port:Number(process.env.PORT||3000),path:pathname},res=>{let body='';res.on('data',c=>body+=c);res.on('end',()=>resolve({status:res.statusCode,body,headers:res.headers}))});req.on('error',reject)})}
(async()=>{
  assert(services.length>=110,'services below 110');
  assert(/platform-v11\.css\?v=11/.test(html),'V11 CSS not served by app/index.html');
  assert(/platform-v11\.js\?v=11/.test(html),'V11 JS not served by app/index.html');
  assert(!/platform-v6\.js/.test(html),'legacy V6 script still loaded');
  assert(!/catalog-platform\.js/.test(html),'legacy catalog script still loaded');
  assert(/ow11-domain-rail/.test(html),'domain rail missing');
  assert(/ow11-service-rails/.test(html),'service rails missing');
  assert(/ow11-business-rail/.test(html),'business rail missing');
  assert(/currencyBtn/.test(html),'currency action missing');
  assert(/accountBtn/.test(html),'account action missing');
  assert(/languageBtn/.test(html),'language action missing');
  assert(/brand-mark/.test(html),'global brand mark missing');
  assert(/scroll-snap-type:x proximity/.test(css),'horizontal rail missing');
  assert(/service-action/.test(js),'service action execution missing');
  const rootRes=await get('/');
  assert(rootRes.status===200,'root != 200');
  assert(rootRes.headers['content-type']?.includes('text/html'),'root not html');
  assert(rootRes.body.includes('platform-v11.css?v=11'),'served root does not contain V11 CSS');
  assert(rootRes.body.includes('platform-v11.js?v=11'),'served root does not contain V11 JS');
  const live=await get('/api/platform/live');assert(live.status===200,'platform live != 200');
  const svc=await get('/api/services');assert(svc.status===200,'services != 200');
  console.log(JSON.stringify({status:'PASS',build:'L5-V11',services:services.length,root:rootRes.status,live:live.status,servicesApi:svc.status,horizontalSections:true,legacyFrontendRemoved:true,account:true,business:true,language:true,currency:true},null,2));
})().catch(e=>{console.error(e.message);process.exit(1)});
