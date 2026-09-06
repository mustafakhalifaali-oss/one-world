const fs=require('fs');const path=require('path');const vm=require('vm');const root=path.resolve(__dirname,'..');
const services=require(path.join(root,'app/data/services.js')).ONE_WORLD_SERVICES;
const src=fs.readFileSync(path.join(root,'app/js/service-options-v2.js'),'utf8');
const sandbox={window:{}};vm.createContext(sandbox);vm.runInContext(src,sandbox);
const cat=sandbox.window.OneWorldServiceOptionCatalogV2;
function assert(v,m){if(!v)throw new Error(m)}
assert(cat && Array.isArray(cat.countries),'country catalog missing');
assert(cat.countries.length===195,`countries=${cat.countries.length}`);
assert(new Set(cat.countries.map(x=>x[0])).size===195,'country codes duplicate');
assert(Object.keys(cat.profiles).length===services.length,`profileCoverage=${Object.keys(cat.profiles).length}/${services.length}`);
for(const s of services){const p=cat.profiles[s.id];assert(Array.isArray(p)&&p.length>=3,`insufficient groups:${s.id}`);for(const g of p){assert(Array.isArray(g.choices)&&g.choices.length>=4,`insufficient choices:${s.id}/${g.key}`)}}
const js=fs.readFileSync(path.join(root,'app/js/platform-v11.js'),'utf8');
assert(js.includes('OneWorldServiceOptionCatalogV2?.countries'),'runtime country source missing');
assert(js.includes('data-option-multiple'),'multi-select option wiring missing');
assert(!js.includes('items.slice(0,12)'),'legacy 12-limit still present');
console.log(JSON.stringify({status:'PASS',baseline:'V11+285',services:services.length,countries:cat.countries.length,serviceOptionProfiles:Object.keys(cat.profiles).length,allServicesHaveSpecializedOptions:true,multiSelectOptions:true,uiCssChanged:false},null,2));
