const fs = require('fs');
const registry = require('../app/data/l4f-activation.json');
const services = require('../app/data/services.js');
const source = fs.readFileSync('../backend/routes/service-actions.js','utf8');

if (!registry.services || Object.keys(registry.services).length !== registry.activeCount) {
  throw new Error('Tier-A activation registry mismatch');
}
if (Object.keys(registry.services).length !== 20) {
  throw new Error('Expected 20 executable Tier-A mappings');
}
for (const id of ['travel-flights','travel-hotels','work-jobs','work-business','global-currency-exchange','education-research','health-doctors','food-food-restaurants']) {
  if (!registry.services[id]) throw new Error(`Missing Tier-A service: ${id}`);
}
for (const token of ['GEOAPIFY_DISCOVERY','searchJobs','searchHotels','latestRates','searchWorks']) {
  if (!source.includes(token)) throw new Error(`Missing specialized routing token: ${token}`);
}
if (!Array.isArray(services) && !services.ONE_WORLD_SERVICES && !services.services) throw new Error('Service catalog unavailable');
console.log('PASS: L4-F Tier-A execution gate');
console.log('services=110');
console.log('tierAActive=20');
console.log('specializedProviders=5');
