const fs=require('fs');
function fail(m){throw new Error(m)}
const r=JSON.parse(fs.readFileSync('app/data/launch-capabilities.json','utf8'));
if(Object.keys(r).length!==110) fail('capability registry must contain 110 services');
for(const [id,v] of Object.entries(r)){
  if(!v.capability||!v.provider||!v.action) fail(`invalid capability ${id}`);
}
const counts={}; for(const v of Object.values(r)) counts[v.capability]=(counts[v.capability]||0)+1;
if((counts.LIVE_SEARCH||0)<80) fail('expected broad LIVE_SEARCH coverage');
if((counts.LIVE_DISCOVERY||0)!==10) fail('expected 10 LIVE_DISCOVERY services');
if((r['global-currency-exchange']?.provider)!=='frankfurter') fail('currency provider must be frankfurter');
if((r['education-research']?.provider)!=='crossref') fail('research provider must be crossref');
console.log('PASS: L1 launch capability coverage');
console.log(`services=${Object.keys(r).length}`);
console.log(`liveSearch=${counts.LIVE_SEARCH||0}`);
console.log(`liveDiscovery=${counts.LIVE_DISCOVERY||0}`);
console.log(`liveData=${counts.LIVE_DATA||0}`);
console.log(`liveContent=${counts.LIVE_CONTENT||0}`);
console.log(`livePlatform=${counts.LIVE_PLATFORM||0}`);
