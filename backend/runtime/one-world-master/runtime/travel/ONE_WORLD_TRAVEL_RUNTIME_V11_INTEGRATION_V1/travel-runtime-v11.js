/* ONE WORLD MATRIX — Travel Runtime V11 Integration Engine V1 */
'use strict';
const registry = require('./ONE_WORLD_TRAVEL_RUNTIME_V11_REGISTRY_V1.json');
const IDS = Object.keys(registry.contracts);
function get(serviceId){ return registry.contracts[serviceId] || null; }
function list(){ return IDS.map(id=>registry.contracts[id]); }
function isTravel(serviceId){ return IDS.includes(serviceId); }
function normalize(v){ if(v===undefined||v===null)return null; return typeof v==='string'?v.trim():v; }
function validate(serviceId,input={}){
  const c=get(serviceId); if(!c)return {ok:false,error:'UNKNOWN_TRAVEL_SERVICE'};
  const values={}; const missing=[];
  for(const f of c.structuredInputs||[]){ const name=typeof f==='string'?f:f.name; const required=typeof f==='string'?false:!!f.required; values[name]=normalize(input[name]); if(required&&(values[name]===null||values[name]===''))missing.push(name); }
  const conditional={}; for(const name of c.conditionalInputs||[]) if(input[name]!==undefined) conditional[name]=normalize(input[name]);
  return {ok:missing.length===0,serviceId,capability:c.capability,executionMode:c.executionMode,route:c.route||null,values,conditional,missing,actions:c.actions||[],transactionPolicy:c.transactionPolicy||null};
}
function actions(serviceId,state={}){ const c=get(serviceId); if(!c)return []; const tx=state.providerReady===true&&state.transactionReady===true&&state.paymentReady===true; return (c.actions||[]).filter(a=>a!=='book'||tx); }
function assert(){ if(IDS.length!==13)throw new Error('TRAVEL_RUNTIME_SERVICE_COUNT'); let atoms=0; for(const id of IDS){const c=get(id); if(!Array.isArray(c.optionUniverse)||!c.optionUniverse.length)throw new Error('EMPTY_OPTION_UNIVERSE:'+id); atoms+=c.optionUniverse.length; if((c.relationshipPolicy||'').includes('option chips')===false)throw new Error('RELATIONSHIP_POLICY:'+id);} if(atoms!==545)throw new Error('TRAVEL_RUNTIME_OPTION_ATOMS:'+atoms); return {ok:true,canonicalServices:13,optionAtoms:545}; }
module.exports={registry,get,list,isTravel,validate,actions,assert};
