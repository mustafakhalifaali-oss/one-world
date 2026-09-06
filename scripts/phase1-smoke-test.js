#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.OW_SMOKE_PORT || 3219);
const BASE = `http://127.0.0.1:${PORT}`;

const failures = [];

function fail(message) {
  failures.push(message);
  console.error(`FAIL: ${message}`);
}

function pass(message) {
  console.log(`PASS: ${message}`);
}

function runCheck(file) {
  const full = path.join(ROOT, file);
  if (!fs.existsSync(full)) {
    fail(`missing ${file}`);
    return;
  }
  const result = require('child_process').spawnSync(
    process.execPath,
    ['--check', full],
    { encoding: 'utf8' }
  );
  if (result.status !== 0) {
    fail(`syntax ${file}: ${result.stderr.trim()}`);
  } else {
    pass(`syntax ${file}`);
  }
}

function canonicalDomain(value) {
  const raw = String(value || 'global')
    .trim()
    .toLowerCase()
    .replaceAll('_', '-')
    .replace(/\s+/g, '-');

  const aliases = {
    living: 'home',
    'living-housing': 'home',
    mobility: 'travel',
    'travel-mobility': 'travel',
    housing: 'home',
    'home-housing': 'home',
    economy: 'work',
    'work-economy': 'work',
    knowledge: 'education',
    care: 'health',
    emergency: 'safety',
    shopping: 'food',
    'food-shopping': 'food',
    services: 'daily',
    'daily-services': 'daily',
    telecom: 'technology',
    tech: 'technology',
    'telecom-tech': 'technology',
    family: 'community',
    culture: 'entertainment',
    sustainability: 'environment'
  };

  const domains = new Set([
    'travel', 'home', 'work', 'education', 'health',
    'safety', 'food', 'daily', 'technology', 'community',
    'entertainment', 'environment', 'global'
  ]);

  const resolved = aliases[raw] || raw;
  return domains.has(resolved) ? resolved : 'global';
}

async function request(pathname, options = {}) {
  const response = await fetch(`${BASE}${pathname}`, options);
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { response, text, json };
}

async function main() {
  console.log('=== ONE WORLD PHASE 1 SMOKE TEST ===');
  console.log(`base=${BASE}`);

  const syntaxFiles = [
    'backend/server.js',
    'backend/routes/health.js',
    'backend/routes/services.js',
    'backend/routes/travel.js',
    'backend/routes/business.js',
    'backend/routes/monetization.js',
    'backend/providers/http.js',
    'backend/providers/serpapi.js',
    'app/js/platform.js',
    'app/js/catalog-platform.js',
    'app/js/business.js',
    'app/js/travel.js',
    'app/js/language.js'
  ];

  for (const file of syntaxFiles) runCheck(file);

  const index = fs.readFileSync(
    path.join(ROOT, 'app/index.html'),
    'utf8'
  );

  if (index.includes('\\n')) {
    fail('app/index.html contains literal \\n sequences');
  } else {
    pass('index has no literal \\n sequences');
  }

  for (const marker of [
    'data/services.js',
    'js/platform.js',
    'js/catalog-platform.js'
  ]) {
    if (!index.includes(marker)) fail(`index missing ${marker}`);
    else pass(`index loads ${marker}`);
  }

  const servicesModule = require(
    path.join(ROOT, 'app/data/services.js')
  );

  const services = Array.isArray(servicesModule)
    ? servicesModule
    : (servicesModule.ONE_WORLD_SERVICES || servicesModule.services || []);

  if (services.length !== 110) {
    fail(`expected 110 services, got ${services.length}`);
  } else {
    pass('service catalog count = 110');
  }

  const ids = new Set(services.map(x => x.id));
  if (ids.size !== services.length) {
    fail('service IDs are not unique');
  } else {
    pass('service IDs unique');
  }

  const canonicalDomains = new Set(
    services.map(s => canonicalDomain(s.domain))
  );
  if (canonicalDomains.size !== 13) {
    fail(`expected 13 canonical domains, got ${canonicalDomains.size}`);
  } else {
    pass('canonical domain count = 13');
  }

  const duffelHits = [];
  for (const dir of ['backend', 'app']) {
    const root = path.join(ROOT, dir);
    const stack = [root];
    while (stack.length) {
      const current = stack.pop();
      for (const name of fs.readdirSync(current)) {
        if (/\.(backup|before-|bak)$/.test(name)) continue;
        const full = path.join(current, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) stack.push(full);
        else if (/\.(js|html|css|json|md)$/.test(name)) {
          const text = fs.readFileSync(full, 'utf8');
          if (/duffel/i.test(text)) duffelHits.push(path.relative(ROOT, full));
        }
      }
    }
  }

  if (duffelHits.length) {
    fail(`Duffel references remain in active files: ${[...new Set(duffelHits)].join(', ')}`);
  } else {
    pass('no Duffel references in active app/backend files');
  }

  const child = spawn(
    process.execPath,
    ['backend/server.js'],
    {
      cwd: ROOT,
      env: { ...process.env, PORT: String(PORT) },
      stdio: ['ignore', 'pipe', 'pipe']
    }
  );

  let logs = '';
  child.stdout.on('data', d => { logs += d.toString(); });
  child.stderr.on('data', d => { logs += d.toString(); });

  let runtimeError = null;
  try {
    await new Promise(resolve => setTimeout(resolve, 900));

    const health = await request('/api/health');
    if (health.response.status !== 200) {
      fail(`/api/health -> HTTP ${health.response.status}`);
    } else {
      pass('/api/health -> 200');
    }

    const servicesApi = await request('/api/services');
    if (servicesApi.response.status !== 200) {
      fail(`/api/services -> HTTP ${servicesApi.response.status}`);
    } else if (servicesApi.json?.count !== 110) {
      fail(`/api/services count expected 110, got ${servicesApi.json?.count}`);
    } else if (!Array.isArray(servicesApi.json?.services) || servicesApi.json.services.length !== 110) {
      fail('/api/services payload does not contain 110 services');
    } else {
      pass('/api/services -> 110 services');
    }

    for (const asset of [
      '/js/platform.js',
      '/js/catalog-platform.js?v=2',
      '/js/business.js',
      '/js/travel.js',
      '/js/language.js',
      '/css/catalog-platform.css?v=2',
      '/css/travel.css'
    ]) {
      const result = await request(asset);
      if (result.response.status !== 200) fail(`${asset} -> HTTP ${result.response.status}`);
      else pass(`${asset} -> 200`);
    }

    const flight = await request('/api/travel/flights/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin: 'CAI',
        destination: 'MAD',
        departureDate: '2026-09-15',
        passengers: 1,
        cabinClass: 'economy'
      })
    });

    if (flight.response.status !== 200) {
      fail(`/api/travel/flights/search -> HTTP ${flight.response.status}`);
    } else if (flight.json?.provider !== 'serpapi') {
      fail(`travel provider expected serpapi, got ${flight.json?.provider}`);
    } else if (flight.json?.enabled && !Array.isArray(flight.json?.offers)) {
      fail('SerpApi enabled but offers array is missing');
    } else {
      pass(`/api/travel/flights/search -> 200 (provider=${flight.json?.provider}, enabled=${flight.json?.enabled})`);
    }

    const businessRevenue = await request('/api/business/revenue');
    if (![200, 401].includes(businessRevenue.response.status)) {
      fail(`/api/business/revenue unexpected HTTP ${businessRevenue.response.status}`);
    } else {
      pass(`/api/business/revenue auth behavior -> HTTP ${businessRevenue.response.status}`);
    }

  } catch (error) {
    runtimeError = error;
    fail(`runtime smoke exception: ${error.message}`);
  } finally {
    child.kill('SIGTERM');
  }

  if (runtimeError || logs.includes('SyntaxError')) {
    console.error(logs);
  }

  if (failures.length) {
    console.error(`\nFAIL: ${failures.length} release checks failed`);
    process.exitCode = 1;
  } else {
    console.log('\nPASS: Phase 1 smoke test complete');
    console.log(`services=${services.length}`);
    console.log(`domains=${canonicalDomains.size}`);
    console.log('http=healthy');
    console.log('travel=validated');
    console.log('business=revenue route validated');
    console.log('duffel=not referenced by active files');
  }
}

main().catch(error => {
  console.error(`FAIL: ${error.stack || error.message}`);
  process.exitCode = 1;
});
