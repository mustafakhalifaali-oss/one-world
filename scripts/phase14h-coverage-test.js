const fs = require('fs');
const { spawnSync } = require('child_process');
const services = JSON.parse(fs.readFileSync('app/data/launch-capabilities.json','utf8'));
const required = [
  ['education-knowledge-learning','unesco_uis'],
  ['safety-government','official_source_registry'],
  ['safety-visas-documents','official_source_registry'],
  ['travel-visas-immigration','official_source_registry'],
  ['health-health','who_health_topics'],
  ['health-mental-wellbeing','who_health_topics']
];
for (const [id, provider] of required) {
  if (!services[id] || services[id].provider !== provider) throw new Error(`L4-H mapping missing: ${id}`);
}
for (const f of ['backend/providers/who-health-topics.js','backend/providers/unesco-uis.js','backend/providers/official-sources.js','backend/routes/service-actions.js']) {
  const r = spawnSync(process.execPath,['--check',f],{encoding:'utf8'});
  if (r.status!==0) throw new Error(`syntax failed: ${f}\n${r.stderr}`);
}
if (Object.keys(services).length !== 110) throw new Error('services != 110');
console.log('PASS: L4-H education/government/health coverage gate');
console.log('services=110');
console.log('education=unesco_uis');
console.log('government=official_source_registry');
console.log('visa=official_source_registry');
console.log('health=who_health_topics');
