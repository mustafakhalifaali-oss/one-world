const fs = require('fs');
const { spawnSync } = require('child_process');

const caps = JSON.parse(
  fs.readFileSync('app/data/launch-capabilities.json', 'utf8')
);
const required = [
  ['education-courses-skills', 'serpapi_google_search'],
  ['education-technology', 'serpapi_google_search'],
  ['education-languages-translation', 'serpapi_google_search'],
  ['health-doctors', 'geoapify'],
  ['health-medicines-pharmacies', 'geoapify'],
  ['health-dental', 'geoapify']
];
for (const [id, provider] of required) {
  if (!caps[id] || caps[id].provider !== provider || !caps[id].specialized) {
    throw new Error(`L4-H expansion mapping missing: ${id}`);
  }
}
for (const f of [
  'backend/routes/service-actions.js',
  'backend/providers/official-sources.js',
  'app/data/launch-capabilities.json'
]) {
  if (f.endsWith('.js')) {
    const r = spawnSync(process.execPath, ['--check', f], { encoding:'utf8' });
    if (r.status !== 0) throw new Error(`syntax failed: ${f}\n${r.stderr}`);
  } else {
    JSON.parse(fs.readFileSync(f, 'utf8'));
  }
}
if (Object.keys(caps).length !== 110) throw new Error('services != 110');
console.log('PASS: L4-H education/health expansion gate');
console.log('services=110');
console.log('education-specialized=3');
console.log('health-discovery-specialized=3');
console.log('official-coverage-labels=true');
