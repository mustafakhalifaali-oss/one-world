const crypto = require('crypto');

function norm(v){ return String(v ?? '').trim().toLowerCase(); }

function skillKey(s){
  return norm(s.id || s.escoId || s.onetId || s.name || s.label);
}

function normalizeJob(raw, provider){
  const r=raw || {};
  return {
    id: String(r.id || r.jobId || r.matchedObjectId || r.MatchedObjectId || r.reference || ''),
    title: String(r.title || r.positionTitle || r.PositionTitle || ''),
    employer: String(r.employer || r.organization || r.OrganizationName || ''),
    location: r.location || r.PositionLocation || null,
    description: String(r.description || r.snippet || r.userArea || ''),
    url: String(r.url || r.positionUri || r.PositionURI || r.applyUri || r.ApplyURI || ''),
    applyUrl: String(r.applyUrl || r.ApplyURI || ''),
    datePosted: r.datePosted || r.DatePosted || null,
    sourceProvider: provider,
    rawProviderId: r.id || r.matchedObjectId || r.MatchedObjectId || null,
    raw: r
  };
}

function scoreJob(job, profile={}){
  const required=(profile.requiredSkills||[]).map(skillKey).filter(Boolean);
  const preferred=(profile.preferredSkills||[]).map(skillKey).filter(Boolean);
  const text=norm([job.title,job.description,job.employer,JSON.stringify(job.location)].join(' '));
  let reqHit=0,prefHit=0;
  for(const k of required) if(text.includes(k)) reqHit++;
  for(const k of preferred) if(text.includes(k)) prefHit++;
  const reqScore=required.length?reqHit/required.length:1;
  const prefScore=preferred.length?prefHit/preferred.length:0;
  const score=Math.round((reqScore*75+prefScore*25)*100)/100;
  const band=score>=80?'strong':score>=60?'good':score>=40?'partial':'weak';
  return {score,band,requiredMatched:reqHit,requiredTotal:required.length,preferredMatched:prefHit,preferredTotal:preferred.length};
}

function inferGaps(profile={}, jobs=[]){
  const required=(profile.requiredSkills||[]).map(skillKey).filter(Boolean);
  const covered=new Set();
  for(const j of jobs){
    const t=norm([j.title,j.description].join(' '));
    for(const s of required) if(t.includes(s)) covered.add(s);
  }
  return required.filter(s=>!covered.has(s));
}

function rankJobs(jobs, profile={}, options={}){
  const scored=jobs.map(j=>({...j, match:scoreJob(j,profile)}));
  scored.sort((a,b)=>b.match.score-a.match.score);
  const limit=options.topN==null?scored.length:Number(options.topN);
  return {jobs:scored.slice(0,Math.max(0,limit)), total:scored.length, capped:limit<scored.length};
}

function buildOutcome(profile={}, learningOpportunities=[], jobs=[], options={}){
  const ranked=rankJobs(jobs,profile,options);
  const gaps=inferGaps(profile,jobs);
  const learning=learningOpportunities.filter(Boolean).map(x=>({...x, relevance:x.relevance ?? null}));
  const strong=ranked.jobs.filter(j=>j.match.score>=80).length;
  const state=jobs.length?'OUTCOME_ANALYSIS_READY':'NEEDS_JOB_DATA';
  return {
    state, capability:'CAREER_OUTCOME_ANALYSIS',
    profile:{requiredSkills:profile.requiredSkills||[], preferredSkills:profile.preferredSkills||[]},
    skillGaps:gaps,
    learningRecommendations:learning,
    jobMatches:ranked.jobs,
    metrics:{jobCount:ranked.total,strongMatches:strong,gapCount:gaps.length},
    actions:{view:true,compare:true,learn:true,apply:false},
    transactionPolicy:'APPLICATION_REQUIRES_VERIFIED_PROVIDER_AND_USER_ACTION',
    trust:{sourceRequired:true,freshnessRequired:true,noFabrication:true},
    note:'Outcome analysis connects verified learning opportunities and verified job data. It does not claim employment, admission, hiring, or application submission.'
  };
}

module.exports={normalizeJob,scoreJob,rankJobs,buildOutcome};
