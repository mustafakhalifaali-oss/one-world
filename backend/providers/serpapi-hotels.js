const { requestJSON } = require('./http');

async function searchHotels(options = {}) {
  const apiKey = process.env.SERPAPI_KEY || '';
  if (!apiKey) return { enabled: false, provider: 'serpapi_google_hotels', error: 'SERPAPI_KEY is not configured', results: [] };
  const query = String(options.query || '').trim();
  if (!query) return { enabled: true, provider: 'serpapi_google_hotels', error: 'query is required', results: [] };
  const params = new URLSearchParams({
    engine: 'google_hotels',
    q: query,
    hl: options.languageCode || 'en',
    currency: options.currency || 'USD',
    adults: String(Math.max(1, Number(options.adults) || 1)),
    api_key: apiKey
  });
  if (options.countryCode) params.set('gl', String(options.countryCode).toLowerCase());
  if (options.checkIn) params.set('check_in_date', options.checkIn);
  if (options.checkOut) params.set('check_out_date', options.checkOut);
  if (options.cursor) params.set('next_page_token', String(options.cursor));
  const data = await requestJSON(`https://serpapi.com/search.json?${params.toString()}`, { timeout: 60000 });
  const properties = Array.isArray(data.properties) ? data.properties : [];
  return {
    enabled: true,
    provider: 'serpapi_google_hotels',
    count: properties.length,
    hasMore: Boolean(data.serpapi_pagination?.next_page_token),
    nextPageToken: data.serpapi_pagination?.next_page_token || null,
    results: properties.map(item => ({
      id: item.property_token || item.link || item.name || null,
      name: item.name || null,
      type: item.type || null,
      description: item.description || null,
      rating: item.overall_rating ?? item.rating ?? null,
      reviews: item.reviews ?? item.rating_count ?? null,
      price: item.rate_per_night?.lowest ?? item.rate_per_night?.extracted_lowest ?? null,
      currency: options.currency || 'USD',
      totalPrice: item.total_rate?.lowest ?? item.total_rate?.extracted_lowest ?? null,
      amenities: Array.isArray(item.amenities) ? item.amenities : [],
      link: item.link || null,
      thumbnail: item.images?.[0] || item.thumbnail || null,
      source: 'serpapi_google_hotels'
    }))
  };
}

module.exports = { searchHotels };
