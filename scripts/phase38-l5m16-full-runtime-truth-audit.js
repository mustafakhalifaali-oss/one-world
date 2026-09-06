const http = require('http');
const fs = require('fs');
const path = require('path');

const BASE = 'http://127.0.0.1:3000';
const ROOT = process.cwd();

function request(url, timeout = 7000) {
  return new Promise((resolve) => {
    const started = Date.now();

    const req = http.get(url, (res) => {
      let body = '';

      res.on('data', chunk => body += chunk);

      res.on('end', () => {
        resolve({
          url,
          status: res.statusCode,
          ms: Date.now() - started,
          body: body.slice(0, 200000)
        });
      });
    });

    req.setTimeout(timeout, () => {
      req.destroy();
      resolve({
        url,
        status: 'TIMEOUT',
        ms: Date.now() - started,
        body: ''
      });
    });

    req.on('error', err => {
      resolve({
        url,
        status: 'ERROR',
        ms: Date.now() - started,
        body: err.message
      });
    });
  });
}

function parse(body) {
  try { return JSON.parse(body); }
  catch { return null; }
}

function findServices(value, found = []) {
  if (!value || typeof value !== 'object') return found;

  if (Array.isArray(value)) {
    for (const item of value) findServices(item, found);
    return found;
  }

  for (const [key, val] of Object.entries(value)) {
    if (
      Array.isArray(val) &&
      val.length &&
      typeof val[0] === 'object' &&
      (
        key.toLowerCase().includes('service') ||
        key.toLowerCase().includes('catalog')
      )
    ) {
      for (const item of val) found.push(item);
    }

    findServices(val, found);
  }

  return found;
}

async function main() {
  const files = [
    'backend/server.js',
    'package.json'
  ];

  const report = {
    phase: 'L5-M.16',
    name: 'Full Runtime Truth Audit',
    timestamp: new Date().toISOString(),
    project: 'One World Matrix',
    baseline: 'V11 + 285',
    checks: {},
    serviceClassification: {},
    blockers: [],
    verdict: 'UNKNOWN'
  };

  // Static checks
  report.checks.static = {};

  for (const file of files) {
    const full = path.join(ROOT, file);
    report.checks.static[file] = fs.existsSync(full);
  }

  if (fs.existsSync(path.join(ROOT, 'backend/server.js'))) {
    const server = fs.readFileSync(
      path.join(ROOT, 'backend/server.js'),
      'utf8'
    );

    report.checks.static.serverSyntaxIndicators = {
      hasExpressOrHttp: /express|http\.createServer|http\.Server/i.test(server),
      hasOneWorld: /One World Matrix/i.test(server),
      hasHealth: /\/api\/health/.test(server),
      hasServices: /\/api\/services/.test(server),
      hasV11: /V11/i.test(server)
    };
  }

  // Runtime endpoints
  const endpoints = [
    '/api/health',
    '/api/v1/health',
    '/api/services',
    '/api/providers/dashboard',
    '/api/providers/connectivity',
    '/api/providers/activation/wave1/blockers',
    '/api/providers/activation/wave2/blockers',
    '/api/providers/credentials',
    '/api/providers/activation/impact'
  ];

  report.checks.runtime = {};

  for (const endpoint of endpoints) {
    const result = await request(BASE + endpoint);

    report.checks.runtime[endpoint] = {
      status: result.status,
      ms: result.ms
    };

    if (result.status !== 200) {
      report.blockers.push({
        type: 'RUNTIME_ENDPOINT',
        endpoint,
        status: result.status
      });
    }
  }

  // Catalog
  const servicesResult = await request(BASE + '/api/services', 10000);
  const servicesJson = parse(servicesResult.body);

  let services = findServices(servicesJson);

  // Deduplicate by id/name
  const unique = new Map();

  for (const service of services) {
    const id =
      service.id ||
      service.serviceId ||
      service.slug ||
      service.name;

    if (id) unique.set(String(id), service);
  }

  services = [...unique.values()];

  report.checks.catalog = {
    endpointStatus: servicesResult.status,
    detectedServices: services.length,
    expectedBaseline: 285,
    baselinePreserved: services.length >= 285
  };

  if (services.length < 285) {
    report.blockers.push({
      type: 'SERVICE_COUNT',
      detected: services.length,
      expected: 285
    });
  }

  // Classification
  const classification = {
    VERIFIED_LIVE: 0,
    LIVE_LIMITED: 0,
    PLATFORM: 0,
    OFFICIAL: 0,
    DATA: 0,
    CONTENT: 0,
    UNCONFIGURED: 0,
    TIMEOUT: 0,
    PROVIDER_ERROR: 0,
    UNWIRED: 0,
    UNKNOWN: 0
  };

  for (const service of services) {
    const raw = JSON.stringify(service).toLowerCase();

    let state = 'UNKNOWN';

    if (/verified_live|verified-live/.test(raw)) state = 'VERIFIED_LIVE';
    else if (/live_limited|live-limited/.test(raw)) state = 'LIVE_LIMITED';
    else if (/unconfigured|missing_credential/.test(raw)) state = 'UNCONFIGURED';
    else if (/timeout|timed_out/.test(raw)) state = 'TIMEOUT';
    else if (/provider_error|provider-unavailable|provider_unavailable/.test(raw)) state = 'PROVIDER_ERROR';
    else if (/unwired/.test(raw)) state = 'UNWIRED';
    else if (/platform/.test(raw)) state = 'PLATFORM';
    else if (/official/.test(raw)) state = 'OFFICIAL';
    else if (/data/.test(raw)) state = 'DATA';
    else if (/content/.test(raw)) state = 'CONTENT';

    classification[state]++;
  }

  report.serviceClassification = classification;

  const critical =
    classification.UNWIRED +
    classification.PROVIDER_ERROR +
    classification.TIMEOUT;

  report.checks.runtimeQuality = {
    verifiedLive: classification.VERIFIED_LIVE,
    liveLimited: classification.LIVE_LIMITED,
    criticalRuntimeBlockers: critical
  };

  report.verdict =
    report.blockers.length === 0
      ? 'PASS_WITH_RUNTIME_CLASSIFICATION'
      : 'BLOCKED';

  const out = path.join(
    ROOT,
    'reports',
    'l5m16-full-runtime-truth-audit.json'
  );

  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(report, null, 2));

  console.log(JSON.stringify(report, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
