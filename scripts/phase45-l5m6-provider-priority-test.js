'use strict';
const assert = require('assert');
const { priorityFor } = require('../backend/routes/provider-priority');
const { ONE_WORLD_MASTER_MAP } = require('../app/data/services');

assert.strictEqual(ONE_WORLD_MASTER_MAP.services.length, 285);
const all = ONE_WORLD_MASTER_MAP.services.map(priorityFor);
assert.strictEqual(all.length, 285);
assert.ok(all.every(x => /^P[0-3]$/.test(x.tier)));
const p0 = all.filter(x => x.tier === 'P0');
assert.ok(p0.length >= 10);
const criticalIds = ['global-weather','global-currency-exchange','work-jobs','health-doctors','safety-government'];
for (const id of criticalIds) {
  assert.ok(all.some(x => x.id === id && x.tier === 'P0'), `critical P0 missing: ${id}`);
}
console.log(JSON.stringify({status:'PASS', services:all.length, p0:p0.length, priorities:true}, null, 2));
