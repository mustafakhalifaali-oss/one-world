'use strict';
const fs = require('fs');
const path = require('path');
const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { familyForService } = require('../providers/provider-family-router');

const policyPath = path.join(__dirname, '..', '..', 'app', 'data', 'provider-runtime-policy.json');
const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
const envMap = { geoapify:'GEOAPIFY_API_KEY', serpapi:'SERPAPI_KEY', scholarshipapi:'SCHOLARSHIP_API_KEY' };

function familyToProviders(family) {
  return ({
    places:['geoapify'], 'places-or-web':['geoapify','serpapi'], web:['serpapi'], official:['official_source_registry'], health:['geoapify','who_health_topics'], emergency:['who_health_topics'], books:['openlibrary'], research:['crossref'], 'education-data':['unesco_uis'], 'travel-search':['serpapi'], 'finance-data':['serpapi'], internal:[]
  }[family] || []);
}
function configured(provider) { const env=envMap[provider]; return env ? Boolean(process.env[env]) : true; }
function coverageRoute(req,res){
  if(req.method!=='GET') return false;
  const u=new URL(req.url,`http://${req.headers.host||'127.0.0.1'}`);
  if(u.pathname!=='/api/providers/coverage') return false;
  const services=ONE_WORLD_MASTER_MAP.services.map(s=>{const family=familyForService(s.id); const providers=familyToProviders(family); return {id:s.id,name:s.name,domain:s.domain,catalogTier:s.id.startsWith('exp-')?'EXPANSION_CATALOG':'OPERATIONAL_CORE',providerFamily:family,providers,providersConfigured:providers.map(p=>({provider:p,configured:configured(p)}))};});
  const familyCounts={}; for(const s of services) familyCounts[s.providerFamily||'unassigned']=(familyCounts[s.providerFamily||'unassigned']||0)+1;
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify({version:'L5-Provider-Coverage-1.0',services:services.length,familyCounts,services})); return true;
}
module.exports={coverageRoute};
