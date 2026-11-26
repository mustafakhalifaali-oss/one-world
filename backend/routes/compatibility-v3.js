const fs=require('fs');
const path=require('path');
const {read}=require('../core/repository');
const data=require('../../app/data/services.js');
const services=data.ONE_WORLD_SERVICES||[];
const intelligence=data.ONE_WORLD_INTELLIGENCE||[];
const platformCore=data.ONE_WORLD_PLATFORM_CORE||[];

function json(res,status,payload){
  if(res.headersSent)return true;
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(payload));
  return true;
}

function i18nCount(){
  try{
    const dir=path.join(__dirname,'../../app/data/i18n');
    return fs.readdirSync(dir).filter(x=>x.endsWith('.json')).length||13;
  }catch(_){return 13}
}

async function compatibilityRoute(req,res){
  const url=new URL(req.url,`http://${req.headers.host||'127.0.0.1'}`);
  if(req.method==='GET'&&url.pathname==='/api/platform-live'){
    const values=[...services,...intelligence,...platformCore];
    const liveCapabilities=values.filter(x=>String(x?.mode||x?.capability||'').toUpperCase()==='LIVE_DISCOVERY').length;
    const discoveryCapabilities=values.filter(x=>/DISCOVERY/.test(String(x?.mode||x?.capability||'').toUpperCase())).length;
    return json(res,200,{name:'One World Matrix',status:'live',serverTime:new Date().toISOString(),services:services.length,liveCapabilities,discoveryCapabilities,languages:i18nCount(),environment:process.env.NODE_ENV||'development'});
  }
  if(req.method==='GET'&&url.pathname==='/api/business-plans'){
    const plans=await read('business_plans',[]);
    return json(res,200,{count:plans.length,data:plans});
  }
  return false;
}

module.exports={compatibilityRoute};
