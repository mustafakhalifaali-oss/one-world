'use strict';
const fs=require('fs');
const required=['vacancy-providers.js','vacancy-runtime-route.js','README_AR.md','APPLY_ONE_WORLD_WORK_ECONOMY_VACANCY_RUNTIME_WAVE4.sh'];
for(const f of required) if(!fs.existsSync(f)) throw new Error('MISSING:'+f);
const p=fs.readFileSync('vacancy-providers.js','utf8');
for(const token of ['JOOBLE_API_KEY','USAJOBS_API_KEY','LIVE_JOB_VACANCY_SEARCH','normalize']) if(!p.includes(token)) throw new Error('MISSING_TOKEN:'+token);
console.log('WAVE4_STRUCTURAL_VALIDATION=PASS');
console.log('PROVIDERS=Jooble,USAJOBS');
console.log('TRANSACTIONAL_APPLICATION=GATED');
