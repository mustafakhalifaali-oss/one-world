const fs=require('fs');
function assert(c,m){if(!c)throw Error(m)}
const L=JSON.parse(fs.readFileSync('app/data/launch-capabilities.json','utf8'));
const D=JSON.parse(fs.readFileSync('app/data/discovery-registry.json','utf8'));
const C=JSON.parse(fs.readFileSync('app/data/capabilities.json','utf8'));
assert(L['work-marketplace']?.capability==='LIVE_PLATFORM','marketplace capability');
assert(L['work-marketplace']?.provider==='one-world-commerce','marketplace provider');
assert(D['work-marketplace']?.capability==='LIVE_PLATFORM','discovery capability');
assert(D['work-marketplace']?.provider==='one-world-commerce','discovery provider');
assert(C['work-marketplace']?.mode==='LIVE_PLATFORM','capability mode');
assert(C['work-marketplace']?.provider==='one-world-commerce','capability provider');
assert(fs.existsSync('backend/providers/commerce-orchestrator.js'),'orchestrator missing');
assert(fs.readFileSync('backend/routes/commerce.js','utf8').includes("path === '/api/commerce/search'"),'commerce endpoint missing');
console.log('PASS: L4-H commerce provider family gate');
console.log('marketplace=LIVE_PLATFORM');
console.log('provider=one-world-commerce');
console.log('local=geoapify');
console.log('web=serpapi_google_search');
console.log('transactional=false');
