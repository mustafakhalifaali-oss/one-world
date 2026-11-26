'use strict';
const {buildIntelligence}=require('./intelligence-engine');
module.exports=function route(req,res){
 if(req.method!=='POST'||req.url!=='/api/runtime/work-economy/career/intelligence') return false;
 let body=''; req.on('data',c=>body+=c); req.on('end',()=>{try{const input=body?JSON.parse(body):{}; res.writeHead(200,{'content-type':'application/json; charset=utf-8'}); res.end(JSON.stringify(buildIntelligence(input)));}catch(e){res.writeHead(400,{'content-type':'application/json'});res.end(JSON.stringify({error:'INVALID_JSON'}));}}); return true;
};
