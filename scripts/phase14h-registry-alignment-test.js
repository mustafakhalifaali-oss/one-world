const fs = require('fs');

const servicesModule = require('../app/data/services.js');
const services = Array.isArray(servicesModule)
  ? servicesModule
  : (servicesModule.ONE_WORLD_SERVICES || servicesModule.services || []);

const launch = JSON.parse(fs.readFileSync('app/data/launch-capabilities.json', 'utf8'));
const discovery = JSON.parse(fs.readFileSync('app/data/discovery-registry.json', 'utf8'));
const capabilities = JSON.parse(fs.readFileSync('app/data/capabilities.json', 'utf8'));

if (services.length !== 110) throw new Error(`services=${services.length}`);

const errors = [];
for (const service of services) {
  const id = service.id;
  for (const [name, registry] of [
    ['launch', launch],
    ['discovery', discovery],
    ['capabilities', capabilities]
  ]) {
    if (!registry[id]) errors.push(`${id}: missing ${name}`);
  }

  const l = launch[id];
  const d = discovery[id];
  const c = capabilities[id];

  for (const key of ['capability', 'provider', 'action', 'mode']) {
    if ((d?.[key] ?? null) !== (l?.[key] ?? null)) {
      errors.push(`${id}.${key}: discovery=${d?.[key]} launch=${l?.[key]}`);
    }
    if ((c?.[key] ?? null) !== (l?.[key] ?? null)) {
      errors.push(`${id}.${key}: capabilities=${c?.[key]} launch=${l?.[key]}`);
    }
  }
}

if (errors.length) {
  throw new Error(`registry mismatch (${errors.length}): ${errors.slice(0, 12).join('; ')}`);
}

console.log('PASS: L4-H registry alignment');
console.log('services=110');
console.log('launch=110');
console.log('discovery=110');
console.log('capabilities=110');
console.log('alignment=110/110');
