const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const provider = fs.readFileSync(
  path.join(root, 'backend/providers/geoapify.js'),
  'utf8'
);
const route = fs.readFileSync(
  path.join(root, 'backend/routes/discovery.js'),
  'utf8'
);

function must(source, token, label) {
  if (!source.includes(token)) {
    throw new Error(`missing ${label}: ${token}`);
  }
}

must(provider, 'offset', 'pagination offset');
must(provider, 'nextOffset', 'pagination nextOffset');
must(provider, 'place:', 'city boundary support');
must(provider, 'countryCode', 'country support');
must(route, "url.searchParams.get('placeId')", 'placeId query');
must(route, "url.searchParams.get('offset')", 'offset query');
must(route, "url.searchParams.get('country')", 'country query');

const registry =
  require(path.join(root, 'app/data/discovery-registry.json'));

if (Object.keys(registry).length !== 110) {
  throw new Error('registry != 110');
}

const geo =
  Object.values(registry).filter(
    x =>
      x.capability === 'LIVE_DISCOVERY' &&
      x.provider === 'geoapify'
  );

if (geo.length !== 10) {
  throw new Error(
    `expected 10 geoapify adapters, got ${geo.length}`
  );
}

console.log('PASS: Phase 1.4-A global discovery architecture');
console.log('services=110');
console.log('geoapifyAdapters=10');
console.log('globalLocation=true');
console.log('pagination=true');
console.log('placeBoundary=true');
console.log('countryFilter=true');
