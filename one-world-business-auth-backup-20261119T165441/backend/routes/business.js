const { read, write, id } = require('../core/repository');
const { ONE_WORLD_SERVICES = [] } = require('../../app/data/services.js');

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

  return (await read('users', [])).find(x => x.id === session.userId) || null;
}

async function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';

    req.on('data', chunk => {
      raw += chunk;

      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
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

async function businessRoute(req, res) {
  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  const path = url.pathname;

  if (req.method === 'GET' && path === '/api/business/plans') {
    return json(res, 200, {
      count: (await read('business_plans', [])).length,
      data: await read('business_plans', [])
    });
  }

  const user = auth(req);

  if ([
    '/api/business/profile',
    '/api/business/subscription',
    '/api/business/listings',
    '/api/business/leads',
    '/api/business/dashboard'
  ].some(route => path === route || path.startsWith(`${route}/`))) {
    if (!user) {
      return json(res, 401, { error: 'Unauthorized' });
    }
  }

  if (req.method === 'POST' && path === '/api/business/profile') {
    try {
      const payload = await body(req);
      const businesses = await read('businesses', []);

      const existing = businesses.find(x => x.userId === user.id);

      if (existing) {
        return json(res, 409, {
          error: 'Business profile already exists',
          business: existing
        });
      }

      const business = {
        id: id('biz'),
        userId: user.id,
        businessName: String(payload.businessName || '').trim(),
        legalName: String(payload.legalName || '').trim(),
        category: String(payload.category || '').trim(),
        country: String(payload.country || '').trim(),
        city: String(payload.city || '').trim(),
        description: String(payload.description || '').trim(),
        website: String(payload.website || '').trim(),
        status: 'active',
        createdAt: new Date().toISOString()
      };

      if (!business.businessName) {
        return json(res, 400, {
          error: 'businessName is required'
        });
      }

      businesses.push(business);
      await write('businesses', businesses);

      return json(res, 201, business);
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Business profile creation failed'
      });
    }
  }

  if (req.method === 'GET' && path === '/api/business/profile') {
    const business = (await read('businesses', []))
      .find(x => x.userId === user.id);

    if (!business) {
      return json(res, 404, {
        error: 'Business profile not found'
      });
    }

    return json(res, 200, business);
  }

  if (req.method === 'POST' && path === '/api/business/subscription') {
    try {
      const payload = await body(req);
      const plans = await read('business_plans', []);
      const plan = plans.find(x => x.id === payload.planId);

      if (!plan) {
        return json(res, 404, {
          error: 'Plan not found'
        });
      }

      const businesses = await read('businesses', []);
      const business = businesses.find(x => x.userId === user.id);

      if (!business) {
        return json(res, 400, {
          error: 'Create a business profile first'
        });
      }

      const subscriptions = await read('business_subscriptions', []);

      const existing = subscriptions.find(
        x => x.businessId === business.id && x.status === 'active'
      );

      if (existing) {
        return json(res, 409, {
          error: 'Active subscription already exists',
          subscription: existing
        });
      }

      const subscription = {
        id: id('sub'),
        businessId: business.id,
        userId: user.id,
        planId: plan.id,
        planName: plan.name,
        monthlyPrice: plan.monthlyPrice,
        currency: plan.currency,
        status: 'active',
        paymentStatus: plan.monthlyPrice === 0 ? 'not_required' : 'pending',
        billingProvider: null,
        createdAt: new Date().toISOString()
      };

      subscriptions.push(subscription);
      await write('business_subscriptions', subscriptions);

      return json(res, 201, subscription);
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Subscription creation failed'
      });
    }
  }

  if (req.method === 'GET' && path === '/api/business/subscription') {
    const subscriptions = (await read('business_subscriptions', []))
      .filter(x => x.userId === user.id);

    return json(res, 200, {
      count: subscriptions.length,
      data: subscriptions
    });
  }

  if (req.method === 'POST' && path === '/api/business/listings') {
    try {
      const payload = await body(req);

      const businesses = await read('businesses', []);
      const business = businesses.find(x => x.userId === user.id);

      if (!business) {
        return json(res, 400, {
          error: 'Create a business profile first'
        });
      }

      const serviceId = String(payload.serviceId || '').trim();
      const service = ONE_WORLD_SERVICES.find(
        x => x && x.id === serviceId
      );

      if (!service) {
        return json(res, 404, {
          error: 'Service not found'
        });
      }

      const listings = await read('business_listings', []);

      const listing = {
        id: id('lst'),
        businessId: business.id,
        userId: user.id,
        serviceId: service.id,
        serviceName: service.name,
        title: String(payload.title || service.name).trim(),
        description: String(payload.description || service.description || '').trim(),
        status: 'active',
        sponsored: Boolean(payload.sponsored),
        createdAt: new Date().toISOString()
      };

      listings.push(listing);
      await write('business_listings', listings);

      return json(res, 201, listing);
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Listing creation failed'
      });
    }
  }

  if (req.method === 'GET' && path === '/api/business/listings') {
    const businesses = await read('businesses', []);
    const business = businesses.find(x => x.userId === user.id);

    const listings = business
      ? (await read('business_listings', [])).filter(
          x => x.businessId === business.id
        )
      : [];

    return json(res, 200, {
      count: listings.length,
      data: listings
    });
  }

  if (req.method === 'GET' && path === '/api/business/leads') {
    const businesses = await read('businesses', []);
    const business = businesses.find(x => x.userId === user.id);

    const leads = business
      ? (await read('leads', [])).filter(
          x => x.businessId === business.id
        )
      : [];

    return json(res, 200, {
      count: leads.length,
      data: leads
    });
  }

  if (req.method === 'GET' && path === '/api/business/dashboard') {
    const businesses = await read('businesses', []);
    const business = businesses.find(x => x.userId === user.id);

    if (!business) {
      return json(res, 200, {
        business: null,
        metrics: {
          listings: 0,
          leads: 0,
          activeSubscription: false,
          revenueRecords: 0
        }
      });
    }

    const listings = (await read('business_listings', []))
      .filter(x => x.businessId === business.id);

    const leads = (await read('leads', []))
      .filter(x => x.businessId === business.id);

    const subscriptions = (await read('business_subscriptions', []))
      .filter(
        x => x.businessId === business.id && x.status === 'active'
      );

    const revenue = (await read('revenue_records', []))
      .filter(x => x.businessId === business.id);

    return json(res, 200, {
      business,
      metrics: {
        listings: listings.length,
        leads: leads.length,
        activeSubscription: subscriptions.length > 0,
        revenueRecords: revenue.length
      }
    });
  }

  return false;
}

module.exports = { businessRoute };
