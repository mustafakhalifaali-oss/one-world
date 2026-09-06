const { searchCommerce } = require('../providers/commerce-orchestrator');
const { read, write, id } = require('../core/repository');
const { ONE_WORLD_SERVICES = [] } = require('../../app/data/services.js');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

async function getUser(req) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) return null;

  const token = header.slice(7).trim();
  const sessions = await read('sessions', []);
  const session = sessions.find(x => x.token === token);

  if (!session) return null;

  return (await read('users', [])).find(
    x => x.id === session.userId
  ) || null;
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

async function getListing(listingId) {
  const listing = (await read('business_listings', []))
    .find(x =>
      x.id === listingId &&
      x.status === 'active'
    );

  if (!listing) return null;

  const business = (await read('businesses', []))
    .find(x => x.id === listing.businessId);

  if (!business) return null;

  const service = ONE_WORLD_SERVICES.find(
    x => x.id === listing.serviceId
  ) || null;

  return {
    listing,
    business,
    service
  };
}

async function commerceRoute(req, res) {
  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  const path = url.pathname;

  if (req.method === 'GET' && path === '/api/commerce/search') {
    try {
      const data = await searchCommerce({
        mode: url.searchParams.get('mode') || 'auto',
        query: url.searchParams.get('q') || url.searchParams.get('query') || '',
        location: url.searchParams.get('location') || null,
        countryCode: url.searchParams.get('country') || url.searchParams.get('countryCode') || null,
        categories: url.searchParams.get('categories') || undefined,
        languageCode: url.searchParams.get('lang') || 'en',
        limit: Number(url.searchParams.get('limit') || 10),
        offset: Number(url.searchParams.get('offset') || 0),
        radiusMeters: Number(url.searchParams.get('radius') || 5000)
      });
      if ((url.searchParams.get('mode') || 'auto') === 'marketplace') {
        data.capability = 'LIVE_PLATFORM';
        data.provider = 'one-world-commerce';
        data.transactional = false;
      }
      return json(res, 200, data);
    } catch (error) {
      return json(res, 502, { error: 'Commerce provider request failed', message: error?.message || 'Unknown provider error' });
    }
  }

  if (
    req.method === 'GET' &&
    path.startsWith('/api/service/')
  ) {
    const serviceId = path.split('/').filter(Boolean)[2];

    const service = ONE_WORLD_SERVICES.find(
      x => x.id === serviceId
    );

    if (!service) {
      return json(res, 404, {
        error: 'Service not found'
      });
    }

    const listings = (await read('business_listings', []))
      .filter(x =>
        x.serviceId === serviceId &&
        x.status === 'active'
      );

    const businesses = await read('businesses', []);

    const providers = listings.map(listing => {
      const business = businesses.find(
        x => x.id === listing.businessId
      );

      if (!business) return null;

      return {
        listingId: listing.id,
        businessId: business.id,
        businessName: business.businessName,
        category: business.category || null,
        country: business.country || null,
        city: business.city || null,
        website: business.website || null,
        title: listing.title,
        description: listing.description,
        sponsored: Boolean(listing.sponsored)
      };
    }).filter(Boolean);

    return json(res, 200, {
      service,
      providerCount: providers.length,
      providers
    });
  }

  if (
    req.method === 'GET' &&
    path.startsWith('/api/business/public/')
  ) {
    const businessId =
      path.split('/').filter(Boolean)[3];

    const business = (await read('businesses', []))
      .find(x => x.id === businessId);

    if (!business) {
      return json(res, 404, {
        error: 'Business not found'
      });
    }

    const listings = (await read('business_listings', []))
      .filter(x =>
        x.businessId === businessId &&
        x.status === 'active'
      );

    return json(res, 200, {
      business: {
        id: business.id,
        businessName: business.businessName,
        legalName: business.legalName || null,
        category: business.category || null,
        country: business.country || null,
        city: business.city || null,
        website: business.website || null,
        description: business.description || ''
      },
      listings
    });
  }

  if (
    req.method === 'POST' &&
    path.startsWith('/api/marketplace/listings/') &&
    path.endsWith('/order')
  ) {
    const user = await getUser(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    const listingId =
      path.split('/').filter(Boolean)[3];

    const found = await getListing(listingId);

    if (!found) {
      return json(res, 404, {
        error: 'Listing not found'
      });
    }

    try {
      const payload = await body(req);

      const orders = await read('orders', []);

      const order = {
        id: id('ord'),
        userId: user.id,
        businessId: found.business.id,
        listingId: found.listing.id,
        serviceId: found.listing.serviceId,
        serviceName: found.listing.serviceName,
        status: 'pending',
        paymentStatus: 'not_paid',
        fulfillmentStatus: 'pending',
        details: payload.details || {},
        amount: Number(payload.amount || 0),
        currency: String(
          payload.currency || 'USD'
        ).toUpperCase(),
        createdAt: new Date().toISOString()
      };

      orders.push(order);
      await write('orders', orders);

      return json(res, 201, {
        success: true,
        order
      });
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Order creation failed'
      });
    }
  }

  if (
    req.method === 'GET' &&
    path === '/api/me/orders'
  ) {
    const user = await getUser(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    const orders = (await read('orders', []))
      .filter(x => x.userId === user.id);

    return json(res, 200, {
      count: orders.length,
      data: orders
    });
  }

  return false;
}

module.exports = { commerceRoute };
