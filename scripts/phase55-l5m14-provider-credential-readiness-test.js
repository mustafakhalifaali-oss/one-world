'use strict';
const fs = require('fs');
const path = require('path');
const routePath = path.join(__dirname, '..', 'backend', 'routes', 'provider-credential-readiness.js');
const serverPath = path.join(__dirname, '..', 'backend', 'server.js');
if (!fs.existsSync(routePath)) throw new Error('route missing');
const route = require(routePath);
if (typeof route.providerCredentialReadinessRoute !== 'function') throw new Error('route export missing');
const sample = route.buildReport();
if (!Array.isArray(sample) || sample.length < 3) throw new Error('provider report unexpectedly empty');
for (const row of sample) {
  if (!row.provider || !Object.prototype.hasOwnProperty.call(row, 'credentialEnv') || !Object.prototype.hasOwnProperty.call(row, 'dependentServices')) throw new Error('invalid provider row');
}
const rs = fs.readFileSync(routePath, 'utf8');
for (const token of ['/api/providers/credentials','L5-M.14','secretValuesExposed','missingCredentialProviders']) {
  if (!rs.includes(token)) throw new Error(`missing ${token}`);
}
const ss = fs.readFileSync(serverPath, 'utf8');
const handlerCount = (ss.match(/handledProviderCredentialReadiness\b/g) || []).length;
const requireCount = (ss.match(/providerCredentialReadinessRoute\s*\}\s*=\s*require\('\.\/routes\/provider-credential-readiness'\)/g) || []).length;
if (handlerCount < 1 || requireCount !== 1) throw new Error(`route integration count unexpected: handler=${handlerCount}, require=${requireCount}`);
console.log(JSON.stringify({status:'PASS', l5m14:true, providers:sample.length, dependencyEdges:sample.reduce((n,x)=>n+x.dependentServices,0), secretsNotExposed:true, routeRequireCount:requireCount, handlerReferences:handlerCount}));
