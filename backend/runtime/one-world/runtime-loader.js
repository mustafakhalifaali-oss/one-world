'use strict';
const fs=require('fs'),path=require('path');
const manifest=path.join(__dirname,'runtime-manifest.json');
function getRuntimeManifest(){try{return JSON.parse(fs.readFileSync(manifest,'utf8'));}catch{return {artifact:'ONE_WORLD_RUNTIME_UI_INTEGRATION_WAVE15',optionCeiling:null};}}
function getServiceRuntimeMeta(serviceId){return {serviceId:String(serviceId||'').trim(),optionCeiling:null,runtimePolicy:'DYNAMIC_SERVICE_SPECIFIC_OPTIONS'};}
module.exports={getRuntimeManifest,getServiceRuntimeMeta};
