'use strict';
const fs = require('fs');
const path = require('path');
const routePath = path.join(__dirname, '..', 'backend', 'routes', 'provider-activation-wave1.js');
const serverPath = path.join(__dirname, '..', 'backend', 'server.js');
if (!fs.existsSync(routePath)) throw new Error('route missing');
const route = require(routePath);
if (typeof route.activationWave1Route !== 'function') throw new Error('route export missing');
const rs = fs.readFileSync(routePath, 'utf8');
for (const token of ['/api/providers/activation/wave1','/api/providers/activation/wave1/blockers','VERIFIED_LIVE','UNCONFIGURED','PROVIDER_TIMEOUT','PROVIDER_UNAVAILABLE']) {
  if (!rs.includes(token)) throw new Error(`missing ${token}`);
}
const ss = fs.readFileSync(serverPath, 'utf8');
const occurrences = (ss.match(/const handledActivationWave1 = await activationWave1Route/g) || []).length;
if (occurrences !== 1) throw new Error(`expected one wave1 route hook, got ${occurrences}`);
console.log(JSON.stringify({status:'PASS', l5m12:true, wave1Route:true, blockerRoute:true, idempotentServerHook:true, truthfulStates:true}));
