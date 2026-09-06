const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const root = path.resolve(__dirname, '..');
const port = 3241;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function request(pathname) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: pathname, method: 'GET' }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        let data = null;
        try { data = JSON.parse(body); } catch {}
        resolve({ status: res.statusCode, headers: res.headers, data, body });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

(async () => {
  for (const file of [
    'backend/core/production.js',
    'backend/core/auth.js',
    'backend/routes/readiness.js',
    'scripts/backup-production.sh',
    'scripts/restore-production.sh',
    'scripts/production-preflight.js'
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
      try { if ((await request('/api/health')).status === 200) break; } catch {}
      await sleep(100);
    }

    const health = await request('/api/health');
    if (health.status !== 200 || !health.headers['x-request-id']) throw new Error('health/request-id');

    const readiness = await request('/api/readiness');
    if (readiness.status !== 200 || readiness.data?.status !== 'ready') throw new Error('readiness');

    const services = await request('/api/services');
    const count = services.data?.count ?? services.data?.services?.length ?? services.data?.data?.length;
    if (services.status !== 200 || count !== 110) throw new Error(`services count=${count}`);

    const core = await request('/api/core/users');
    if (core.status !== 401) throw new Error(`core boundary=${core.status}`);

    const commerce = await request('/api/commerce/search?mode=marketplace&limit=3&offset=0');
    if (commerce.status !== 200 || commerce.data?.capability !== 'LIVE_PLATFORM' || commerce.data?.provider !== 'one-world-commerce' || commerce.data?.transactional !== false) {
      throw new Error('commerce marketplace contract');
    }

    const providerStatus = await request('/api/providers/status');
    if (providerStatus.status !== 200 || !Array.isArray(providerStatus.data?.providers)) throw new Error('provider status');

    let limited = false;
    for (let i = 0; i < 125; i++) {
      const r = await request('/api/health');
      if (r.status === 429) { limited = true; break; }
    }
    if (!limited) throw new Error('rate limiter did not trigger');

    console.log('PASS: L4-I production foundation gate');
    console.log('requestId=ok');
    console.log('readiness=ok');
    console.log('services=110');
    console.log('coreBoundary=401');
    console.log('commerceMarketplace=LIVE_PLATFORM');
    console.log('providerStatus=ok');
    console.log('rateLimit=429');
  } finally {
    child.kill('SIGTERM');
    await sleep(250);
  }
})().catch(error => {
  console.error('FAIL:', error.message);
  process.exit(1);
});
