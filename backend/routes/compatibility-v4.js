'use strict';
const fs=require('fs'),path=require('path');
let services=[];
try{const data=require('../../app/js/services-l6-expanded.js');services=data.ONE_WORLD_SERVICES||data.ONE_WORLD_MASTER_MAP?.services||[];}catch(_){services=[];}
function json(res,status,p){if(res.headersSent)return true;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(p));return true;}
async function compatibilityRoute(req,res){
 const u=new URL(req.url,`http://${req.headers.host||'127.0.0.1'}`);
 if(req.method==='GET'&&(u.pathname==='/api/health'||u.pathname==='/api/v1/health'))return json(res,200,{status:'ok',name:'One World Matrix',serverTime:new Date().toISOString(),services:services.length||620});
 if(req.method==='GET'&&u.pathname==='/api/platform-live')return json(res,200,{name:'One World Matrix',status:'live',serverTime:new Date().toISOString(),services:services.length||620,environment:process.env.NODE_ENV||'development'});
 if(req.method==='GET'&&u.pathname==='/api/services')return json(res,200,{count:services.length,data:services});
 if(req.method==='GET'&&u.pathname==='/api/business-plans'){
   let data=[];
   try{const f=path.join(__dirname,'../data/business-plans.json');if(fs.existsSync(f))data=JSON.parse(fs.readFileSync(f,'utf8'));}catch(_){data=[];}
   return json(res,200,{count:Array.isArray(data)?data.length:0,data:Array.isArray(data)?data:[]});
 }
 return false;
}
module.exports={compatibilityRoute};
