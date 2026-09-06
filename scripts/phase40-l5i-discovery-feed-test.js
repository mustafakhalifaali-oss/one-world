const assert = require('assert');
const http = require('http');
function request(path){return new Promise((resolve,reject)=>{const r=http.request({host:'127.0.0.1',port:3126,path,method:'GET'},res=>{let b='';res.on('data',c=>b+=c);res.on('end',()=>resolve({status:res.statusCode,body:b}));});r.on('error',reject);r.end();});}
(async()=>{
 const root=await request('/'); const live=await request('/api/platform/live'); const services=await request('/api/services'); const feed=await request('/api/discovery/feed?limit=18');
 assert.equal(root.status,200); assert.equal(live.status,200); assert.equal(services.status,200); assert.equal(feed.status,200);
 const ld=JSON.parse(live.body), sd=JSON.parse(services.body), fd=JSON.parse(feed.body);
 assert.equal(sd.count,285); assert.equal(ld.services,285); assert.ok(Array.isArray(fd.data)); assert.ok(fd.data.length>0 && fd.data.length<=18);
 assert.equal(fd.policy.liveMeansConnectedCapability,true); assert.equal(fd.policy.noSyntheticMetrics,true);
 const ids=new Set(fd.data.map(x=>x.service?.id)); assert.equal(ids.size,fd.data.length);
 console.log(JSON.stringify({status:'PASS',root:root.status,live:live.status,services:services.status,feed:feed.status,serviceCount:sd.count,feedCount:fd.count,personalized:fd.personalized,uniqueFeedItems:ids.size},null,2));
})().catch(e=>{console.error(e.stack);process.exit(1);});
