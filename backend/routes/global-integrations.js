'use strict';
const crypto=require('crypto');
const registry=require('../platform/integrations/registry');
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
function safeEqual(a,b){const x=Buffer.from(String(a||''));const y=Buffer.from(String(b||''));return x.length===y.length&&crypto.timingSafeEqual(x,y);}
function authorized(req){const expected=process.env.OWM_INTEGRATIONS_ADMIN_TOKEN;if(!expected)return false;return safeEqual(req.headers['x-owm-admin-token'],expected);}
async function body(req){let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>65536)throw Object.assign(new Error('PAYLOAD_TOO_LARGE'),{status:413});}try{return raw?JSON.parse(raw):{};}catch{throw Object.assign(new Error('INVALID_JSON'),{status:400});}}
async function globalIntegrationsRoute(req,res){const url=new URL(req.url,'http://127.0.0.1');if(!url.pathname.startsWith('/api/global-integrations'))return false;if(!authorized(req))return send(res,401,{error:'ADMIN_AUTH_REQUIRED'});try{
 if(req.method==='GET'&&url.pathname==='/api/global-integrations')return send(res,200,{ok:true,connectors:registry.list(),policy:{secretsStoredInRegistry:false,httpsOnly:true,liveStatusRequiresOperationalActivation:true}});
 if(req.method==='POST'&&url.pathname==='/api/global-integrations')return send(res,201,{ok:true,connector:registry.create(await body(req))});
 const match=url.pathname.match(/^\/api\/global-integrations\/([a-zA-Z0-9_-]+)$/);if(match&&req.method==='PATCH')return send(res,200,{ok:true,connector:registry.update(match[1],await body(req))});
 if(match&&req.method==='DELETE'){registry.remove(match[1]);return send(res,200,{ok:true,deleted:true});}
 const sync=url.pathname.match(/^\/api\/global-integrations\/([a-zA-Z0-9_-]+)\/sync-record$/);if(sync&&req.method==='POST'){const input=await body(req);if(!['success','failed','skipped'].includes(input.status))return send(res,400,{error:'INVALID_SYNC_STATUS'});return send(res,200,{ok:true,connector:registry.recordSync(sync[1],input.status,input.errorCode)});}
 return send(res,405,{error:'METHOD_NOT_ALLOWED'});
 }catch(error){return send(res,error.status||500,{error:error.message||'INTEGRATION_REGISTRY_ERROR'});}}
module.exports={globalIntegrationsRoute};
