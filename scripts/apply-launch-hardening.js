const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const app = path.join(root, 'app');
const backend = path.join(root, 'backend');
const bundleRoot = path.join(root, 'patch_files');
const serverFile = path.join(backend, 'server.js');
const indexFile = path.join(app, 'index.html');
const paymentRoute = path.join(backend, 'routes', 'payments.js');

function backup(file) {
  if (!fs.existsSync(file)) return null;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const target = `${file}.bak-launch-hardening-${stamp}`;
  fs.copyFileSync(file, target);
  return target;
}

function ensureFile(file, content) {
  if (fs.existsSync(file)) {
    const existing = fs.readFileSync(file, 'utf8');
    if (existing === content) return false;
    throw new Error(`Refusing to overwrite unexpected existing file: ${file}`);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
  return true;
}

let changes = [];

// Canonical V11 entry: preserve design; normalize only the cache-busting version.
if (fs.existsSync(indexFile)) {
  let html = fs.readFileSync(indexFile, 'utf8');
  const before = html;
  html = html.replace(/platform-v11\.js\?v=\d+/g, 'platform-v11.js?v=11');
  html = html.replace(/platform-v11\.css\?v=\d+/g, 'platform-v11.css?v=11');
  if (!html.includes('/css/platform-v11.css?v=11')) throw new Error('V11 CSS entry missing from canonical index.html');
  if (!html.includes('js/platform-v11.js?v=11')) throw new Error('V11 JS entry missing from canonical index.html');
  if (html !== before) { backup(indexFile); fs.writeFileSync(indexFile, html, 'utf8'); changes.push('normalized V11 asset entry versions'); }
}

// Repair only known async route dispatch hazards. Idempotent.
if (fs.existsSync(serverFile)) {
  let s = fs.readFileSync(serverFile, 'utf8');
  const replacements = [
    [
      'const handledProviderActivationImpact = providerActivationImpactRoute(req, res);',
      'const handledProviderActivationImpact = await providerActivationImpactRoute(req, res);'
    ],
    [
      'const handledProviderConnectivity = providerConnectivityRoute(req, res);',
      'const handledProviderConnectivity = await providerConnectivityRoute(req, res);'
    ]
  ];
  let patched = false;
  for (const [from, to] of replacements) {
    if (s.includes(from)) { s = s.replace(from, to); patched = true; changes.push(`added await: ${from.split('=')[1].trim()}`); }
  }
  if (patched) { backup(serverFile); fs.writeFileSync(serverFile, s, 'utf8'); }
}

// Ensure payments route is wired once.
if (fs.existsSync(serverFile)) {
  let s = fs.readFileSync(serverFile, 'utf8');
  const requireLine = "const { paymentsRoute } = require('./routes/payments');";
  if (!s.includes(requireLine)) {
    const anchor = "const { monetizationRoute } = require('./routes/monetization');";
    if (!s.includes(anchor)) throw new Error('Could not find monetization route import to anchor payment import');
    s = s.replace(anchor, `${anchor}\n${requireLine}`);
    changes.push('wired payments route import');
  }
  if (!s.includes('const handledPayments = await paymentsRoute(req, res);')) {
    const anchor = "  const handledMonetization =\n    await monetizationRoute(req, res);\n\n  if (handledMonetization !== false) {\n    return;\n  }";
    if (!s.includes(anchor)) throw new Error('Could not find monetization route dispatch anchor');
    const block = `${anchor}\n\n  const handledPayments = await paymentsRoute(req, res);\n\n  if (handledPayments !== false) {\n    return;\n  }`;
    s = s.replace(anchor, block);
    changes.push('wired payments route dispatch');
  }
  fs.writeFileSync(serverFile, s, 'utf8');
}

// Copy payment route only when missing; never overwrite an existing custom implementation.
const bundlePayment = path.join(bundleRoot, 'backend', 'routes', 'payments.js');
if (!fs.existsSync(paymentRoute)) {
  const source = fs.readFileSync(bundlePayment, 'utf8');
  fs.mkdirSync(path.dirname(paymentRoute), { recursive: true });
  fs.writeFileSync(paymentRoute, source, 'utf8');
  changes.push('installed Stripe payment route');
}

console.log(JSON.stringify({ok:true, root, changes}, null, 2));
