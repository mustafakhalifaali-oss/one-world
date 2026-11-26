const { buildOutcome, normalizeJob } = require('./outcome-engine');

function json(res,status,data){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}

async function outcomeRoute(req,res){
  const url=new URL(req.url,`http://${req.headers.host||'127.0.0.1'}`);
  if(req.method!=='POST' || url.pathname!=='/api/runtime/work-economy/career/outcome') return false;
  let body='';
  req.on('data',c=>body+=c);
  req.on('end',()=>{
    try{
      const input=JSON.parse(body||'{}');
      const jobs=(input.jobs||[]).map(j=>normalizeJob(j,j.sourceProvider||'verified_provider'));
      const result=buildOutcome(input.profile||{},input.learningOpportunities||[],jobs,input.options||{});
      json(res,200,result);
    }catch(e){json(res,400,{state:'INVALID_INPUT',error:e.message});}
  });
  return true;
}
module.exports={outcomeRoute};
