const fs = require('fs');
const path = require('path');

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), name), 'utf8'));
}

const servicesMod = require(path.join(__dirname, '..', 'app/data/services.js')); 
const services = servicesMod.services || servicesMod.ONE_WORLD_SERVICES || servicesMod.MASTER_MAP?.services || [];
const matrix = loadJson('app/data/provider-specialization-matrix.json');

if (services.length !== 110) throw new Error(`service catalog != 110 (${services.length})`);
if (Object.keys(matrix.services).length !== 110) throw new Error('specialization matrix != 110');

for (const s of services) {
  const row = matrix.services[s.id];
  if (!row) throw new Error(`missing matrix entry: ${s.id}`);
  if (!row.capability || !row.providerFamily) throw new Error(`incomplete matrix entry: ${s.id}`);
}

const activeProviderFiles = [
  'backend/providers/serpapi.js',
  'backend/providers/serpapi-jobs.js',
  'backend/providers/serpapi-hotels.js',
  'backend/providers/geoapify.js',
  'backend/providers/frankfurter.js',
  'backend/providers/crossref.js',
  'backend/providers/worldbank.js',
  'backend/providers/wikimedia.js'
];
for (const file of activeProviderFiles) {
  if (!fs.existsSync(file)) throw new Error(`missing provider: ${file}`);
}

const counts = {};
for (const row of Object.values(matrix.services)) counts[row.tier] = (counts[row.tier] || 0) + 1;
console.log('PASS: L4-E provider specialization matrix');
console.log(`services=${services.length}`);
console.log(`tierA=${counts.A || 0}`);
console.log(`tierB=${counts.B || 0}`);
console.log(`tierC=${counts.C || 0}`);
console.log(`providerFamilies=${Object.keys(matrix.providerFamilies).length}`);
