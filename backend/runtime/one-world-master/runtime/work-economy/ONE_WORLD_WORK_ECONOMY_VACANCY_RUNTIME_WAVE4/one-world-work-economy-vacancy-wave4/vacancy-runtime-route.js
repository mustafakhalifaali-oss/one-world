'use strict';
const {searchVacancies}=require('./vacancy-providers');
async function vacancyRuntimeRoute(req,res){
  const u=new URL(req.url,`http://${req.headers.host||'127.0.0.1'}`);
  if(req.method!=='GET'||u.pathname!=='/api/runtime/work-economy/vacancies') return false;
  const input={keywords:u.searchParams.get('keywords')||'',location:u.searchParams.get('location')||'',page:Number(u.searchParams.get('page')||1),resultsPerPage:Number(u.searchParams.get('resultsPerPage')||25),radius:u.searchParams.get('radius'),salary:u.searchParams.get('salary')};
  try{const result=await searchVacancies(input);res.writeHead(result.state==='EXECUTED'?200:503,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(result));}catch(e){res.writeHead(502,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify({state:'ERROR',capability:'LIVE_JOB_VACANCY_SEARCH',error:e.message}));}
  return true;
}
module.exports={vacancyRuntimeRoute};
