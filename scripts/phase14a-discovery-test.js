const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

const root = path.resolve(__dirname, '..');
const registry = require(path.join(root, 'app/data/discovery-registry.json'));
const port = 3219;

function req(pathname) {
  return new Promise((resolve, reject) => {
    const r = http.get({ host: '127.0.0.1', port, path: pathname }, res => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    r.on('error', reject);
  });
}

async function waitForHealth(child) {
  const started = Date.now();
  let lastError = null;
  while (Date.now() - started < 7000) {
    try {
      const r = await req('/api/health');
      if (r.status === 200) return;
    } catch (error) {
      lastError = error;
    }
    await new Promise(r => setTimeout(r, 100));
  }
  throw lastError || new Error('server did not become healthy');
}

(async () => {
  if (Object.keys(registry).length !== 110) throw new Error('registry != 110');

  const adapters = Object.values(registry).filter(
    x => x.capability === 'LIVE_DISCOVERY' && x.provider === 'geoapify'
  );
  if (adapters.length !== 10) {
    throw new Error(`expected 10 adapters, got ${adapters.length}`);
  }

  if (!fs.existsSync(path.join(root, 'backend/routes/discovery.js'))) {
    throw new Error('discovery route missing');
  }

  const child = spawn(process.execPath, ['backend/server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(port), GOOGLE_PLACES_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk.toString(); });

  try {
    await waitForHealth(child);

    const config = await req(
      '/api/discovery?service=travel-hotels&location=Cairo&lang=en&limit=1'
    );

    if (config.status !== 200) {
      throw new Error(`discovery endpoint=${config.status}; stderr=${stderr}`);
    }

    const body = JSON.parse(config.body);
    if (body.capability !== 'LIVE_DISCOVERY') {
      throw new Error('wrong capability');
    }
    if (body.provider !== 'geoapify') {
      throw new Error('wrong provider');
    }
    if (body.enabled !== false) {
      throw new Error('expected disabled provider without API key');
    }

    console.log('PASS: Phase 1.4-A discovery engine');
    console.log('adapters=10');
    console.log('health=200');
    console.log('discoveryProbe=200');
    console.log('providerDisabledWithoutKey=true');
  } finally {
    child.kill('SIGTERM');
  }
})().catch(err => {
  console.error('FAIL:', err.message);
  process.exit(1);
});
