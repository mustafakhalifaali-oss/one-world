'use strict';

const { ONE_WORLD_MASTER_MAP } = require('../../app/data/services');
const { activationForService } = require('./provider-activation');
const { routeByFamily } = require('./provider-family-router');
const { normalizeProviderResponse } = require('./provider-result-quality');

function jsonSafe(value) {
  try { return JSON.parse(JSON.stringify(value)); } catch { return null; }
}

function sampleParams(service, context = {}) {
  const country = String(context.country || 'eg').trim().toLowerCase();
  const location = String(context.location || 'Cairo').trim();
  const lang = String(context.lang || 'en').trim();
  const defaults = {
    'global-weather': { location, country, lang, limit: 7 },
    'global-currency-exchange': { q: 'EUR', country, lang, limit: 10 },
    'education-books-resources': { q: 'books', country, lang, limit: 5, offset: 0 },
    'education-research': { q: 'climate research', country, lang, limit: 5, offset: 0 },
    'education-knowledge-learning': { q: 'education', country, lang, limit: 5, offset: 0 },
    'education-education-scholarships': { q: 'scholarships', country, lang, limit: 5 },
    'work-finance': { country, lang, limit: 5 },
    'work-jobs': { q: 'software engineer', location, country, lang, limit: 5 },
    'travel-hotels': { q: 'hotels', location, country, lang, limit: 5 },
    'health-doctors': { location, country, lang, limit: 5 },
    'health-medicines-pharmacies': { location, country, lang, limit: 5 },
    'health-dental': { location, country, lang, limit: 5 },
    'safety-government': { country, lang, limit: 5 },
    'safety-visas-documents': { country, lang, limit: 5 },
    'travel-visas-immigration': { country, lang, limit: 5 },
    'safety-emergency-assistance': { q: 'emergency assistance', country, lang, limit: 5 },
    'safety-crisis-disaster-assistance': { q: 'crisis disaster', country, lang, limit: 5 }
  };
  if (defaults[service]) return defaults[service];
  return { q: service.replaceAll('-', ' '), location, country, lang, limit: 5, offset: 0 };
}

async function executeService(service, context = {}) {
  const item = ONE_WORLD_MASTER_MAP.services.find(s => s.id === service);
  if (!item) return { service, status: 'NOT_FOUND', activation: null };

  const activation = activationForService(service);
  const params = sampleParams(service, context);
  const startedAt = Date.now();

  if (activation.activationState === 'PLATFORM') {
    return {
      service,
      status: 'PLATFORM',
      activation,
      params,
      elapsedMs: Date.now() - startedAt
    };
  }

  if (!activation.executable) {
    return {
      service,
      status: activation.activationState,
      activation,
      params,
      elapsedMs: Date.now() - startedAt
    };
  }

  try {
    const raw = await routeByFamily({ service, ...params });
    if (!raw) {
      return {
        service,
        status: 'UNAVAILABLE',
        activation,
        params,
        elapsedMs: Date.now() - startedAt
      };
    }
    const normalized = raw && Array.isArray(raw.results)
      ? normalizeProviderResponse(raw, { limit: Number(params.limit || 5) })
      : raw;
    return {
      service,
      status: normalized && normalized.enabled === false ? 'PROVIDER_DISABLED' : 'VERIFIED',
      provider: normalized?.provider || activation.provider,
      capability: normalized?.capability || null,
      resultCount: Array.isArray(normalized?.results) ? normalized.results.length : null,
      hasResults: Array.isArray(normalized?.results) ? normalized.results.length > 0 : Boolean(normalized),
      quality: normalized?.quality || null,
      activation,
      elapsedMs: Date.now() - startedAt
    };
  } catch (error) {
    return {
      service,
      status: 'FAILED',
      provider: activation.provider,
      activation,
      params,
      elapsedMs: Date.now() - startedAt,
      error: {
        message: error.message,
        statusCode: error.statusCode || null,
        code: error.code || null,
        retryable: error.retryable !== false
      }
    };
  }
}

module.exports = { executeService, sampleParams };
