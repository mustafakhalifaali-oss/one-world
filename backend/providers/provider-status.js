const fs = require('fs');
const path = require('path');

const policyPath = path.join(__dirname, '../../app/data/provider-runtime-policy.json');
const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8'));

function envPresent(name) {
  return Boolean(process.env[name]);
}

function getProviderStatus(name) {
  const cfg = policy.providers[name] || {};
  const status = {
    provider: name,
    scope: cfg.scope || null,
    configured: true,
    enabled: true,
    blockers: []
  };

  if (cfg.requires_key_in_production && process.env.NODE_ENV === 'production') {
    const keyMap = {
      open_meteo: 'OPEN_METEO_API_KEY'
    };
    const env = keyMap[name];
    if (env && !envPresent(env)) {
      status.enabled = false;
      status.configured = false;
      status.blockers.push(`${env} is required for production commercial use`);
    }
  }

  if (cfg.requires_key) {
    const keyMap = {
      geoapify: 'GEOAPIFY_API_KEY',
      serpapi: 'SERPAPI_KEY',
      scholarshipapi: 'SCHOLARSHIP_API_KEY'
    };
    const env = keyMap[name];
    if (env && !envPresent(env)) {
      status.enabled = false;
      status.configured = false;
      status.blockers.push(`${env} is not configured`);
    }
  }

  if (name === 'crossref' && !process.env.CROSSREF_MAILTO) {
    status.blockers.push('CROSSREF_MAILTO is recommended for the polite pool');
  }

  if (name === 'scholarshipapi') {
    status.coverage = 'AU_NZ_LIVE';
    status.blockers.push('Coverage is not global yet');
  }

  if (name === 'worldbank') {
    status.scope = 'macro_economic_indicators';
  }

  return status;
}

function allProviderStatus() {
  return Object.keys(policy.providers).map(getProviderStatus);
}

module.exports = {
  getProviderStatus,
  allProviderStatus
};
