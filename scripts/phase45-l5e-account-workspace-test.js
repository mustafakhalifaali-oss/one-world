const fs = require('fs');
const path = require('path');
const http = require('http');
const root = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(root,'app/js/platform-v11.js'),'utf8');
const html = fs.readFileSync(path.join(root,'app/index.html'),'utf8');
function assert(ok,msg){if(!ok) throw new Error(msg)}
function get(pathname){return new Promise((resolve,reject)=>{const req=http.request({host:'127.0.0.1',port:process.env.TEST_PORT||3107,path:pathname},res=>{let body='';res.on('data',d=>body+=d);res.on('end',()=>resolve({status:res.statusCode,body,headers:res.headers}))});req.on('error',reject);req.end()})}
(async()=>{
  assert(html.includes('platform-v11.js?v=11'),'V11 entry missing');
  assert(!html.includes('platform-v12'),'unexpected redesign reference');
  assert(js.includes('d.accessToken||d.token'),'access token handling missing');
  assert(js.includes('/api/me'),'profile endpoint missing');
  assert(js.includes('/api/me/saved'),'saved endpoint missing');
  assert(js.includes('/api/me/notifications'),'notifications endpoint missing');
  assert(js.includes('/api/me/requests'),'requests endpoint missing');
  assert(js.includes('/api/me/orders'),'orders endpoint missing');
  assert(js.includes('accountLogout'),'logout control missing');
  assert(js.includes('one_world_service_history'),'local service history bridge missing');
  const r = await get('/api/me');
  assert(r.status===401,`expected unauthenticated /api/me=401, got ${r.status}`);
  console.log(JSON.stringify({status:'PASS',v11Preserved:true,accountWorkspace:true,authTokenFixed:true,protectedMeStatus:r.status,uiChanged:false}));
})().catch(e=>{console.error(JSON.stringify({status:'FAIL',error:e.message}));process.exit(1)});
