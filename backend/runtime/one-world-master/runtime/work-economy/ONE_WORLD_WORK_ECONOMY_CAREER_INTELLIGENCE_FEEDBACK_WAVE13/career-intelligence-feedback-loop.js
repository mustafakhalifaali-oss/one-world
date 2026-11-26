'use strict';

const OUTCOME_STATES = new Set(['SCREENING','INTERVIEW','OFFER','REJECTED','WITHDRAWN','CLOSED','SUBMITTED_BY_USER']);

function norm(v){ return String(v||'').trim().toLowerCase(); }
function uniq(a){ return [...new Set((a||[]).map(x=>String(x).trim()).filter(Boolean))]; }
function skillSet(items){ return new Set((items||[]).map(x=>norm(typeof x==='string'?x:(x.name||x.id||''))).filter(Boolean)); }

function validateOutcome(o){
  if(!o || typeof o!=='object') return false;
  return Boolean(o.id || o.applicationId || o.jobId);
}

function classifyOutcome(status){
  const s=String(status||'').toUpperCase();
  if(s==='OFFER') return 'POSITIVE';
  if(s==='INTERVIEW'||s==='SCREENING') return 'PROGRESS';
  if(s==='REJECTED'||s==='WITHDRAWN') return 'NEGATIVE';
  return 'NEUTRAL';
}

function aggregateSkillSignals(applications){
  const map=new Map();
  for(const a of applications||[]){
    if(!validateOutcome(a)) continue;
    const cls=classifyOutcome(a.status||a.outcome);
    const skills=uniq([...(a.requiredSkills||[]),...(a.matchedSkills||[])]);
    for(const s of skills){
      const k=norm(s); if(!k) continue;
      if(!map.has(k)) map.set(k,{skill:s,applications:0,positive:0,progress:0,negative:0,observations:0});
      const x=map.get(k); x.applications++; x.observations++;
      if(cls==='POSITIVE') x.positive++; else if(cls==='PROGRESS') x.progress++; else if(cls==='NEGATIVE') x.negative++;
    }
  }
  return [...map.values()].map(x=>({...x,signalScore:x.observations?Number(((x.positive*1+x.progress*.35-x.negative*.15)/x.observations).toFixed(3)):0}));
}

function readinessDelta(previous,current){
  const p=Number(previous||0), c=Number(current||0);
  return Number((c-p).toFixed(3));
}

function buildFeedbackLoop(input={}){
  const applications=input.applications||[];
  const currentProfile=input.profile||{};
  const skillSignals=aggregateSkillSignals(applications);
  const positiveSkills=skillSignals.filter(x=>x.signalScore>0).sort((a,b)=>b.signalScore-a.signalScore);
  const weakSkills=skillSignals.filter(x=>x.signalScore<0).sort((a,b)=>a.signalScore-b.signalScore);
  const readinessHistory=(input.readinessHistory||[]).map(x=>({date:x.date||null,score:Number(x.score||0)}));
  const delta=readinessHistory.length>=2?readinessDelta(readinessHistory[readinessHistory.length-2].score,readinessHistory[readinessHistory.length-1].score):0;
  return {
    capability:'CAREER_INTELLIGENCE_FEEDBACK_LOOP',
    state:'ANALYSIS_ONLY',
    applicationCount:applications.filter(validateOutcome).length,
    skillSignals,
    insights:{
      strongestPositiveSignals:positiveSkills.slice(0,10),
      weakestSignals:weakSkills.slice(0,10),
      readinessDelta:delta,
      caution:'Observed associations are signals, not causal proof of hiring success.'
    },
    recommendations:buildRecommendations(currentProfile,positiveSkills,weakSkills,input),
    nextActions:['REVIEW_PROFILE','REVIEW_SKILL_GAPS','REVIEW_APPLICATION_VARIANTS','REASSESS_READINESS'],
    safety:{autoApply:false,autoReject:false,causalClaims:false,fabrication:false,userConfirmationRequired:true}
  };
}

function buildRecommendations(profile,positive,weak,input){
  const rec=[];
  const have=skillSet(profile.skills);
  for(const x of weak.slice(0,5)) if(!have.has(norm(x.skill))) rec.push({type:'SKILL_GAP_REVIEW',skill:x.skill,reason:'negative observed application signal; requires manual review'});
  for(const x of positive.slice(0,5)) if(!have.has(norm(x.skill))) rec.push({type:'PROFILE_EVIDENCE_REVIEW',skill:x.skill,reason:'positive observed signal; verify evidence before adding'});
  if((input.applications||[]).some(a=>String(a.status||'').toUpperCase()==='INTERVIEW')) rec.push({type:'INTERVIEW_REVIEW',reason:'review interview outcomes and update preparation plan'});
  return rec;
}

function comparePaths(paths=[]){
  return paths.map(p=>({
    id:p.id||null,title:p.title||null,matchScore:Number(p.matchScore||0),skillGapCount:(p.skillGaps||[]).length,
    readiness:Number(p.readiness||0),evidenceCount:(p.evidence||[]).length
  })).sort((a,b)=>b.matchScore-a.matchScore);
}

module.exports={aggregateSkillSignals,buildFeedbackLoop,comparePaths,readinessDelta,classifyOutcome};
