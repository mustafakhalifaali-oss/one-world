'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process');
const root=path.resolve(__dirname,'..'),port=3236;
const req=p=>new Promise((res,rej)=>{const r=http.get({host:'127.0.0.1',port,path:p},x=>{let b='';x.on('data',c=>b+=c);x.on('end',()=>res({status:x.statusCode,body:b}));});r.on('error',rej);});
async function wait(){const t=Date.now();while(Date.now()-t<7000){try{if((await req('/api/health')).status===200)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('server did not become healthy')}
(async()=>{
 const html=fs.readFileSync(path.join(root,'app/index.html'),'utf8'),js=fs.readFileSync(path.join(root,'app/js/platform-v11.js'),'utf8');
 if(!html.includes('id="discoveryRail"'))throw Error('discovery rail missing');
 if(!js.includes("'/api/discovery/feed?limit=18&offset=0'"))throw Error('discovery integration missing');
 if(!html.includes('/css/platform-v11.css?v=11'))throw Error('V11 stylesheet missing');
 const child=spawn(process.execPath,['backend/server.js'],{cwd:root,env:{...process.env,PORT:String(port),GEOAPIFY_API_KEY:''},stdio:['ignore','pipe','pipe']});
 let err='';child.stderr.on('data',c=>err+=c);
 try{await wait();const a=await req('/'),f=await req('/api/discovery/feed?limit=18&offset=0');if(a.status!==200)throw Error('root '+a.status);if(f.status!==200)throw Error('feed '+f.status+' '+err);const d=JSON.parse(f.body);if(d.capability!=='DISCOVERY_FEED')throw Error('capability');if(!d.results?.length)throw Error('empty');const ids=d.results.map(x=>x.id),domains=new Set(d.results.map(x=>x.domain));if(new Set(ids).size!==ids.length)throw Error('duplicates');if(domains.size<2)throw Error('not diverse');console.log(JSON.stringify({status:'PASS',v11Preserved:true,discoveryRail:true,feed:200,items:d.results.length,domainDiversity:domains.size}));}finally{child.kill('SIGTERM')}})().catch(e=>{console.error('FAIL:',e.message);process.exit(1)});
