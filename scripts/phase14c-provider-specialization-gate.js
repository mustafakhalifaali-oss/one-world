const fs = require('fs');
const cp = require('child_process');
function syntax(file){ const r=cp.spawnSync(process.execPath,['--check',file],{encoding:'utf8'}); if(r.status!==0) throw new Error(`Syntax failed: ${file}\n${r.stderr}`); console.log(`PASS: syntax ${file}`); }
for (const f of ['backend/providers/serpapi-jobs.js','backend/providers/serpapi-hotels.js','backend/routes/service-actions.js','app/js/catalog-platform.js']) syntax(f);
const caps=JSON.parse(fs.readFileSync('app/data/launch-capabilities.json','utf8'));
if(caps['work-jobs']?.provider!=='serpapi_google_jobs') throw new Error('Jobs specialization missing');
if(caps['travel-hotels']?.secondaryProvider!=='serpapi_google_hotels') throw new Error('Hotels specialization missing');
const routes=fs.readFileSync('backend/routes/service-actions.js','utf8');
for(const s of ["service === 'work-jobs'",'searchJobs',"service === 'travel-hotels'",'searchHotels','cursor']) if(!routes.includes(s)) throw new Error(`Route missing ${s}`);
const cat=fs.readFileSync('app/js/catalog-platform.js','utf8');
for(const s of ['secondaryProvider','nextCursor',"service.id === 'travel-hotels'"]) if(!cat.includes(s)) throw new Error(`Catalog missing ${s}`);
console.log('PASS: L4 provider specialization gate');
console.log('jobs=serpapi_google_jobs');
console.log('hotels=serpapi_google_hotels+geoapify');
console.log('currency=frankfurter');
console.log('research=crossref');
