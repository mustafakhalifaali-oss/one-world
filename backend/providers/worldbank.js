const { requestJSON } = require('./http');

async function indicator(country, indicator, date) {
  const c = encodeURIComponent(country || 'all');
  const i = encodeURIComponent(indicator);
  const d = date ? `&date=${encodeURIComponent(date)}` : '';

  const url =
    `https://api.worldbank.org/v2/country/${c}/indicator/${i}` +
    `?format=json&per_page=20${d}`;

  const data = await requestJSON(url);

  if (!Array.isArray(data) || data.length < 2) {
    throw new Error('Unexpected World Bank response');
  }

  return {
    source: 'World Bank',
    sourceUrl: url,
    indicator,
    country,
    metadata: data[0],
    observations: data[1]
  };
}

module.exports = { indicator };
