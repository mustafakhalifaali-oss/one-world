function s(x){return String(x??"").trim()}function n(x){x=Number(x);return Number.isFinite(x)?x:0}
function clamp(x){return Math.max(0,Math.min(100,n(x)))}
function uniq(a){return [...new Set((a||[]).map(s).filter(Boolean))]}
function profile(input={}){
 const skills=(input.skills||[]).map((x,i)=>({skillId:s(x.skillId||x.id||x.name)||`skill-${i}`,name:s(x.name),score:clamp(x.score??x.selfScore),target:clamp(x.target??70),evidenceCount:(x.evidence||[]).length}));
 const gaps=skills.filter(x=>x.score<x.target).map(x=>({skillId:x.skillId,name:x.name,gap:x.target-x.score})).sort((a,b)=>b.gap-a.gap);
 return {skills,gaps,goals:input.goals||[],signals:input.signals||[]}
}
function rankJob(job,p){
 const m=new Map(p.skills.map(x=>[x.skillId,x.score])); const req=uniq(job.requiredSkills), hit=req.filter(k=>(m.get(k)||0)>=60), miss=req.filter(k=>!hit.includes(k));
 const score=req.length?Math.round(hit.length/req.length*100):0;
 return {jobId:s(job.id||job.jobId),title:s(job.title),score,band:score>=80?"STRONG":score>=65?"GOOD":score>=45?"PARTIAL":"LOW",matchedSkills:hit,missingSkills:miss}
}
function rankLearning(x,p){
 const gaps=new Map(p.gaps.map(g=>[g.skillId,g.gap])); const ids=uniq(x.skillIds||x.skills), covered=ids.filter(k=>gaps.has(k));
 return {learningId:s(x.id||x.learningId),title:s(x.title),provider:s(x.provider),score:Math.round((ids.length?covered.length/ids.length:0)*100),coversSkillGaps:covered,sourceUrl:s(x.sourceUrl||x.url)}
}
function rankPath(x,p){const m=new Map(p.skills.map(z=>[z.skillId,z.score]));const req=uniq(x.requiredSkills),hit=req.filter(k=>(m.get(k)||0)>=60),miss=req.filter(k=>!hit.includes(k));return {pathId:s(x.id||x.pathId),title:s(x.title),readiness:req.length?Math.round(hit.length/req.length*100):0,matchedSkills:hit,missingSkills:miss}}
function build(input={}){
 const p=profile(input);
 return {capability:"CAREER_INTELLIGENCE_PERSONALIZATION",state:"PERSONALIZATION_READY",profile:p,
 recommendations:{jobs:(input.jobs||[]).map(x=>rankJob(x,p)).sort((a,b)=>b.score-a.score),learning:(input.learning||[]).map(x=>rankLearning(x,p)).sort((a,b)=>b.score-a.score),careerPaths:(input.careerPaths||[]).map(x=>rankPath(x,p)).sort((a,b)=>b.readiness-a.readiness)},
 safeguards:{causalClaims:false,fabricatedEvidence:false,automaticSubmission:false,userControlRequired:true}}
}
function ingestOutcome(p={},o={}){return profile({...p,signals:[...(p.signals||[]),{type:s(o.type),source:s(o.source)||"USER",verified:Boolean(o.verified),skillIds:uniq(o.skillIds),jobIds:uniq(o.jobIds)}]})}
module.exports={profile,rankJob,rankLearning,rankPath,build,ingestOutcome};
