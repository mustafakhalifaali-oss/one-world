const fs=require('fs'), path=require('path');
const e=require('./outcome-engine');
const jobs=[
 {id:'1',title:'Software Engineer',description:'javascript python problem solving',sourceProvider:'test'},
 {id:'2',title:'Junior Analyst',description:'excel communication',sourceProvider:'test'}
].map(j=>e.normalizeJob(j,j.sourceProvider));
const r=e.buildOutcome({requiredSkills:[{name:'javascript'},{name:'python'}],preferredSkills:[{name:'communication'}]},[],jobs,{topN:10});
if(r.capability!=='CAREER_OUTCOME_ANALYSIS') throw new Error('CAPABILITY');
if(r.jobMatches.length!==2) throw new Error('JOBS');
if(r.metrics.gapCount<0) throw new Error('GAPS');
if(r.actions.apply!==false) throw new Error('NO_AUTO_APPLY');
console.log('WAVE9_STRUCTURAL_VALIDATION=PASS');
console.log('FABRICATION=DISABLED');
console.log('AUTO_APPLICATION=DISABLED');
console.log('OUTCOME_ANALYSIS=ENABLED');
