const { read, append, id, transaction } = require('../core/repository');
const { currentUser } = require('../core/auth');
const { ONE_WORLD_SERVICES = [] } = require('../../app/data/services.js');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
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

  const user = await currentUser(req);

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
      const existing = (await read('businesses', [])).find(x => x.userId === user.id);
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

      const outcome = await append('businesses', business, x => x.userId === user.id);
      if (!outcome.inserted) {
        return json(res, 409, {
          error: 'Business profile already exists',
          business: outcome.existing
        });
      }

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
      const planId = String(payload.planId || '').trim();
      if (!planId) return json(res, 400, { error: 'planId is required' });

      let subscription;
      await transaction(
        ['businesses', 'business_plans', 'business_subscriptions'],
        async tx => {
          const plans = await tx.read('business_plans', []);
          const plan = plans.find(x => String(x.id) === planId);
          if (!plan) {
            const error = new Error('Plan not found');
            error.status = 404;
            throw error;
          }

          const businesses = await tx.read('businesses', []);
          const business = businesses.find(x => x.userId === user.id);
          if (!business) {
            const error = new Error('Create a business profile first');
            error.status = 400;
            throw error;
          }

          const monthlyPrice = Number(plan.monthlyPrice);
          if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0) {
            const error = new Error('Business plan has an invalid monthlyPrice');
            error.status = 422;
            throw error;
          }

          const currency = String(plan.currency || 'USD').trim().toUpperCase();
          if (!/^[A-Z]{3}$/.test(currency)) {
            const error = new Error('Business plan has an invalid currency');
            error.status = 422;
            throw error;
          }

          const subscriptions = await tx.read('business_subscriptions', []);
          const existing = subscriptions.find(x =>
            x.businessId === business.id &&
            ['active', 'pending_payment'].includes(String(x.status || '').toLowerCase())
          );
          if (existing) {
            const error = new Error('An active or pending subscription already exists');
            error.status = 409;
            error.subscription = existing;
            throw error;
          }

          const isFree = monthlyPrice === 0;
          subscription = {
            id: id('sub'),
            businessId: business.id,
            userId: user.id,
            planId: plan.id,
            planName: String(plan.name || ''),
            monthlyPrice,
            currency,
            status: isFree ? 'active' : 'pending_payment',
            paymentStatus: isFree ? 'not_required' : 'pending',
            billingProvider: null,
            createdAt: new Date().toISOString()
          };

          subscriptions.push(subscription);
          await tx.write('business_subscriptions', subscriptions);
        }
      );

      return json(res, 201, subscription);
    } catch (error) {
      return json(res, error.status || 400, {
        error: error.message || 'Subscription creation failed',
        ...(error.subscription ? { subscription: error.subscription } : {})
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

      const priceAmount = payload.priceAmount == null || payload.priceAmount === '' ? null : Number(payload.priceAmount);
      if (priceAmount != null && (!Number.isFinite(priceAmount) || priceAmount < 0 || priceAmount > 100000000)) {
        return json(res, 400, { error: 'Invalid listing price' });
      }
      const currency = String(payload.currency || 'USD').trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(currency)) return json(res, 400, { error: 'Invalid currency code' });
      const imageUrls = Array.isArray(payload.imageUrls) ? payload.imageUrls.slice(0, 8).map(x => String(x || '').trim()).filter(x => /^https:\/\//i.test(x) && x.length <= 1500) : [];
      const lat = payload.latitude == null ? null : Number(payload.latitude);
      const lon = payload.longitude == null ? null : Number(payload.longitude);
      const coordinates = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { latitude: lat, longitude: lon } : null;
      const listing = {
        id: id('lst'), businessId: business.id, userId: user.id,
        serviceId: service.id, serviceName: service.name,
        title: String(payload.title || service.name).trim().slice(0, 180),
        description: String(payload.description || service.description || '').trim().slice(0, 5000),
        priceAmount: priceAmount && priceAmount > 0 ? priceAmount : null,
        currency, imageUrls, coordinates,
        status: 'active', sponsored: false, createdAt: new Date().toISOString()
      };

      await append('business_listings', listing);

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
