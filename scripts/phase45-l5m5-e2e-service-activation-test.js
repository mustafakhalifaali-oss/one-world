'use strict';

const { ONE_WORLD_SERVICES } = require('../app/data/services');
const { activationForService } = require('../backend/providers/provider-activation');
const { familyForService } = require('../backend/providers/provider-family-router');

const counts = {};
const failures = [];

for (const service of ONE_WORLD_SERVICES) {
  const family = familyForService(service.id);
  const activation = activationForService(service.id);
  if (!family) failures.push(`${service.id}: missing family`);
  if (family === 'internal' && activation.activationState !== 'PLATFORM') failures.push(`${service.id}: internal not PLATFORM`);
  if (family !== 'internal' && activation.activationState === 'UNWIRED') failures.push(`${service.id}: UNWIRED`);
  counts[activation.activationState] = (counts[activation.activationState] || 0) + 1;
}

if (ONE_WORLD_SERVICES.length !== 285) failures.push(`service count=${ONE_WORLD_SERVICES.length}`);

console.log(JSON.stringify({
  status: failures.length ? 'FAIL' : 'PASS',
  services: ONE_WORLD_SERVICES.length,
  counts,
  failures
}, null, 2));

process.exitCode = failures.length ? 1 : 0;
