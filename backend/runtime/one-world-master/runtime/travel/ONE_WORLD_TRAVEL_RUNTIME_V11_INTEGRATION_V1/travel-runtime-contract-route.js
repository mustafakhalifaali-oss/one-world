/* ONE WORLD MATRIX — Travel Runtime Contract API V1 */
'use strict';
const engine=require('../runtime/travel-contract-engine/travel-runtime-v11');
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
async function travelRuntimeContractRoute(req,res){
  if(req.method!=='GET' && req.method!=='POST') return false;
  const url=new URL(req.url,`http://${req.headers.host||'127.0.0.1'}`);
  if(!url.pathname.startsWith('/api/runtime/travel-contract')) return false;
  const tail=decodeURIComponent(url.pathname.slice('/api/runtime/travel-contract'.length)).replace(/^\/+|\/+$/g,'');
  if(!tail){ return send(res,200,{artifact:engine.registry.artifact,version:engine.registry.version,canonicalServices:13,optionAtoms:545,services:engine.list().map(c=>({serviceId:c.serviceId,name:c.name,capability:c.capability,executionMode:c.executionMode,route:c.route||null,actions:c.actions,transactionPolicy:c.transactionPolicy}))}); }
  const c=engine.get(tail); if(!c)return send(res,404,{error:'UNKNOWN_TRAVEL_SERVICE',service:tail});
  if(req.method==='GET')return send(res,200,c);
  let body=''; for await(const chunk of req)body+=chunk; let input={}; try{input=body?JSON.parse(body):{}}catch{return send(res,400,{error:'INVALID_JSON'});}
  return send(res,200,engine.validate(tail,input));
}
module.exports={travelRuntimeContractRoute};
