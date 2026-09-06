'use strict';
const assert = require('assert');
const { ONE_WORLD_MASTER_MAP } = require('../app/data/services');
const { familyForService } = require('../backend/providers/provider-family-router');
const fs = require('fs');
const path = require('path');
const server = fs.readFileSync(path.join(__dirname, '..', 'backend', 'server.js'), 'utf8');

assert.strictEqual(ONE_WORLD_MASTER_MAP.services.length, 285, 'expected 285 services');
assert.ok(server.includes("provider-execution"), 'provider execution route not registered');
assert.ok(server.includes("provider-coverage"), 'provider coverage route not registered');

const familyCounts = {};
for (const service of ONE_WORLD_MASTER_MAP.services) {
  const family = familyForService(service.id);
  assert.ok(family, `missing provider family: ${service.id}`);
  familyCounts[family] = (familyCounts[family] || 0) + 1;
}

assert.ok(Object.keys(familyCounts).length >= 8, 'provider family coverage unexpectedly narrow');
console.log(JSON.stringify({
  status: 'PASS',
  services: 285,
  providerFamilyCoverage: 285,
  familyCount: Object.keys(familyCounts).length,
  familyCounts
}, null, 2));
