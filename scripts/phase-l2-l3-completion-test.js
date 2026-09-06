const fs = require('fs');
const path = require('path');
const child = require('child_process');

const root = path.resolve(__dirname, '..');
const locales = ['ar','en','es','fr','pt','de','it','tr','zh','ja','ko','hi','ru'];

function syntax(file) {
  child.execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'ignore' });
}

for (const file of [
  'app/js/language.js',
  'app/js/locale-catalogs.js',
  'app/data/service-translations.js',
  'backend/routes/product.js'
]) {
  syntax(file);
  console.log(`PASS: syntax ${file}`);
}

const i18nRoot = path.join(root, 'app', 'data', 'i18n');
const en = JSON.parse(fs.readFileSync(path.join(i18nRoot, 'en.json'), 'utf8'));
const enKeys = Object.keys(en).filter(k => k !== '_meta');

if (locales.length !== 13) throw new Error('Expected 13 locales');

for (const code of locales) {
  const p = path.join(i18nRoot, `${code}.json`);
  if (!fs.existsSync(p)) throw new Error(`Missing locale ${code}`);
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  for (const k of enKeys) {
    if (!(k in d)) throw new Error(`Missing ${code}.${k}`);
  }
  if (code !== 'en' && d._meta?.untranslatedKeys?.length) {
    throw new Error(`${code} still has untranslated keys: ${d._meta.untranslatedKeys.join(',')}`);
  }
}
console.log('PASS: 13 locale catalogs complete');

const svcText = fs.readFileSync(path.join(root, 'app', 'data', 'service-translations.js'), 'utf8');
const svcJson = JSON.parse(svcText.replace(/^window\.OneWorldServiceTranslations\s*=\s*/, '').replace(/;\s*$/, ''));
const serviceMod = JSON.parse(child.execFileSync(process.execPath, ['-e', `
const m=require(${JSON.stringify(path.join(root,'app/data/services.js'))});
console.log(JSON.stringify(m.ONE_WORLD_SERVICES));
`], { encoding: 'utf8' }));
const serviceList = serviceMod;
if (Object.keys(svcJson).length !== serviceList.length || serviceList.length !== 110) {
  throw new Error(`Expected 110 service translations, got ${Object.keys(svcJson).length} / ${serviceList.length}`);
}
for (const s of serviceList) {
  const entry = svcJson[s.id];
  if (!entry) throw new Error(`Missing service translation: ${s.id}`);
  for (const code of locales) {
    if (!entry[code]?.name || !entry[code]?.description || !entry[code]?.category) {
      throw new Error(`Incomplete ${s.id}/${code}`);
    }
  }
}
console.log('PASS: 110-service translation registry');
const product = fs.readFileSync(path.join(root, 'backend/routes/product.js'), 'utf8');
if (product.includes("createHash('sha256')") && !product.includes('legacyHash')) throw new Error('Legacy password hash migration missing');
for (const token of ['scryptHash','SESSION_TTL_MS','LOGIN_MAX_FAILURES','validNewPassword']) {
  if (!product.includes(token)) throw new Error(`Missing auth hardening token: ${token}`);
}
console.log('PASS: auth hardening');

console.log('PASS: L2/L3 completion gate');
