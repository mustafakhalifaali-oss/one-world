const fs = require('fs');
const { ADAPTERS } = require('../backend/routes/discovery');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const catalog = fs.readFileSync('app/js/catalog-platform.js', 'utf8');
const css = fs.readFileSync('app/css/catalog-platform.css', 'utf8');
const registry = JSON.parse(fs.readFileSync('app/data/discovery-registry.json', 'utf8'));
const discoveryServices = Object.values(registry).filter(x => x.capability === 'LIVE_DISCOVERY');

assert(Object.keys(registry).length === 110, 'registry must contain 110 services');
assert(Object.keys(ADAPTERS).length === 10, 'discovery route must contain 10 adapters');
assert(discoveryServices.length === 10, 'registry must contain 10 LIVE_DISCOVERY services');
for (const token of [
  'function discoveryPanel(service)',
  'function fetchDiscovery(service, panel',
  'data-discovery-form',
  'data-discovery-more',
  'navigator.geolocation',
  '/api/discovery?${params.toString()}'
]) {
  assert(catalog.includes(token), `missing UI token: ${token}`);
}
for (const token of [
  '.ow-discovery-panel',
  '.ow-discovery-result',
  '.ow-discovery-more'
]) {
  assert(css.includes(token), `missing CSS token: ${token}`);
}
console.log('PASS: Phase 1.4-B discovery UI static gate');
console.log(`services=${Object.keys(registry).length}`);
console.log(`adapters=${Object.keys(ADAPTERS).length}`);
console.log(`liveDiscovery=${discoveryServices.length}`);
console.log('globalLocation=city|gps');
console.log('pagination=offset|load-more');
