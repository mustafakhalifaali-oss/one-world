
function id(x){return String(x??"").trim();}
function clamp(x,min=0,max=100){x=Number(x);return Number.isFinite(x)?Math.max(min,Math.min(max,x)):min;}
function uniq(a){return [...new Set((a||[]).map(id).filter(Boolean))];}
function evidence(a){return (Array.isArray(a)?a:[]).map((e,i)=>({id:id(e.id)||`evidence-${i+1}`,type:id(e.type)||"user_declared",source:id(e.source)||"USER",title:id(e.title),url:id(e.url),verified:Boolean(e.verified),timestamp:e.timestamp||null}));}

function assessSkill(s){
 const ev=evidence(s.evidence), self=clamp(s.selfScore??0);
 const observed=Number.isFinite(Number(s.observedScore))?clamp(s.observedScore):null;
 return {skillId:id(s.skillId||s.id||s.name),name:id(s.name),score:observed??self,
 target:clamp(s.target??70),confidence:ev.some(e=>e.verified)?"EVIDENCE_SUPPORTED":"SELF_REPORTED_OR_UNVERIFIED",evidence:ev};
}
function buildSkillAssessment(skills=[]){
 const items=(Array.isArray(skills)?skills:[]).map(assessSkill);
 const gaps=items.filter(s=>s.score<s.target).map(s=>({skillId:s.skillId,name:s.name,currentScore:s.score,targetScore:s.target,
 gap:clamp(s.target-s.score),priority:s.target-s.score>=30?"HIGH":s.target-s.score>=15?"MEDIUM":"LOW"})).sort((a,b)=>b.gap-a.gap);
 return {assessedAt:new Date().toISOString(),skills:items,skillGaps:gaps,completion:items.length?Math.round(items.filter(s=>s.score>=s.target).length/items.length*100):0};
}
function updateLearningProgress(items=[]){
 return (Array.isArray(items)?items:[]).map((x,i)=>{const p=clamp(x.completedPercent??0);return {
 id:id(x.id)||`learning-${i+1}`,title:id(x.title),provider:id(x.provider),sourceUrl:id(x.sourceUrl||x.url),
 status:p>=100?"COMPLETED":p>0?"IN_PROGRESS":"NOT_STARTED",completedPercent:p,verified:Boolean(x.verified),evidence:evidence(x.evidence)};});
}
function applicationReadiness(profile={},job={}){
 const req=uniq(job.requiredSkills||[]), map=new Map((profile.skills||[]).map(s=>[id(s.skillId||s.id||s.name),clamp(s.score??s.selfScore??0)]));
 const matched=req.filter(k=>(map.get(k)??0)>=60), missing=req.filter(k=>!matched.includes(k));
 const docs=profile.documents||{}, docsReady=docs.cv===true&&docs.identity===true;
 const r=req.length?Math.round(matched.length/req.length*100):0;
 return {jobId:id(job.id||job.jobId),readiness:r,band:r>=80&&docsReady?"READY":r>=60?"NEEDS_REVIEW":"NOT_READY",
 matchedSkills:matched,missingSkills:missing,documentsReady:docsReady,
 blockers:[...missing.map(s=>`SKILL_GAP:${s}`),...(docsReady?[]:["DOCUMENTS_INCOMPLETE"])],
 actionPolicy:{submitApplication:false,userConfirmationRequired:true}};
}
function createCareerPlan(input={}){
 const assessment=buildSkillAssessment(input.skills||[]), learning=updateLearningProgress(input.learning||[]);
 const targets=uniq((input.learningTargets||[]).map(x=>x.skillId||x));
 const next=assessment.skillGaps.map(g=>({type:targets.includes(g.skillId)?"LEARNING_PROGRESS":"ADD_LEARNING_TARGET",skillId:g.skillId,priority:g.priority}));
 return {state:assessment.skillGaps.length?"PLAN_CREATED":"APPLICATION_READY",
 goal:{title:id(input.goal?.title),targetOccupation:id(input.goal?.targetOccupation),targetLocation:id(input.goal?.targetLocation),targetDate:input.goal?.targetDate||null},
 assessment,learning,learningTargets:targets,applicationReadiness:assessment.skillGaps.length?Math.round(assessment.skillGaps.filter(g=>g.gap<=10).length/assessment.skillGaps.length*100):100,nextActions:next,
 safety:{autoApply:false,employmentClaim:false,masteryClaim:false,missingEvidenceIsNotTreatedAsCompletion:true}};
}
function reassess(previous={},currentSkills=[]){
 const before=buildSkillAssessment(previous.skills||[]),after=buildSkillAssessment(currentSkills),m=new Map(before.skills.map(x=>[x.skillId,x]));
 const deltas=after.skills.map(x=>({skillId:x.skillId,name:x.name,previousScore:m.get(x.skillId)?.score??null,currentScore:x.score,delta:m.has(x.skillId)?x.score-m.get(x.skillId).score:null}));
 return {state:"REASSESSMENT_COMPLETE",before,after,deltas,improvedSkills:deltas.filter(x=>x.delta>0),regressedSkills:deltas.filter(x=>x.delta<0)};
}
function buildProgressSnapshot(input={}){
 const plan=createCareerPlan(input), reassessment=input.previousAssessment?reassess(input.previousAssessment,input.skills||[]):null;
 const readiness=(input.jobs||[]).map(j=>applicationReadiness({skills:plan.assessment.skills,documents:input.documents||{}},j));
 return {state:readiness.some(x=>x.band==="READY")?"APPLICATION_READY":plan.state,generatedAt:new Date().toISOString(),plan,reassessment,
 applicationReadiness:readiness,metrics:{assessedSkills:plan.assessment.skills.length,openSkillGaps:plan.assessment.skillGaps.length,learningItems:plan.learning.length,jobsEvaluated:readiness.length,readyApplications:readiness.filter(x=>x.band==="READY").length},
 actions:["REVIEW_PLAN","UPDATE_PROGRESS","REASSESS_SKILLS","REFRESH_JOB_MATCHES","REVIEW_APPLICATION_READINESS"]};
}
module.exports={assessSkill,buildSkillAssessment,updateLearningProgress,createCareerPlan,reassess,applicationReadiness,buildProgressSnapshot};
