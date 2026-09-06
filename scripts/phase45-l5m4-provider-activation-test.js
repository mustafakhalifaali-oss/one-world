'use strict';

const assert = require('assert');
const { activationForService } = require('../backend/providers/provider-activation');
const { ONE_WORLD_MASTER_MAP } = require('../app/data/services');

const services = ONE_WORLD_MASTER_MAP.services;
assert.equal(services.length, 285);
const rows = services.map(s => activationForService(s.id));
assert.equal(rows.length, 285);
assert.ok(rows.every(r => r.activationState && r.service));
assert.ok(rows.some(r => r.activationState === 'EXECUTABLE' || r.activationState === 'PLATFORM' || r.activationState === 'UNCONFIGURED'));
for (const id of ['global-weather','global-currency-exchange','education-books-resources','education-research','work-finance','education-education-scholarships']) {
  const row = activationForService(id);
  assert.ok(row.provider, `${id} missing provider candidate`);
}
const counts = {};
for (const row of rows) counts[row.activationState] = (counts[row.activationState] || 0) + 1;
console.log(JSON.stringify({status:'PASS',services:285,counts}, null, 2));
