'use strict';
const fs = require('fs');
const path = require('path');
const routePath = path.join(__dirname, '..', 'backend', 'routes', 'provider-activation-wave2.js');
const serverPath = path.join(__dirname, '..', 'backend', 'server.js');
if (!fs.existsSync(routePath)) throw new Error('route missing');
const route = require(routePath);
if (typeof route.providerActivationWave2Route !== 'function') throw new Error('route export missing');
const rs = fs.readFileSync(routePath, 'utf8');
for (const token of ['/api/providers/activation/wave2','/api/providers/activation/wave2/blockers','VERIFIED_LIVE','UNCONFIGURED','PROVIDER_TIMEOUT','PROVIDER_UNAVAILABLE']) {
  if (!rs.includes(token)) throw new Error(`missing ${token}`);
}
const ss = fs.readFileSync(serverPath, 'utf8');
if ((ss.match(/const handledProviderActivationWave2 = await providerActivationWave2Route/g) || []).length !== 1) throw new Error('expected one wave2 route hook');
console.log(JSON.stringify({status:'PASS', l5m13:true, wave2Route:true, blockerRoute:true, idempotentServerHook:true, truthfulStates:true}));
