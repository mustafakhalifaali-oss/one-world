const { searchPlaces } = require('./geoapify');
const { searchWeb } = require('./serpapi-search');
const { read } = require('../core/repository');

async function marketplaceSearch(options = {}) {
  const query = String(options.query || '').trim().toLowerCase();
  const city = String(options.location || '').trim().toLowerCase();
  const limit = Math.max(1, Math.min(Number(options.limit) || 20, 50));
  const offset = Math.max(0, Math.floor(Number(options.offset) || 0));
  const businesses = await read('businesses', []);
  const listings = (await read('business_listings', [])).filter(x => x.status === 'active');
  const items = [];
  for (const listing of listings) {
    const business = businesses.find(x => x.id === listing.businessId);
    if (!business) continue;
    const hay = [listing.title, listing.description, listing.serviceName, business.businessName, business.category, business.city, business.country].filter(Boolean).join(' ').toLowerCase();
    if (query && !hay.includes(query)) continue;
    if (city && business.city && !String(business.city).toLowerCase().includes(city)) continue;
    items.push({
      id: listing.id, businessId: business.id, title: listing.title || business.businessName,
      description: listing.description || null, businessName: business.businessName,
      city: business.city || null, country: business.country || null,
      serviceId: listing.serviceId || null, sponsored: Boolean(listing.sponsored),
      source: 'one-world-commerce'
    });
  }
  const page = items.slice(offset, offset + limit);
  return { enabled: true, provider: 'one-world-commerce', count: page.length, total: items.length, hasMore: offset + limit < items.length, nextOffset: offset + limit < items.length ? offset + limit : null, results: page };
}

async function searchCommerce(options = {}) {
  const mode = options.mode || 'auto';
  const query = String(options.query || '').trim();
  const location = options.location || null;
  const countryCode = options.countryCode || null;
  const limit = options.limit || 10;
  const offset = options.offset || 0;
  const output = { capability: mode === 'marketplace' ? 'LIVE_PLATFORM' : 'LIVE_SEARCH', transactional: false, mode, results: [], providers: {} };

  if (mode === 'auto' || mode === 'marketplace') output.providers.marketplace = await marketplaceSearch(options);
  if ((mode === 'auto' || mode === 'local') && location) {
    output.providers.local = await searchPlaces({ categories: options.categories || 'commercial,shop,catering', location, countryCode, languageCode: options.languageCode || 'en', limit, offset, radiusMeters: options.radiusMeters || 5000 });
  }
  if ((mode === 'auto' || mode === 'web') && query) {
    output.providers.web = await searchWeb({ query, location, languageCode: options.languageCode || 'en', limit, offset });
  }

  const primary = mode === 'marketplace' ? output.providers.marketplace : (output.providers.marketplace || output.providers.local || output.providers.web || { enabled: false, provider: 'commerce-orchestrator', results: [] });
  output.provider = primary.provider;
  output.enabled = primary.enabled !== false;
  output.count = primary.count || 0;
  output.hasMore = Boolean(primary.hasMore);
  output.nextOffset = primary.nextOffset ?? null;
  output.results = primary.results || [];
  return output;
}

module.exports = { searchCommerce, marketplaceSearch };
