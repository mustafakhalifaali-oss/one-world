'use strict';
const {getRuntimeManifest,getServiceRuntimeMeta}=require('./runtime-loader');
async function oneWorldRuntimeRoute(req,res){
 const u=new URL(req.url,`http://${req.headers.host||'127.0.0.1'}`);
 if(req.method!=='GET'||!u.pathname.startsWith('/api/one-world/runtime')) return false;
 const tail=decodeURIComponent(u.pathname.slice('/api/one-world/runtime'.length)).replace(/^\/+/, '');
 res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
 res.end(JSON.stringify(tail?getServiceRuntimeMeta(tail):getRuntimeManifest()));
 return true;
}
module.exports={oneWorldRuntimeRoute};
