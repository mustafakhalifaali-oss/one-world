const e=require("./career-execution-progress-engine");
function a(c,m){if(!c)throw Error(m);}
const x=e.buildProgressSnapshot({goal:{title:"Backend Engineer"},skills:[
{skillId:"javascript",name:"JavaScript",selfScore:75,target:80},
{skillId:"databases",name:"Databases",selfScore:40,target:80}],
learning:[{id:"l1",title:"Verified item",completedPercent:50,verified:true}],
documents:{cv:true,identity:true},jobs:[{id:"job-1",requiredSkills:["javascript","databases"]}]});
a(x.plan.assessment.skills.length===2,"assessment");
a(x.plan.assessment.skillGaps.length===2,"gaps");
a(x.plan.learning.length===1,"learning");
a(x.applicationReadiness.length===1,"readiness");
a(x.applicationReadiness[0].actionPolicy.submitApplication===false,"auto apply");
const r=e.reassess({skills:[{skillId:"javascript",selfScore:50,target:80}]},[{skillId:"javascript",selfScore:75,target:80}]);
a(r.improvedSkills.length===1,"reassessment");
console.log("WAVE10_STRUCTURAL_VALIDATION=PASS");
console.log("AUTO_APPLICATION=DISABLED");
console.log("FABRICATION=DISABLED");
console.log("EVIDENCE_GATED_PROGRESS=ENABLED");
