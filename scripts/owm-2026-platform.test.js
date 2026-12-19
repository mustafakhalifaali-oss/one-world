'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../app/data/service-catalog-2026.json');
const options = require('../app/data/service-options-2026.json');
const visuals = require('../app/data/ONE_WORLD_SERVICE_VISUAL_REGISTRY_2026.json');
const { buildExperience, loadMatrix } = require('../backend/routes/service-runtime');
const platformData = require('../app/data/services.js');

const root = path.resolve(__dirname, '..');
const profileIds = Object.keys(options.profiles || {});
const groups = Object.values(options.profiles || {}).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0);
const choices = Object.values(options.profiles || {}).reduce((sum, list) => sum + (Array.isArray(list) ? list.reduce((n, group) => n + (Array.isArray(group.choices) ? group.choices.length : 0), 0) : 0), 0);

test('2026 catalog is the canonical 620-service / 13-domain index', () => {
  assert.equal(catalog.version, '2026.1');
  assert.equal(catalog.services.length, 620);
  assert.equal(new Set(catalog.services.map(x => x.id)).size, 620);
  assert.equal(new Set(catalog.services.map(x => x.domain)).size, 13);
});

test('complete service options retain all 620 profiles, 4,125 groups and 33,079 choices', () => {
  assert.equal(options.schema, 'OWM_SERVICE_OPTIONS_2026');
  assert.equal(profileIds.length, 620);
  assert.equal(groups, 4125);
  assert.equal(choices, 33079);
  assert.equal(options.metadata.countryCount, options.countries.length);
  assert.equal(options.countries.length, 195);
});

test('2026 visual registry contains a valid existing asset for every catalog service', () => {
  assert.equal(visuals.schema, 'OWM_SERVICE_VISUALS_2026');
  assert.equal(visuals.services.length, 620);
  const visualIds = new Set(visuals.services.map(x => x.id));
  assert.equal(visualIds.size, 620);
  for (const service of catalog.services) {
    assert.ok(visualIds.has(service.id), `missing visual registry entry: ${service.id}`);
    const file = path.join(root, 'app', service.visual);
    assert.ok(fs.existsSync(file), `missing visual asset: ${service.visual}`);
  }
});

test('the 2026 service experience builder compiles all 620 services without missing options', () => {
  for (const service of catalog.services) {
    const result = buildExperience(service.id);
    assert.ok(result, `experience missing: ${service.id}`);
    assert.equal(result.schema, 'ONE_WORLD_SERVICE_EXPERIENCE_2026');
    assert.equal(result.service.serviceId, service.id);
    assert.ok(Array.isArray(result.optionUniverse.groups));
    assert.equal(result.optionUniverse.groupCount, options.profiles[service.id].length);
  }
});

test('legacy service facade remains intact while the 2026 runtime index exposes all 620 services', () => {
  // The legacy master map intentionally remains the 285-item compatibility layer.
  // The 620-item canonical catalog is loaded by service-runtime for global discovery.
  assert.equal(platformData.ONE_WORLD_SERVICES.length, 285);
  assert.equal(platformData.ONE_WORLD_MASTER_MAP.services.length, 285);
  assert.equal(platformData.ONE_WORLD_MASTER_MAP.counts.coreServices, 285);
  assert.equal(platformData.ONE_WORLD_MASTER_MAP.counts.intelligence, 12);
  assert.equal(platformData.ONE_WORLD_MASTER_MAP.counts.platformCore, 23);
  const matrix = loadMatrix();
  assert.equal(matrix.services.length, 620);
  assert.equal(matrix.totals.services, 620);
  const runtimeIds = new Set(matrix.services.map(x => x.id));
  for (const id of profileIds) assert.ok(runtimeIds.has(id), `runtime entry missing: ${id}`);
});


test('marketplace discovery and listing details are installed as first-class routes', () => {
  const experience = fs.readFileSync(path.join(root, 'backend/routes/experience-2026.js'), 'utf8');
  const frontend = fs.readFileSync(path.join(root, 'app/js/owm-experience-2026.js'), 'utf8');
  assert.match(experience, /listingDetailMatch = path\.match/);
  assert.match(experience, /pagination: \{ limit, offset, total, hasMore:/);
  assert.match(frontend, /async function renderMarketplace\(/);
  assert.match(frontend, /async function renderListing\(/);
  assert.ok(fs.existsSync(path.join(root, 'app', 'discover.html')));
  assert.ok(fs.existsSync(path.join(root, 'app', 'listing.html')));
});


test('marketplace booking quantity and price display are wired into the global cart and currency formatter', () => {
  const frontend = fs.readFileSync(path.join(root, 'app/js/owm-experience-2026.js'), 'utf8');
  assert.match(frontend, /quantity,details\}\)\}\);toast/);
  assert.match(frontend, /data-owm-price=/);
  assert.match(frontend, /refreshFormattedPrices\(\)/);
});
