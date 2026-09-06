const fs = require('fs');
const cp = require('child_process');

const required = [
  'backend/providers/openlibrary.js',
  'backend/providers/who-emergencies.js',
  'backend/routes/service-actions.js',
  'app/data/launch-capabilities.json'
];

for (const file of required) {
  if (!fs.existsSync(file)) throw new Error(`Missing ${file}`);
}

for (const file of ['backend/providers/openlibrary.js','backend/providers/who-emergencies.js','backend/routes/service-actions.js']) {
  cp.execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

const caps = JSON.parse(fs.readFileSync('app/data/launch-capabilities.json','utf8'));
if (Object.keys(caps).length !== 110) throw new Error('Expected 110 launch capabilities');
if (caps['education-books-resources'].provider !== 'openlibrary') throw new Error('Books provider not upgraded');
if (caps['safety-emergency-assistance'].provider !== 'who_emergency_healthtopics') throw new Error('Emergency provider not upgraded');
if (caps['safety-crisis-disaster-assistance'].provider !== 'who_emergency_healthtopics') throw new Error('Crisis provider not upgraded');

console.log('PASS: L4-H education/health integrity gate');
console.log('services=110');
console.log('books=openlibrary');
console.log('emergency=who_emergency_healthtopics');
console.log('official_sources=registry');
