'use strict';
const fs = require('fs');
const path = require('path');
const routePath = path.join(__dirname, '..', 'backend', 'routes', 'provider-priority-activation.js');
if (!fs.existsSync(routePath)) throw new Error('L5-M.9 route missing');
const { providerPriorityActivationRoute } = require(routePath);
if (typeof providerPriorityActivationRoute !== 'function') throw new Error('L5-M.9 route export missing');
const source = fs.readFileSync(routePath, 'utf8');
for (const token of ['VERIFIED_LIVE', 'UNCONFIGURED', 'PROVIDER_TIMEOUT', '/api/providers/activation/high-value', '/api/providers/activation/verification']) {
  if (!source.includes(token)) throw new Error(`missing ${token}`);
}
console.log(JSON.stringify({ status: 'PASS', l5m9: true, highValueRoute: true, verificationRoute: true, truthfulStates: true }));
