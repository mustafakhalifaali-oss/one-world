const { requestJSON } = require('./http');

async function latestRates(options = {}) {
  const params = new URLSearchParams();
  if (options.base) params.set('base', String(options.base).toUpperCase());
  if (options.quotes) params.set('quotes', String(options.quotes).toUpperCase());
  const qs = params.toString();
  const data = await requestJSON(`https://api.frankfurter.dev/v2/rates${qs ? `?${qs}` : ''}`);
  return {
    enabled: true,
    provider: 'frankfurter',
    results: Array.isArray(data) ? data : [],
    count: Array.isArray(data) ? data.length : 0
  };
}

module.exports = { latestRates };
