const { read, write, id } = require('../core/repository');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

async function auth(req) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return null;
  }

  const token = header.slice(7).trim();
  const sessions = await read('sessions', []);
  const session = sessions.find(x => x.token === token);

  if (!session) return null;

  const users = await read('users', []);
  return users.find(x => x.id === session.userId) || null;
}

async function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';

    req.on('data', chunk => {
      raw += chunk;

      if (raw.length > 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });

    req.on('end', () => {
      if (!raw) return resolve({});

      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });

    req.on('error', reject);
  });
}

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

async function businessIndex() {
  return new Map(
    (await read('businesses', [])).map(item => [item.id, item])
  );
}

async function publicListings(query = '') {
  const q = normalize(query);
  const businesses = await businessIndex();
  const allListings = await read('business_listings', []);
  const subscriptions = await read('business_subscriptions', []);
  const listings = [];

  for (const listing of allListings.filter(item => item.status === 'active')) {
    const business = businesses.get(listing.businessId);
    if (!business) continue;

    const subscription = subscriptions.find(item =>
      item.businessId === listing.businessId &&
      item.status === 'active'
    );

    const searchable = [
      listing.title,
      listing.description,
      listing.serviceName,
      listing.serviceId,
      business.businessName,
      business.category,
      business.city,
      business.country
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (q && !searchable.includes(q)) continue;

    const paidSponsored =
      Boolean(listing.sponsored) &&
      Boolean(subscription) &&
      subscription.paymentStatus === 'paid';

    listings.push({
      source: 'one_world_business',
      type: 'business_listing',
      id: listing.id,
      listingId: listing.id,
      businessId: business.id,
      businessName: business.businessName,
      legalName: business.legalName || null,
      category: business.category || null,
      country: business.country || null,
      city: business.city || null,
      website: business.website || null,
      serviceId: listing.serviceId,
      serviceName: listing.serviceName,
      title: listing.title,
      description: listing.description,
      status: listing.status,
      sponsored: paidSponsored,
      createdAt: listing.createdAt
    });
  }

  return listings.sort((a, b) => {
    if (a.sponsored !== b.sponsored) return a.sponsored ? -1 : 1;
    return String(b.createdAt).localeCompare(String(a.createdAt));
  });
}

async function marketplaceRoute(req, res) {
  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  const path = url.pathname;

  if (
    req.method === 'GET' &&
    path === '/api/marketplace/search'
  ) {
    const q = url.searchParams.get('q') || '';
    const limit = Math.min(
      Math.max(
        Number(url.searchParams.get('limit') || 20),
        1
      ),
      50
    );

    const results = await publicListings(q).slice(0, limit);

    return json(res, 200, {
      query: q,
      count: results.length,
      results
    });
  }

  if (
    req.method === 'GET' &&
    path.startsWith('/api/marketplace/listings/')
  ) {
    const listingId = path.split('/').filter(Boolean)[3];

    const result = await publicListings('')
      .find(item => item.listingId === listingId);

    if (!result) {
      return json(res, 404, {
        error: 'Listing not found'
      });
    }

    return json(res, 200, result);
  }

  if (
    req.method === 'POST' &&
    path.startsWith('/api/marketplace/listings/') &&
    path.endsWith('/lead')
  ) {
    const parts = path.split('/').filter(Boolean);
    const listingId = parts[3];

    const user = await auth(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    const listing = await publicListings('')
      .find(item => item.listingId === listingId);

    if (!listing) {
      return json(res, 404, {
        error: 'Listing not found'
      });
    }

    try {
      const payload = await body(req);
      const leads = await read('leads', []);

      const lead = {
        id: id('lead'),
        businessId: listing.businessId,
        listingId: listing.listingId,
        serviceId: listing.serviceId,
        serviceName: listing.serviceName,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        message: String(
          payload.message || ''
        ).trim(),
        status: 'new',
        createdAt: new Date().toISOString()
      };

      leads.push(lead);
      await write('leads', leads);

      return json(res, 201, {
        success: true,
        lead
      });
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Lead creation failed'
      });
    }
  }

  return false;
}

module.exports = {
  marketplaceRoute
};
