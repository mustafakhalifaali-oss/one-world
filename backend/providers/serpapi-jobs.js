const { requestJSON } = require('./http');

async function searchJobs(options = {}) {
  const apiKey = process.env.SERPAPI_KEY || '';
  if (!apiKey) return { enabled: false, provider: 'serpapi_google_jobs', error: 'SERPAPI_KEY is not configured', results: [] };
  const query = String(options.query || '').trim();
  if (!query) return { enabled: true, provider: 'serpapi_google_jobs', error: 'query is required', results: [] };
  const params = new URLSearchParams({
    engine: 'google_jobs',
    q: query,
    hl: options.languageCode || 'en',
    api_key: apiKey
  });
  if (options.location) params.set('location', String(options.location));
  if (options.cursor) params.set('next_page_token', String(options.cursor));
  const data = await requestJSON(`https://serpapi.com/search.json?${params.toString()}`, { timeout: 60000 });
  const jobs = Array.isArray(data.jobs_results) ? data.jobs_results : [];
  return {
    enabled: true,
    provider: 'serpapi_google_jobs',
    count: jobs.length,
    hasMore: Boolean(data.serpapi_pagination?.next_page_token),
    nextPageToken: data.serpapi_pagination?.next_page_token || null,
    results: jobs.map((item, index) => ({
      id: item.job_id || `serpapi_job_${index + 1}`,
      title: item.title || null,
      company: item.company_name || item.company || null,
      location: item.location || null,
      via: item.via || null,
      description: item.description || null,
      thumbnail: item.thumbnail || null,
      postedAt: item.detected_extensions?.posted_at || null,
      extensions: Array.isArray(item.extensions) ? item.extensions : [],
      applyOptions: Array.isArray(item.apply_options) ? item.apply_options : [],
      source: 'serpapi_google_jobs'
    }))
  };
}

module.exports = { searchJobs };
