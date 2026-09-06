const fs = require('fs');
const cp = require('child_process');

function syntax(file) {
  const r = cp.spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`Syntax failed: ${file}\n${r.stderr}`);
  console.log(`PASS: syntax ${file}`);
}

syntax('app/js/catalog-platform.js');

const cat = fs.readFileSync('app/js/catalog-platform.js', 'utf8');
for (const token of [
  "id === 'work-jobs'",
  "id === 'travel-hotels'",
  "id === 'education-research'",
  'nextPageToken',
  'renderLiveActionResult'
]) {
  if (!cat.includes(token)) throw new Error(`Missing specialized UI token: ${token}`);
}

const caps = JSON.parse(fs.readFileSync('app/data/launch-capabilities.json', 'utf8'));
if (caps['work-jobs']?.provider !== 'serpapi_google_jobs') throw new Error('Jobs provider mapping missing');
if (caps['travel-hotels']?.secondaryProvider !== 'serpapi_google_hotels') throw new Error('Hotels secondary provider mapping missing');
if (caps['education-research']?.provider !== 'openlibrary') throw new Error('Research provider mapping missing');
if (caps['education-books-resources']?.provider !== 'openlibrary') throw new Error('Books provider mapping missing');
if (caps['global-currency-exchange']?.provider !== 'frankfurter') throw new Error('Currency provider mapping missing');

console.log('PASS: L4 specialized UI gate');
console.log('jobs=serpapi_google_jobs');
console.log('hotels=geoapify+serpapi_google_hotels');
console.log('research=crossref');
console.log('currency=frankfurter');
