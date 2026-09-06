const { ONE_WORLD_MASTER_MAP, ONE_WORLD_SERVICES } = require('../app/data/services');
const fs = require('fs');

const manifest = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../app/data/service-expansion-175.json'), 'utf8'));
const ids = new Set(ONE_WORLD_SERVICES.map(s => s.id));
const expansion = ONE_WORLD_SERVICES.filter(s => s.catalogTier === 'L5_EXPANSION');
const domains = [...new Set(ONE_WORLD_SERVICES.map(s => s.domain))];
const failures = [];
if (ONE_WORLD_SERVICES.length !== 285) failures.push(`expected 285 catalog services, got ${ONE_WORLD_SERVICES.length}`);
if (expansion.length !== 175) failures.push(`expected 175 expansion services, got ${expansion.length}`);
if (manifest.addedServices !== 175) failures.push('manifest addedServices mismatch');
if (ids.size !== ONE_WORLD_SERVICES.length) failures.push('duplicate service IDs');
if (domains.length !== 13) failures.push(`expected 13 domains, got ${domains.length}`);
if (ONE_WORLD_MASTER_MAP.counts.coreServices !== 285) failures.push('master coreServices count mismatch');
if (ONE_WORLD_MASTER_MAP.counts.expansionServices !== 175) failures.push('master expansionServices count mismatch');

const result = {
  status: failures.length ? 'FAIL' : 'PASS',
  catalogServices: ONE_WORLD_SERVICES.length,
  operationalCoreServices: ONE_WORLD_SERVICES.filter(s => s.operational === true || !s.catalogTier).length,
  expansionServices: expansion.length,
  domains: domains.length,
  failures
};
console.log(JSON.stringify(result, null, 2));
if (failures.length) process.exit(1);
