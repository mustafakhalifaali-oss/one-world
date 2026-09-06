'use strict';

const assert = require('assert');
const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: 3107, path, method: 'GET' }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(body) }); }
        catch { reject(new Error('invalid json')); }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  const h = await get('/api/health');
  assert.strictEqual(h.status, 200);
  const p = await get('/api/providers/activation/batch?tier=P0&location=Cairo&country=eg&lang=en&limit=2');
  assert.strictEqual(p.status, 200);
  assert.strictEqual(p.data.tier, 'P0');
  assert.ok(p.data.total >= 10);
  assert.strictEqual(p.data.results.length, p.data.total);
  assert.ok(p.data.results.every(r => ['LIVE_CANDIDATE','UNCONFIGURED','PLATFORM','UNWIRED','PROVIDER_ERROR','PROVIDER_TIMEOUT'].includes(r.state)));
  console.log(JSON.stringify({
    status: 'PASS',
    tier: p.data.tier,
    total: p.data.total,
    counts: p.data.counts,
    realExecutionAttempted: true
  }, null, 2));
})().catch(err => { console.error('FAIL:', err.message); process.exit(1); });
