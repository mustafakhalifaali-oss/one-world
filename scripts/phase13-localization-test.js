const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

const jsFiles = [
  'app/js/language.js',
  'app/js/platform.js',
  'app/js/catalog-platform.js',
  'app/js/business.js',
  'app/js/travel.js'
];

for (const file of jsFiles) {
  execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'inherit' });
  console.log(`PASS: syntax ${file}`);
}

const language = read('app/js/language.js');
for (const token of [
  'window.OneWorldLanguage',
  'window.OneWorldI18n',
  'window.OneWorldUI',
  'ow:languagechange',
  'oneworld:language-changed',
  "SUPPORTED_FULL_UI = new Set(['ar', 'en'])"
]) {
  if (!language.includes(token)) {
    throw new Error(`Missing language capability: ${token}`);
  }
}
console.log('PASS: language runtime compatibility');

const index = read('app/index.html');
const requiredAttrs = [
  'data-i18n="home"',
  'data-i18n="explore"',
  'data-i18n="services"',
  'data-i18n-placeholder="searchPlaceholder"',
  'data-i18n="support"'
];

for (const token of requiredAttrs) {
  if (!index.includes(token)) {
    throw new Error(`Missing index localization marker: ${token}`);
  }
}
console.log('PASS: index localization markers');

const catalog = read('app/js/catalog-platform.js');
for (const token of [
  'translatedService',
  "ow:languagechange"
]) {
  if (!catalog.includes(token)) {
    throw new Error(`Missing catalog localization wiring: ${token}`);
  }
}
const platform = read('app/js/platform.js');
if (!platform.includes('oneworld:language-changed')) {
  throw new Error('Missing platform localization event wiring');
}
console.log('PASS: catalog/platform localization wiring');

const services = require(path.join(root, 'app/data/services.js'));
const list = Array.isArray(services)
  ? services
  : (services.ONE_WORLD_SERVICES || services.services || []);
if (list.length !== 110) throw new Error(`services=${list.length}`);
console.log('PASS: service catalog=110');

console.log('PASS: Phase 1.3 localization static gate');
