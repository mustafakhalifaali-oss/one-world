'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { ModuleRegistry } = require('./module-registry');

function loadModuleManifest(filePath = path.join(__dirname, 'module-manifest.json')) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const definitions = JSON.parse(raw);
  const registry = new ModuleRegistry(definitions);
  const dependencyCheck = registry.validateDependencies();
  if (!dependencyCheck.valid) {
    const details = dependencyCheck.missing
      .map(({ module, dependency }) => `${module} -> ${dependency}`)
      .join(', ');
    throw new Error(`Unresolved module dependencies: ${details}`);
  }
  return registry;
}

module.exports = { loadModuleManifest };
