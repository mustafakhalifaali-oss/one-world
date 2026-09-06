const fs = require('fs');
const cp = require('child_process');

const files = [
  'app/js/language.js',
  'app/js/platform.js',
  'app/js/catalog-platform.js',
  'app/js/business.js',
  'app/js/travel.js'
];

for (const file of files) {
  try {
    cp.execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    console.log(`PASS: syntax ${file}`);
  } catch (error) {
    console.error(`FAIL: syntax ${file}`);
    process.exit(1);
  }
}

const index = fs.readFileSync('app/index.html', 'utf8');
const requiredMarkers = [
  'data-i18n="home"',
  'data-i18n="explore"',
  'data-i18n="categories"',
  'data-i18n="about"',
  'data-i18n="eyebrowGlobal"',
  'data-i18n="heroSubtitle"',
  'data-i18n="searchLiveFlights"',
  'data-i18n="search"',
  'data-i18n="support"',
  'data-i18n-placeholder="searchPlaceholder"'
];
for (const marker of requiredMarkers) {
  if (!index.includes(marker)) {
    console.error(`FAIL: missing ${marker}`);
    process.exit(1);
  }
}

const language = fs.readFileSync('app/js/language.js', 'utf8');
for (const token of [
  'translateDomain',
  "oneworld:language-changed",
  "ow:languagechange",
  'window.OneWorldI18n'
]) {
  if (!language.includes(token)) {
    console.error(`FAIL: language runtime token ${token}`);
    process.exit(1);
  }
}

const catalog = fs.readFileSync('app/js/catalog-platform.js', 'utf8');
for (const token of [
  'window.OneWorldI18n?.t?.',
  'oneworld:language-changed',
  'ow:languagechange'
]) {
  if (!catalog.includes(token)) {
    console.error(`FAIL: catalog token ${token}`);
    process.exit(1);
  }
}

const services = require('../app/data/services.js');
const list = Array.isArray(services)
  ? services
  : (services.ONE_WORLD_SERVICES || services.services || []);
if (list.length !== 110) {
  console.error(`FAIL: service catalog=${list.length}`);
  process.exit(1);
}

const platform = fs.readFileSync('app/js/platform.js', 'utf8');
if (!platform.includes('oneworld:language-changed') || !platform.includes('ow:languagechange')) {
  console.error('FAIL: platform language rerender wiring');
  process.exit(1);
}

console.log('PASS: current Phase 1.3 localization gate');
console.log('services=110');
console.log('ui markers=10+');
console.log('dual language events=2');
