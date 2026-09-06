const http = require('http');
function get(path){
  return new Promise((resolve,reject)=>{
    const req=http.request({host:'127.0.0.1',port:3000,path,method:'GET'},res=>{
      let body=''; res.on('data',c=>body+=c); res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}));
    }); req.on('error',reject); req.end();
  });
}
(async()=>{
  const root=await get('/');
  if(root.status!==200) throw new Error(`root=${root.status}`);
  if(!root.body.includes('/css/platform-v7.css?v=7')) throw new Error('V7 CSS missing from served HTML');
  if(!root.body.includes('js/platform-v7.js?v=7')) throw new Error('V7 JS missing from served HTML');
  if(root.body.includes('platform-v6.css')||root.body.includes('platform-v6.js')) throw new Error('legacy V6 references still served');
  const live=await get('/api/platform/live');
  if(live.status!==200) throw new Error(`live=${live.status}`);
  const css=await get('/css/platform-v7.css?v=7');
  const js=await get('/js/platform-v7.js?v=7');
  if(css.status!==200||js.status!==200) throw new Error(`assets css=${css.status} js=${js.status}`);
  const services=await get('/api/services');
  if(services.status!==200) throw new Error(`services=${services.status}`);
  const payload=JSON.parse(services.body);
  const count=Array.isArray(payload)?payload.length:(payload.services?.length||payload.data?.length||0);
  if(count<110) throw new Error(`services=${count}`);
  console.log(JSON.stringify({status:'PASS',build:'L5-V7',root:root.status,live:live.status,css:css.status,js:js.status,services:count}));
})().catch(e=>{console.error('FAIL:',e.message);process.exit(1)});
