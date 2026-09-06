'use strict';
const assert = require('assert');
const http = require('http');
function get(path) {
  return new Promise((resolve, reject) => {
    const req = http.request({host:'127.0.0.1', port:3106, path, method:'GET'}, res => {
      let body='';
      res.on('data', c => body += c);
      res.on('end', () => {
        try { resolve({status:res.statusCode, data:JSON.parse(body)}); }
        catch(e){ reject(new Error('invalid json')); }
      });
    });
    req.on('error', reject);
    req.end();
  });
}
(async()=>{
  const h = await get('/api/health');
  assert.strictEqual(h.status, 200);
  const p = await get('/api/providers/activation/plan');
  assert.strictEqual(p.status, 200);
  assert.strictEqual(p.data.total, 285);
  assert.strictEqual(p.data.priorities.length, 285);
  assert.ok(p.data.priorities.some(x => x.id === 'health-doctors' && x.tier === 'P0'));
  console.log(JSON.stringify({status:'PASS', health:h.status, total:p.data.total, p0:p.data.priorities.filter(x=>x.tier==='P0').length}, null, 2));
})().catch(err=>{console.error('FAIL:', err.message);process.exit(1);});
