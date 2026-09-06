'use strict';
const http = require('http');
const { ONE_WORLD_SERVICES } = require('../app/data/services');
const { activationForService } = require('../backend/providers/provider-activation');

function get(path) {
  return new Promise((resolve, reject) => {
    const req=http.request({host:'127.0.0.1',port:Number(process.env.TEST_PORT||3128),path,method:'GET'},res=>{
      let body='';
      res.on('data',c=>body+=c);
      res.on('end',()=>resolve({status:res.statusCode,body}));
    });
    req.on('error',reject); req.end();
  });
}
(async()=>{
  const failures=[];
  if(ONE_WORLD_SERVICES.length!==285) failures.push(`services=${ONE_WORLD_SERVICES.length}`);
  for(const id of ['global-weather','global-currency-exchange','education-books-resources','education-research','education-education-scholarships','work-jobs','travel-hotels','health-doctors','health-medicines-pharmacies','health-dental']){
    const a=activationForService(id);
    if(!a || !a.provider) failures.push(`${id}: missing activation provider`);
  }
  const h=await get('/api/health');
  const e=await get('/api/providers/e2e?service=global-weather&country=eg&location=Cairo&lang=en');
  if(h.status!==200) failures.push(`health=${h.status}`);
  if(e.status!==200) failures.push(`e2e=${e.status}`);
  let data=null; try{data=JSON.parse(e.body)}catch{failures.push('e2e invalid json')}
  if(!data || data.results?.[0]?.service!=='global-weather') failures.push('weather e2e payload');
  console.log(JSON.stringify({status:failures.length?'FAIL':'PASS',services:ONE_WORLD_SERVICES.length,health:h.status,e2e:e.status,resultStatus:data?.results?.[0]?.status||null,failures},null,2));
  process.exitCode=failures.length?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
