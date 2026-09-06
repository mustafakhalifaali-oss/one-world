'use strict';

const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: 3000, path, method: 'GET' }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(body) }); }
        catch (e) { reject(new Error(`Invalid JSON ${path}: ${e.message}`)); }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  const r = await get('/api/services/runtime');
  if (r.status !== 200) throw new Error(`runtime matrix HTTP ${r.status}`);
  const d = r.data;
  const fail = [];
  if (d.totals?.services !== 285) fail.push(`services=${d.totals?.services}`);
  if (d.totals?.operationalCore !== 110) fail.push(`operationalCore=${d.totals?.operationalCore}`);
  if (d.totals?.expansionCatalog !== 175) fail.push(`expansionCatalog=${d.totals?.expansionCatalog}`);
  if (d.totals?.specializedRoutes < 25) fail.push(`specializedRoutes=${d.totals?.specializedRoutes}`);
  if (d.services?.length !== 285) fail.push(`matrixRows=${d.services?.length}`);
  if (fail.length) throw new Error(fail.join(', '));

  const live = d.services.filter(s => ['LIVE','LIVE_DATA','LIVE_PLATFORM','OFFICIAL_SOURCE'].includes(s.executionState)).length;
  const routed = d.services.filter(s => s.specializedRoute).length;
  const unwired = d.services.filter(s => s.executionState === 'UNWIRED').length;
  console.log(JSON.stringify({
    status: 'PASS',
    version: d.version,
    services: d.totals.services,
    operationalCore: d.totals.operationalCore,
    expansionCatalog: d.totals.expansionCatalog,
    specializedRoutes: routed,
    currentlyLiveOrOfficial: live,
    unwiredExpansion: unwired
  }, null, 2));
})().catch(err => { console.error(`FAIL: ${err.message}`); process.exit(1); });
