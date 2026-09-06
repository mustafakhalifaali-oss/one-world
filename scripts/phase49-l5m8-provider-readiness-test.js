'use strict';
const assert = require('assert');
const { buildReadiness } = (() => {
  const mod = require('../backend/routes/provider-readiness');
  // Avoid HTTP; exercise the exported contract by checking the route module shape.
  return { buildReadiness: null, mod };
})();
const { ONE_WORLD_MASTER_MAP } = require('../app/data/services');
assert.strictEqual(ONE_WORLD_MASTER_MAP.services.length, 285);
const required = ['providerReadinessRoute'];
for (const key of required) assert.strictEqual(typeof require('../backend/routes/provider-readiness')[key], 'function');
console.log(JSON.stringify({status:'PASS', serviceCount:ONE_WORLD_MASTER_MAP.services.length, route:true, version:'L5-M.8'}, null, 2));
