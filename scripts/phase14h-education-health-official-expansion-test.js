const fs = require('fs');
const { spawnSync } = require('child_process');

const caps = JSON.parse(fs.readFileSync('app/data/launch-capabilities.json', 'utf8'));
const required = [
  ['education-education-scholarships', 'scholarshipapi'],
  ['education-knowledge-learning', 'unesco_uis'],
  ['education-research', 'crossref'],
  ['education-books-resources', 'openlibrary'],
  ['health-health', 'who_health_topics'],
  ['health-mental-wellbeing', 'who_health_topics'],
  ['health-doctors', 'geoapify'],
  ['health-medicines-pharmacies', 'geoapify'],
  ['health-dental', 'geoapify'],
  ['safety-government', 'official_source_registry'],
  ['safety-visas-documents', 'official_source_registry'],
  ['travel-visas-immigration', 'official_source_registry']
];
for (const [id, provider] of required) {
  if (!caps[id] || caps[id].provider !== provider) {
    throw new Error(`Missing L4-H provider mapping: ${id} -> ${provider}`);
  }
}
for (const f of [
  'backend/providers/official-sources.js',
  'backend/routes/service-actions.js',
  'backend/providers/who-health-topics.js',
  'backend/providers/unesco-uis.js',
  'backend/providers/scholarshipapi.js',
  'backend/providers/openlibrary.js',
  'backend/providers/crossref.js'
]) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`syntax failed: ${f}\n${r.stderr}`);
}
const sources = require('../backend/providers/official-sources');
const covered = ['eg','in','br','jp','sa','tr','ae','za'];
for (const cc of covered) {
  if (!sources.SOURCES.countries[cc]) throw new Error(`official source coverage missing: ${cc}`);
}
if (Object.keys(caps).length !== 110) throw new Error('services != 110');

console.log('PASS: L4-H education/health/official expansion');
console.log('services=110');
console.log('education=scholarshipapi+unesco_uis+crossref+openlibrary');
console.log('health=who_health_topics+geoapify');
console.log('official-country-registry=8');
console.log('education-domain-scoping=3');
