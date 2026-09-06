'use strict';
const assert = require('assert');
const { normalizeProviderResponse } = require('../backend/providers/provider-result-quality');
const sample = { enabled: true, provider: 'test', results: [
  { id: '1', name: 'Alpha Clinic', address: 'Cairo', url: 'https://example.com/a', image: 'https://example.com/a.jpg' },
  { id: '1', name: 'Alpha Clinic duplicate', address: 'Cairo', url: 'https://example.com/a' },
  { id: '2', title: 'Beta', snippet: 'Useful result' },
  { id: '3', name: 'Gamma', distance: 250 }
]};
const out = normalizeProviderResponse(sample, { limit: 3 });
assert.equal(out.count, 3);
assert.equal(out.quality.duplicatesRemoved, 1);
assert.equal(out.quality.emptyRemoved, 0);
assert.ok(out.results[0].canonicalKey);
assert.ok(out.results.every(x => 'sourceLink' in x && 'media' in x));
console.log(JSON.stringify({ status: 'PASS', input: 4, output: out.results.length, duplicatesRemoved: out.quality.duplicatesRemoved }, null, 2));
