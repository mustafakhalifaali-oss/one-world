const fs = require('fs');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const caps = JSON.parse(
  fs.readFileSync('app/data/launch-capabilities.json', 'utf8')
);

assert(
  caps['travel-visas-immigration']?.capability === 'OFFICIAL_SOURCE',
  'visa capability not official-source'
);
assert(
  caps['safety-government']?.capability === 'OFFICIAL_SOURCE',
  'government capability not official-source'
);
assert(
  caps['health-health']?.provider === 'who_health_topics',
  'health provider mismatch'
);
assert(
  caps['work-marketplace']?.capability === 'LIVE_PLATFORM',
  'marketplace capability mismatch'
);

const serviceActions = fs.readFileSync(
  'backend/routes/service-actions.js', 'utf8'
);
assert(serviceActions.includes("searchHealthTopics"), 'WHO health action missing');
assert(serviceActions.includes("getOfficialSources"), 'official source action missing');

for (const file of [
  'backend/providers/who.js',
  'backend/providers/official-sources.js',
  'backend/routes/service-actions.js',
  'backend/routes/search.js'
]) {
  // static syntax is run by the shell wrapper
  assert(fs.existsSync(file), `${file} missing`);
}

console.log('PASS: L4-G official/health/commerce gate');
console.log('visa=safe-official-source');
console.log('government=safe-official-source');
console.log('health=who-health-topics');
console.log('marketplace=one-world-commerce');
