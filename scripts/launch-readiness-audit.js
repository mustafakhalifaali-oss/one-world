const fs = require('fs');
const path = require('path');

function loadServices() {
  const mod = require('../app/data/services.js');
  return Array.isArray(mod) ? mod : (mod.ONE_WORLD_SERVICES || mod.services || []);
}
function loadJson(rel) { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', rel), 'utf8')); }
const root = path.join(__dirname, '..');
const services = loadServices();
const L = loadJson('app/data/launch-capabilities.json');
const D = loadJson('app/data/discovery-registry.json');
const C = loadJson('app/data/capabilities.json');
const language = fs.readFileSync(path.join(root, 'app/js/language.js'), 'utf8');
const catalog = fs.readFileSync(path.join(root, 'app/js/catalog-platform.js'), 'utf8');
const productRoute = fs.readFileSync(path.join(root, 'backend/routes/product.js'), 'utf8');
const envExample = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
const errors = [];
const warnings = [];
const ids = new Set(services.map(s => s.id));
if (services.length !== 110) errors.push(`service count=${services.length}`);
if (ids.size !== services.length) errors.push('duplicate service ids');
for (const s of services) { if (!L[s.id]) errors.push(`launch missing:${s.id}`); if (!D[s.id]) errors.push(`discovery missing:${s.id}`); if (!C[s.id]) errors.push(`capabilities missing:${s.id}`); }
const registryCounts = { launch: Object.keys(L).length, discovery: Object.keys(D).length, capabilities: Object.keys(C).length };
if (!Object.values(registryCounts).every(n => n === 110)) errors.push(`registry counts=${JSON.stringify(registryCounts)}`);
const mpL=L['work-marketplace'], mpD=D['work-marketplace'], mpC=C['work-marketplace'];
if (mpL?.capability !== 'LIVE_PLATFORM' || mpL?.provider !== 'one-world-commerce') errors.push('launch marketplace mismatch');
if (mpD?.capability !== 'LIVE_PLATFORM' || mpD?.provider !== 'one-world-commerce') errors.push('discovery marketplace mismatch');
if (mpC?.mode !== 'LIVE_PLATFORM' || mpC?.provider !== 'one-world-commerce') errors.push('capabilities marketplace mismatch');
const languageCodes=[...language.matchAll(/\{ code: '([a-z]{2})'/g)].map(m=>m[1]);
let localeCatalogs={};
try {
  const vm=require('vm');
  const sandbox={window:{}};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root,'app/js/locale-catalogs.js'),'utf8'),sandbox);
  localeCatalogs=sandbox.window.OneWorldLocaleCatalogs || {};
} catch (error) {
  errors.push(`locale catalog load failed:${error.message}`);
}
const baseKeys=new Set(Object.keys(localeCatalogs.en || {}));
const fullUi=languageCodes.filter(code=>{
  const catalog=localeCatalogs[code];
  if (!catalog || baseKeys.size !== Object.keys(catalog).length) return false;
  for (const key of baseKeys) if (!Object.prototype.hasOwnProperty.call(catalog,key)) return false;
  return true;
});
if (fullUi.length < languageCodes.length) warnings.push(`full-ui authored=${fullUi.length}/${languageCodes.length}`);
if (/createHash\('sha256'\)/.test(productRoute) && !/needsUpgrade/.test(productRoute)) warnings.push('unexpected legacy SHA-256 reference remains without migration path');
if (/GOOGLE_PLACES_API_KEY|DUFFEL/.test(envExample)) warnings.push('stale provider references remain in .env.example');
if (/Coming Soon/.test(catalog)) warnings.push('catalog still contains Coming Soon UI fallback');
const capabilityCounts={};
for(const v of Object.values(L)) capabilityCounts[v.capability]=(capabilityCounts[v.capability]||0)+1;
const result={serviceCount:services.length,registryCounts,capabilityCounts,languageCodes,fullUiLanguages:fullUi,productionBlockers:['managed production deployment/HTTPS not yet verified','external monitoring/alerting not yet verified','off-host scheduled backups and restore drill not yet verified','production database migration from JSON-file persistence not yet completed'],warnings,errors};
console.log(JSON.stringify(result,null,2));
if(errors.length)process.exit(1);
console.log('PASS: launch readiness truthful audit');
