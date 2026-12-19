'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { ModuleRegistry } = require('./module-registry');
const { loadModuleManifest } = require('./load-module-manifest');

test('manifest loads with unique module identifiers and valid dependencies', () => {
  const registry = loadModuleManifest();
  assert.equal(registry.validateDependencies().valid, true);
  assert.ok(registry.summary().total >= 20);
});

test('registry rejects duplicate identifiers', () => {
  const registry = new ModuleRegistry([{ id: 'identity', name: 'Identity' }]);
  assert.throws(() => registry.register({ id: 'identity', name: 'Duplicate' }), /already registered/);
});

test('registry rejects invalid definitions', () => {
  assert.throws(() => new ModuleRegistry([{ id: 'Bad ID', name: 'Invalid' }]), /kebab-case/);
  assert.throws(() => new ModuleRegistry([{ id: 'valid-id', name: 'Valid', status: 'fake' }]), /unsupported status/);
});

test('status filtering and summary are deterministic', () => {
  const registry = new ModuleRegistry([
    { id: 'identity', name: 'Identity', status: 'ready' },
    { id: 'catalog', name: 'Catalog', status: 'planned' },
  ]);
  assert.equal(registry.list({ status: 'ready' }).length, 1);
  assert.deepEqual(registry.summary(), { total: 2, counts: { ready: 1, planned: 1 } });
});
