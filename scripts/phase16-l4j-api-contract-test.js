const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const root = path.resolve(__dirname, '..');
const port = 3242;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function request(pathname) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: pathname, method: 'GET' }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        let data = null;
        try { data = JSON.parse(body); } catch {}
        resolve({ status: res.statusCode, headers: res.headers, data });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  for (const file of [
    'backend/api/contracts.js',
    'backend/routes/contracts.js',
    'backend/routes/v1.js',
    'backend/server.js'
  ]) {
    if (!fs.existsSync(path.join(root, file))) throw new Error(`missing ${file}`);
  }

  const child = spawn(process.execPath, ['backend/server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), GEOAPIFY_API_KEY: '', SERPAPI_KEY: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    for (let i = 0; i < 80; i++) {
      try { if ((await request('/api/v1/health')).status === 200) break; } catch {}
      await sleep(100);
    }

    const health = await request('/api/v1/health');
    if (health.status !== 200 || health.data?.status !== 'ok' || health.headers['x-api-version'] !== '1') throw new Error('v1 health contract');

    const contracts = await request('/api/v1/contracts');
    if (contracts.status !== 200 || contracts.data?.apiVersion !== '1' || contracts.data?.contractVersion !== '1.0.0') throw new Error('contracts registry');

    const services = await request('/api/v1/services');
    if (services.status !== 200 || (services.data?.count ?? 0) !== 110) throw new Error('v1 services count');

    const invalid = await request('/api/v1/discovery?service=travel-hotels&limit=0');
    if (invalid.status !== 422 || invalid.data?.code !== 'VALIDATION_ERROR') throw new Error('v1 validation');

    const missing = await request('/api/v1/unknown');
    if (missing.status !== 404 || missing.data?.code !== 'NOT_FOUND') throw new Error('v1 not found');

    const readiness = await request('/api/v1/readiness');
    if (readiness.status !== 200) throw new Error('v1 readiness');

    console.log('PASS: L4-J API contract and versioning gate');
    console.log('v1Health=ok');
    console.log('contracts=1.0.0');
    console.log('services=110');
    console.log('validation=422');
    console.log('notFound=404');
    console.log('readiness=ok');
  } finally {
    child.kill('SIGTERM');
    await sleep(250);
  }
})().catch(error => {
  console.error('FAIL:', error.message);
  process.exit(1);
});
