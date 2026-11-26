'use strict';
const https = require('https');

function requestJson({hostname, path, method='GET', headers={}, body=null}) {
  return new Promise((resolve,reject)=>{
    const req=https.request({hostname,path,method,headers},res=>{
      let data=''; res.on('data',c=>data+=c); res.on('end',()=>{
        let parsed; try{parsed=JSON.parse(data)}catch(e){return reject(new Error(`INVALID_JSON:${res.statusCode}`))}
        if(res.statusCode<200||res.statusCode>=300) return reject(new Error(`HTTP_${res.statusCode}:${parsed.error||parsed.message||'provider_error'}`));
        resolve(parsed);
      });
    });
    req.on('error',reject); if(body) req.write(body); req.end();
  });
}

function normalize(item, provider) {
  return {
    id: item.id || item.jobkey || item.JobId || item.Id || null,
    title: item.title || item.jobTitle || item.PositionTitle || null,
    employer: item.company || item.companyName || item.OrganizationName || null,
    location: item.location || item.locationName || item.PositionLocationDisplay || null,
    description: item.description || item.snippet || item.QualificationSummary || null,
    url: item.url || item.redirect_url || item.applyUrl || item.PositionURI || null,
    datePosted: item.created || item.datePosted || item.PublicationStartDate || null,
    sourceProvider: provider,
    rawProviderId: item.id || item.jobkey || item.JobId || item.Id || null
  };
}

async function searchJooble({keywords, location, page=1, resultOnPage=20, radius, salary}) {
  const apiKey=process.env.JOOBLE_API_KEY;
  const country=String(process.env.JOOBLE_COUNTRY||'org').replace(/[^a-z.]/gi,'');
  if(!apiKey) return {state:'BLOCKED',provider:'jooble',reason:'MISSING_JOOBLE_API_KEY'};
  const payload={keywords:keywords||'',location:location||'',page,resultOnPage};
  if(radius!=null) payload.radius=String(radius);
  if(salary!=null) payload.salary=Number(salary);
  const body=JSON.stringify(payload);
  const data=await requestJson({hostname:`api.${country}.jooble.org`,path:`/${encodeURIComponent(apiKey)}`,method:'POST',headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)},body});
  return {state:'EXECUTED',provider:'jooble',items:(data.jobs||[]).map(x=>normalize(x,'jooble')),totalCount:data.totalCount??null,page:data.page??page,resultOnPage:data.resultonpage??resultOnPage,retrievedAt:new Date().toISOString()};
}

async function searchUsajobs({keyword, locationName, page=1, resultsPerPage=25}) {
  const key=process.env.USAJOBS_API_KEY;
  const email=process.env.USAJOBS_EMAIL;
  if(!key||!email) return {state:'BLOCKED',provider:'usajobs',reason:'MISSING_USAJOBS_API_KEY_OR_EMAIL'};
  const qs=new URLSearchParams(); if(keyword) qs.set('Keyword',keyword); if(locationName) qs.set('LocationName',locationName); qs.set('Page',String(page)); qs.set('ResultsPerPage',String(Math.min(resultsPerPage,500)));
  const data=await requestJson({hostname:'data.usajobs.gov',path:`/api/search?${qs}`,headers:{Host:'data.usajobs.gov','User-Agent':email,'Authorization-Key':key}});
  const results=data.SearchResult?.SearchResultItems||[];
  return {state:'EXECUTED',provider:'usajobs',items:results.map(x=>normalize(x.MatchedObjectDescriptor||{},'usajobs')),totalCount:data.SearchResult?.SearchResultCountAll??null,page,resultsPerPage,retrievedAt:new Date().toISOString()};
}

async function searchVacancies(input={}) {
  const out=[];
  const [jooble,usajobs]=await Promise.allSettled([
    searchJooble(input),
    searchUsajobs({keyword:input.keywords||input.keyword,locationName:input.location,page:input.page,resultsPerPage:input.resultsPerPage})
  ]);
  for(const r of [jooble,usajobs]) out.push(r.status==='fulfilled'?r.value:{state:'ERROR',error:r.reason?.message||String(r.reason)});
  const items=out.flatMap(x=>x.items||[]);
  return {state:items.length?'EXECUTED':'NO_RESULTS_OR_PROVIDER_BLOCKED',capability:'LIVE_JOB_VACANCY_SEARCH',items,providers:out.map(x=>({provider:x.provider,state:x.state,reason:x.reason||null})),retrievedAt:new Date().toISOString(),trust:{sourceRequired:true,freshnessRequired:true,transactionalApplication:false}};
}

module.exports={searchJooble,searchUsajobs,searchVacancies};
