'use strict';
function norm(v){return String(v||'').trim().toLowerCase();}
function setOf(xs){return new Set((xs||[]).map(norm).filter(Boolean));}
function scoreApplication(app, job){
 const req=setOf(job.requiredSkills), pref=setOf(job.preferredSkills), have=setOf(app.skills), matched=[...req].filter(x=>have.has(x)), missing=[...req].filter(x=>!have.has(x)), prefMatched=[...pref].filter(x=>have.has(x));
 const reqScore=req.size?matched.length/req.size:1, prefScore=pref.size?prefMatched.length/pref.size:1;
 const readiness=Math.round((reqScore*.75+prefScore*.25)*100);
 return {readiness,matchedRequiredSkills:matched,missingRequiredSkills:missing,matchedPreferredSkills:prefMatched};
}
function optimizeApplications(applications,jobs){
 const out=[];
 for(const a of applications||[]){ const job=jobs.find(j=>norm(j.id)===norm(a.jobId)); if(!job) continue; const s=scoreApplication(a,job); out.push({applicationId:a.id,jobId:job.id,title:job.title,sourceProvider:job.sourceProvider||null,...s}); }
 return out.sort((a,b)=>b.readiness-a.readiness);
}
function skillImpact(jobs, outcomes){
 const stats=new Map();
 for(const j of jobs||[]){for(const sk of (j.requiredSkills||[])){const k=norm(sk);if(!stats.has(k))stats.set(k,{skill:sk,seen:0,positive:0});stats.get(k).seen++;}}
 for(const o of outcomes||[]){for(const sk of (o.skills||[])){const k=norm(sk);if(!stats.has(k))stats.set(k,{skill:sk,seen:0,positive:0}); if(o.result==='offer'||o.result==='hired'||o.result==='interview')stats.get(k).positive++;}}
 return [...stats.values()].map(x=>({...x,observedPositiveRate:x.seen?x.positive/x.seen:null})).sort((a,b)=>(b.observedPositiveRate??-1)-(a.observedPositiveRate??-1));
}
function careerPath(current, alternatives, jobs){
 const currentSkills=setOf(current.skills); return (alternatives||[]).map(c=>{const req=setOf(c.requiredSkills), gap=[...req].filter(x=>!currentSkills.has(x)); return {...c,skillGap:gap,skillGapCount:gap.length,relatedJobs:(jobs||[]).filter(j=>norm(j.occupation)===norm(c.occupation)).slice(0,10).map(j=>j.id)} }).sort((a,b)=>a.skillGapCount-b.skillGapCount);
}
function buildIntelligence(input){
 const apps=optimizeApplications(input.applications,input.jobs||[]);
 const impacts=skillImpact(input.jobs||[],input.outcomes||[]);
 const paths=careerPath(input.profile||{},input.careerAlternatives||[],input.jobs||[]);
 return {state:'ANALYSIS_ONLY',generatedAt:new Date().toISOString(),applicationOptimization:apps,skillImpact:impacts,careerAlternatives:paths,actions:['REVIEW_RECOMMENDATIONS','UPDATE_PROFILE','REVISE_APPLICATION','SELECT_LEARNING_PATH'],safety:{autoApply:false,autoReject:false,hiringClaim:false,fabrication:false}};
}
module.exports={norm,scoreApplication,optimizeApplications,skillImpact,careerPath,buildIntelligence};
