const { requestJSON } = require('./http');

const BASE = 'https://api.scholarshipapi.com/v1/search';

function disabled() {
  return {
    enabled: false,
    provider: 'scholarshipapi',
    error: 'SCHOLARSHIP_API_KEY is not configured',
    results: []
  };
}

async function searchScholarships(options = {}) {
  const apiKey = process.env.SCHOLARSHIP_API_KEY || '';
  if (!apiKey) return disabled();

  const q = String(options.query || '').trim();
  const limit = Math.max(1, Math.min(Number(options.limit) || 10, 50));

  const body = JSON.stringify({
    q: q || undefined,
    limit,
    university: options.university || undefined,
    status: options.status || 'open'
  });

  const data = await requestJSON(BASE, {
    method: 'POST',
    timeout: 30000,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body
  });

  const hits = Array.isArray(data.hits) ? data.hits : [];
  return {
    enabled: true,
    provider: 'scholarshipapi',
    coverage: 'AU_NZ_LIVE',
    coverageNote: 'Canada, US, and Europe are expanding; do not present this source as globally complete',
    count: hits.length,
    estimatedTotalHits: data.estimatedTotalHits ?? null,
    results: hits.map((x, index) => ({
      id: x.id || `scholarship_${index + 1}`,
      title: x.name || null,
      name: x.name || null,
      university: x.university || null,
      amount: x.amount ?? null,
      currency: x.currency || null,
      status: x.status || null,
      closeDate: x.closeDate || null,
      category: x.primaryCategory || null,
      targetGroups: Array.isArray(x.targetGroups) ? x.targetGroups : [],
      qualityScore: x.dataQualityScore ?? null,
      url: x.url || x.link || null,
      source: 'ScholarshipAPI'
    }))
  };
}

module.exports = { searchScholarships };
