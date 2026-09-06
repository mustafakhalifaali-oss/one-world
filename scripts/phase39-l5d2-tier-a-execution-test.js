'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const http = require('http');

const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'app/js/platform-v11.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'app/css/platform-v11.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'app/index.html'), 'utf8');
const services = require(path.join(root, 'app/data/services.js')).ONE_WORLD_MASTER_MAP.services;

const tierA = [
  'global-weather',
  'global-currency-exchange',
  'education-books-resources',
  'work-finance',
  'education-education-scholarships',
  'travel-hotels',
  'work-jobs',
  'health-doctors',
  'health-medicines-pharmacies',
  'health-dental',
  'safety-government',
  'safety-visas-documents',
  'travel-visas-immigration',
  'education-research',
  'education-knowledge-learning'
];
for (const id of tierA) assert(services.some(s => s.id === id), `missing ${id}`);
assert(js.includes('SERVICE_EXECUTION_SCHEMAS'), 'execution schemas missing');
assert(js.includes('async function executeService'), 'executeService missing');
assert(js.includes('async function openService'), 'openService missing');
assert(js.includes('/api/service-action?'), 'service-action integration missing');
assert(js.includes('one_world_service_history'), 'history persistence missing');
assert(js.includes('one_world_saved_results'), 'save persistence missing');
assert(html.includes('platform-v11.css'), 'V11 CSS missing');
assert(html.includes('platform-v11.js'), 'V11 JS missing');
assert(!html.includes('platform-v6.js'), 'legacy v6 loaded');
assert(!html.includes('catalog-platform.js'), 'legacy catalog override loaded');
console.log(JSON.stringify({
  status: 'PASS',
  tierA: tierA.length,
  serviceCount: services.length,
  uiPreserved: html.includes('platform-v11.css') && html.includes('platform-v11.js'),
  executionSchemas: true,
  history: true,
  savedResults: true,
  legacyFrontendsLoaded: false
}, null, 2));
