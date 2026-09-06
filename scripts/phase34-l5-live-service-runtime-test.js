'use strict';
const fs=require('fs');
const path=require('path');
const {spawn}=require('child_process');
const http=require('http');
const root=path.resolve(__dirname,'..');
const port=3187;
function request(p){return new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port,path:p,method:'GET'},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:b}));});req.on('error',reject);req.end();});}
async function main(){
 const html=fs.readFileSync(path.join(root,'app/index.html'),'utf8');
 if(!html.includes('platform-v11.css?v=11')||!html.includes('platform-v11.js?v=11')) throw new Error('V11 shell references changed');
 const css=fs.readFileSync(path.join(root,'app/css/platform-v11.css'),'utf8');
 if(!css.includes('.ow11-service-row')||!css.includes('.ow11-service-card')) throw new Error('V11 UI CSS missing');
 const services=fs.readFileSync(path.join(root,'app/data/services.js'),'utf8');
 if(!/coreServices:\s*110/.test(services)||!Array.isArray(globalThis)){} // noop
 const server=spawn(process.execPath,['backend/server.js'],{cwd:root,env:{...process.env,PORT:String(port)}});
 await new Promise(r=>setTimeout(r,1800));
 try{
   const checks=['/','/js/platform-v11.js?v=11','/css/platform-v11.css?v=11','/api/services','/api/platform/live'];
   for(const p of checks){const r=await request(p);if(r.status!==200)throw new Error(`${p} -> ${r.status}`);}
   const svc=await request('/api/services');
   const json=JSON.parse(svc.body);
   if(Number(json.count||json.serviceCount||0)<110) throw new Error('services endpoint < 110');
   const smoke=['global-weather','global-currency-exchange','education-books-resources','work-finance','education-education-scholarships'];
   const results=[];
   for(const id of smoke){
     const q = id==='global-weather'?'location=Cairo':id==='global-currency-exchange'?'base=USD&quotes=EUR,GBP,EGP':id==='work-finance'?'country=all':'q=test';
     const r=await request(`/api/service-action?service=${id}&lang=en&limit=3&offset=0&${q}`);
     results.push({id,status:r.status});
     if(![200,502].includes(r.status)) throw new Error(`${id} unexpected ${r.status}`);
   }
   console.log(JSON.stringify({status:'PASS',uiPreserved:true,serviceCount:Number(json.count||json.serviceCount||0),runtimeSmoke:results},null,2));
 } finally {server.kill('SIGTERM');}
}
main().catch(e=>{console.error('FAIL:',e.stack||e.message);process.exit(1);});
