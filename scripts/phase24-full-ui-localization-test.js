const fs = require('fs');
const vm = require('vm');
const cp = require('child_process');

cp.execFileSync(process.execPath, ['--check', 'app/js/language.js']);
cp.execFileSync(process.execPath, ['--check', 'scripts/launch-readiness-audit.js']);

const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('app/js/locale-catalogs.js', 'utf8'), sandbox);
const catalogs = sandbox.window.OneWorldLocaleCatalogs || {};
const expected = ['ar','en','es','fr','pt','de','it','tr','zh','ja','ko','hi','ru'];
const keys = new Set(Object.keys(catalogs.en || {}));
if (keys.size === 0) throw new Error('English locale catalog empty');
for (const code of expected) {
  const catalog = catalogs[code];
  if (!catalog) throw new Error(`missing locale=${code}`);
  const ownKeys = Object.keys(catalog);
  if (ownKeys.length !== keys.size) throw new Error(`locale ${code} key count ${ownKeys.length}/${keys.size}`);
  for (const key of keys) if (!Object.prototype.hasOwnProperty.call(catalog, key)) throw new Error(`locale ${code} missing key=${key}`);
}
const language = fs.readFileSync('app/js/language.js','utf8');
if (!language.includes('SUPPORTED_FULL_UI')) throw new Error('full UI runtime gate missing');
if (!language.includes('LOCALE_CATALOGS[lang]?.[key]')) throw new Error('catalog-first translation lookup missing');
console.log('PASS: L4-M full UI localization gate');
console.log(`fullUiLanguages=${expected.length}/${expected.length}`);
console.log(`catalogKeys=${keys.size}`);
