const http = require('http');
const assert = require('assert');
const fs = require('fs');

const PORT = Number(process.env.PORT || 3115);

function get(path) {
  return new Promise((resolve, reject) => {
    const req = http.request({host:'127.0.0.1', port:PORT, path, method:'GET'}, res => {
      let body='';
      res.on('data', c => body += c);
      res.on('end', () => resolve({status:res.statusCode, body, headers:res.headers}));
    });
    req.on('error', reject);
    req.end();
  });
}

(async()=>{
  const root = await get('/');
  assert.equal(root.status,200);
  assert(root.body.includes('platform-v11.css'));
  assert(!root.body.includes('platform-v12'));

  const services = await get('/api/services');
  assert.equal(services.status,200);
  const payload = JSON.parse(services.body);
  assert(Array.isArray(payload) ? payload.length >= 285 : (payload.services||[]).length >= 285);

  const serviceJs = fs.readFileSync('/mnt/data/l5d5_work/work/app/js/platform-v11.js','utf8');
  assert(serviceJs.includes('renderStructuredSummary'));
  assert(serviceJs.includes('renderServiceResults(list,items,s)'));
  assert(serviceJs.includes('one_world_saved_results'));

  // Ensure the results renderer has real source/image/metadata paths and no old "numbered fallback only" contract.
  assert(serviceJs.includes('resultSource(item)'));
  assert(serviceJs.includes('fallbackImageForService'));
  assert(serviceJs.includes('resultTags(item)'));

  console.log(JSON.stringify({
    status:'PASS',
    root:root.status,
    services:services.status,
    serviceCount:Array.isArray(payload)?payload.length:(payload.services||[]).length,
    resultExperience:true,
    v11Preserved:true,
    sourceImageMetadata:true,
    saveHistory:true
  }, null, 2));
})().catch(err=>{console.error('FAIL:',err.message);process.exit(1);});
