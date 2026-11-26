'use strict';
const fs=require('fs');
const p=JSON.parse(fs.readFileSync(process.argv[2] || 'ONE_WORLD_WORK_ECONOMY_PROVIDER_CAPABILITY_MATRIX_WAVE2.json','utf8'));
const expected=44;
if(p.canonicalServices!==expected) throw new Error(`CANONICAL_SERVICES_EXPECTED_${expected}_GOT_${p.canonicalServices}`);
if(!p.services || p.services.length!==expected) throw new Error('SERVICE_MATRIX_COUNT_MISMATCH');
const ids=new Set(); for(const s of p.services){ if(!s.serviceId) throw new Error('MISSING_SERVICE_ID'); if(ids.has(s.serviceId)) throw new Error(`DUPLICATE_SERVICE:${s.serviceId}`); ids.add(s.serviceId); }
const runtime=require('./provider-runtime');
for(const name of ['escoSearch','onetSearch','onetOccupation','matchCareer']) if(typeof runtime[name]!=='function') throw new Error(`MISSING_RUNTIME_EXPORT:${name}`);
console.log(JSON.stringify({state:'VALIDATED',canonicalServices:p.services.length,providers:Object.keys(p.providers),runtime:'career-occupation-skill-matching',transactional:false,vacancySearch:false},null,2));
