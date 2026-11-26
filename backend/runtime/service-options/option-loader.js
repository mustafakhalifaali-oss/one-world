'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'../../..');
const DISCOVERED=path.join(__dirname,'discovered-assets.txt');

function lines(){try{return fs.readFileSync(DISCOVERED,'utf8').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)}catch{return[]}}
function resolveAsset(rel){
  if(!rel)return null;
  if(path.isAbsolute(rel) && fs.existsSync(rel))return rel;
  const raw=String(rel).replace(/\\/g,'/');
  const marker='/one-world/';
  const idx=raw.lastIndexOf(marker);
  if(idx>=0){const candidate=path.join(ROOT,raw.slice(idx+marker.length));if(fs.existsSync(candidate))return candidate}
  const candidate=path.resolve(ROOT,rel);
  return fs.existsSync(candidate)?candidate:null;
}
function loadJson(p){try{return JSON.parse(fs.readFileSync(p,'utf8'))}catch{return null}}
function loadJsData(p){
  try{delete require.cache[require.resolve(p)];return require(p)}catch{}
  try{
    const src=fs.readFileSync(p,'utf8');
    const sandbox={window:{},globalThis:{},console:{log(){},warn(){},error(){}},document:{},navigator:{}};
    sandbox.globalThis=sandbox;
    vm.runInNewContext(src,sandbox,{timeout:800});
    return sandbox.window.OneWorldServiceOptionCatalogV2||sandbox.OneWorldServiceOptionCatalogV2||null;
  }catch{return null}
}
function value(data,id){
  if(!data||typeof data!=='object')return null;
  if(data.profiles&&data.profiles[id])return data.profiles[id];
  if(data[id]!==undefined)return data[id];
  for(const k of ['services','options','universe','serviceOptions','serviceContracts']){
    const v=data[k]; if(!v)continue;
    if(!Array.isArray(v)&&v[id]!==undefined)return v[id];
    if(Array.isArray(v)){const hit=v.filter(x=>String(x?.serviceId||x?.service||x?.id||'')===id);if(hit.length)return hit}
  }
  return null;
}
function normalizeGroup(g,i){
  if(Array.isArray(g)){
    const key=String(g[0]||`group-${i+1}`);
    const choices=Array.isArray(g[3])?g[3].map(x=>typeof x==='string'?({value:x,en:x,ar:x}):x):[];
    return {key,label:{ar:String(g[1]||key),en:String(g[2]||g[1]||key)},multiple:Boolean(g[4]),choices};
  }
  if(g&&typeof g==='object'){
    const key=String(g.key||g.id||g.name||`group-${i+1}`);
    const choices=Array.isArray(g.choices)?g.choices:Array.isArray(g.values)?g.values:[];
    return {key,label:g.label||{ar:String(g.name||key),en:String(g.name||key)},multiple:Boolean(g.multiple),choices};
  }
  return null;
}
function loadForService(serviceId){
  const id=String(serviceId||'').trim();
  const result={serviceId:id,optionGroups:[],contracts:[],sources:[]};
  for(const rel of lines()){
    const p=resolveAsset(rel); if(!p)continue;
    const data=path.extname(p).toLowerCase()==='.json'?loadJson(p):loadJsData(p);
    const hit=value(data,id); if(hit==null)continue;
    const base=path.basename(p).toLowerCase();
    if(base.includes('contract')){result.contracts.push({source:rel,data:hit});result.sources.push(rel);continue}
    const arr=Array.isArray(hit)?hit:(Array.isArray(hit.groups)?hit.groups:(Array.isArray(hit.optionGroups)?hit.optionGroups:[]));
    const groups=arr.map(normalizeGroup).filter(g=>g&&g.choices.length);
    if(groups.length){result.optionGroups.push(...groups);result.sources.push(rel)}
  }
  const seen=new Set();
  result.optionGroups=result.optionGroups.filter(g=>{if(seen.has(g.key))return false;seen.add(g.key);return true});
  return result;
}
module.exports={loadForService};
