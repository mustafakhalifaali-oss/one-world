#!/usr/bin/env node
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const root = path.resolve(__dirname, '..');
const servicesPath = path.join(root, 'app', 'data', 'services.js');
const v11Path = path.join(root, 'app', 'js', 'platform-v11.js');
const indexPath = path.join(root, 'app', 'index.html');

const source = fs.readFileSync(servicesPath, 'utf8');
const sandbox = { globalThis: {}, console };
vm.runInNewContext(source, sandbox, { filename: servicesPath });
const services = sandbox.globalThis.ONE_WORLD_SERVICES || [];
const expectedDomains = ['travel','living','work','education','health','safety','food','daily','technology','community','entertainment','environment','global'];
const counts = Object.fromEntries(expectedDomains.map(d => [d, 0]));
for (const s of services) if (counts[s.domain] !== undefined) counts[s.domain]++;

const v11 = fs.readFileSync(v11Path, 'utf8');
const index = fs.readFileSync(indexPath, 'utf8');
const assertions = {
  services_285: services.length === 285,
  domains_13: expectedDomains.every(d => counts[d] > 0),
  all_services_rendered: v11.includes('items.map(card).join(\'\')'),
  no_12_service_slice: !v11.includes('items.slice(0,12)'),
  v11_css_preserved: index.includes('/css/platform-v11.css?v=11'),
  v11_js_preserved: index.includes('js/platform-v11.js?v=11'),
  legacy_v6_not_loaded: !index.includes('platform-v6.js'),
  catalog_platform_not_loaded: !index.includes('catalog-platform.js')
};
const failed = Object.entries(assertions).filter(([,v]) => !v);
console.log(JSON.stringify({status: failed.length ? 'FAIL' : 'PASS', services: services.length, domainCounts: counts, assertions}, null, 2));
if (failed.length) process.exit(1);
