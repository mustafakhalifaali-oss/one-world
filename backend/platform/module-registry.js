'use strict';

const VALID_ID = /^[a-z][a-z0-9-]{1,62}$/;
const VALID_STATUS = new Set(['planned', 'building', 'ready', 'degraded', 'disabled']);

function normalizeDefinition(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Module definition must be an object');
  }
  const { id, name, version = '1.0.0', status = 'planned', dependencies = [], capabilities = [] } = input;
  if (typeof id !== 'string' || !VALID_ID.test(id)) {
    throw new TypeError('Module id must be a lowercase kebab-case identifier');
  }
  if (typeof name !== 'string' || !name.trim()) {
    throw new TypeError(`Module ${id} must have a non-empty name`);
  }
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new TypeError(`Module ${id} version must use MAJOR.MINOR.PATCH`);
  }
  if (!VALID_STATUS.has(status)) {
    throw new TypeError(`Module ${id} has an unsupported status: ${status}`);
  }
  if (!Array.isArray(dependencies) || dependencies.some((v) => typeof v !== 'string' || !VALID_ID.test(v))) {
    throw new TypeError(`Module ${id} dependencies must be valid module ids`);
  }
  if (!Array.isArray(capabilities) || capabilities.some((v) => typeof v !== 'string' || !v.trim())) {
    throw new TypeError(`Module ${id} capabilities must be non-empty strings`);
  }
  if (new Set(dependencies).size !== dependencies.length) {
    throw new TypeError(`Module ${id} contains duplicate dependencies`);
  }
  return Object.freeze({
    id,
    name: name.trim(),
    version,
    status,
    dependencies: Object.freeze([...dependencies]),
    capabilities: Object.freeze(capabilities.map((v) => v.trim())),
  });
}

class ModuleRegistry {
  constructor(definitions = []) {
    if (!Array.isArray(definitions)) throw new TypeError('Module definitions must be an array');
    this._modules = new Map();
    for (const definition of definitions) this.register(definition);
  }

  register(definition) {
    const normalized = normalizeDefinition(definition);
    if (this._modules.has(normalized.id)) {
      throw new Error(`Module already registered: ${normalized.id}`);
    }
    this._modules.set(normalized.id, normalized);
    return normalized;
  }

  get(id) {
    return this._modules.get(id) || null;
  }

  has(id) {
    return this._modules.has(id);
  }

  list({ status } = {}) {
    const all = [...this._modules.values()];
    return status ? all.filter((module) => module.status === status) : all;
  }

  validateDependencies() {
    const missing = [];
    for (const module of this._modules.values()) {
      for (const dependency of module.dependencies) {
        if (!this._modules.has(dependency)) missing.push({ module: module.id, dependency });
      }
    }
    return { valid: missing.length === 0, missing };
  }

  summary() {
    const counts = {};
    for (const module of this._modules.values()) {
      counts[module.status] = (counts[module.status] || 0) + 1;
    }
    return { total: this._modules.size, counts };
  }
}

module.exports = { ModuleRegistry, normalizeDefinition };
