/* ONE WORLD MATRIX — Travel Runtime Contract Engine V1 */
'use strict';
const registry = require('./ONE_WORLD_TRAVEL_RUNTIME_CONTRACT_REGISTRY_V1.json');

function getTravelContract(serviceId) {
  return registry.services[serviceId] || null;
}

function listTravelContracts() { return Object.values(registry.services); }

function optionUniverse(serviceId) {
  const c=getTravelContract(serviceId); return c ? c.optionUniverse : [];
}

function fieldSchema(serviceId) {
  const c=getTravelContract(serviceId); return c ? c.structuredInputs : [];
}

function normalizeInputValue(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === 'string') return v.trim();
  return v;
}

function buildRuntimeRequest(serviceId, input={}) {
  const c=getTravelContract(serviceId);
  if (!c) return {ok:false,error:'UNKNOWN_TRAVEL_SERVICE'};
  const values={};
  for (const f of c.structuredInputs) values[f.name]=normalizeInputValue(input[f.name]);
  const missing=c.structuredInputs.filter(f=>f.required && (values[f.name]===null || values[f.name]==='')).map(f=>f.name);
  const conditional={};
  for (const name of c.conditionalInputs) if (input[name]!==undefined) conditional[name]=normalizeInputValue(input[name]);
  return {ok:missing.length===0,serviceId,capability:c.capability,route:c.route,values,conditional,missing,transactionPolicy:c.transactionPolicy};
}

function executableActions(serviceId, capabilityState={}) {
  const c=getTravelContract(serviceId); if (!c) return [];
  const providerReady=capabilityState.providerReady===true;
  const transactionReady=capabilityState.transactionReady===true && capabilityState.paymentReady===true;
  return c.actions.filter(a=>a!=='book' || (providerReady && transactionReady));
}

function normalizeResult(serviceId, payload, meta={}) {
  const c=getTravelContract(serviceId); if (!c) return null;
  return {
    serviceId, capability:c.capability, state:meta.state || 'EXECUTED', executionMode:c.executionMode,
    provider:meta.provider || null, source:meta.source || null, retrievedAt:meta.retrievedAt || new Date().toISOString(),
    freshness:meta.freshness || null, items:Array.isArray(payload) ? payload : (payload?.items || []),
    actions:executableActions(serviceId,meta.capabilityState || {}),
    transaction:{status:(meta.capabilityState?.transactionReady && meta.capabilityState?.paymentReady) ? 'AVAILABLE' : 'CONDITIONAL'}
  };
}

function assertRegistry() {
  const ids=Object.keys(registry.services);
  if (registry.canonicalServices!==13 || ids.length!==13) throw new Error('TRAVEL_REGISTRY_COUNT_INVALID');
  const atoms=ids.reduce((n,id)=>n+registry.services[id].optionUniverse.length,0);
  if (atoms!==545) throw new Error('TRAVEL_OPTION_ATOM_COUNT_INVALID');
  for (const id of ids) {
    const c=registry.services[id];
    if (!c.optionUniverse.length) throw new Error(`EMPTY_OPTION_UNIVERSE:${id}`);
    const atomIds=new Set(c.optionUniverse.map((x,i)=>`${id}:opt-${String(i+1).padStart(3,'0')}`));
    if (atomIds.size!==c.optionUniverse.length) throw new Error(`DUPLICATE_OPTION_ATOM_ID:${id}`);
    if (c.relationshipPolicy && /option chips/i.test(c.relationshipPolicy)===false && /journey edges/i.test(c.relationshipPolicy)===false) {
      throw new Error(`RELATIONSHIP_POLICY_INVALID:${id}`);
    }
  }
  return {ok:true,canonicalServices:13,optionAtoms:545};
}

module.exports={registry,getTravelContract,listTravelContracts,optionUniverse,fieldSchema,buildRuntimeRequest,executableActions,normalizeResult,assertRegistry};
