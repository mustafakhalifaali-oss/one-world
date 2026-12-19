const { searchFlights } = require('../providers/serpapi');
const { read, write, id } = require('../core/repository');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });

  res.end(JSON.stringify(data));
}

async function getUser(req) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return null;
  }

  const token = header.slice(7).trim();

  const session = (await read('sessions', []))
    .find(x => x.token === token);

  if (!session) return null;

  return (await read('users', []))
    .find(x => x.id === session.userId) || null;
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

function normalizeSearch(payload) {
  const origin = String(
    payload.origin || ''
  ).trim().toUpperCase();

  const destination = String(
    payload.destination || ''
  ).trim().toUpperCase();

  const departureDate = String(
    payload.departureDate || ''
  ).trim();

  const returnDate = String(
    payload.returnDate || ''
  ).trim();

  const passengers =
    Math.max(
      Number(payload.passengers || 1),
      1
    );

  const cabinClass =
    ['economy', 'premium_economy', 'business', 'first']
      .includes(payload.cabinClass)
      ? payload.cabinClass
      : 'economy';

  const slices = [
    {
      origin,
      destination,
      departure_date: departureDate
    }
  ];

  if (returnDate) {
    slices.push({
      origin: destination,
      destination: origin,
      departure_date: returnDate
    });
  }

  return {
    cabin_class: cabinClass,
    slices,
    passengers: Array.from(
      { length: passengers },
      () => ({ type: 'adult' })
    )
  };
}

async function travelRoute(req, res) {
  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  if (
    req.method === 'POST' &&
    url.pathname === '/api/travel/flights/search'
  ) {
    try {
      const payload = await body(req);

      const normalized = normalizeSearch(payload);

      if (
        !normalized.slices[0].origin ||
        !normalized.slices[0].destination ||
        !normalized.slices[0].departure_date
      ) {
        return json(res, 400, {
          error:
            'origin, destination and departureDate are required'
        });
      }

      const result =
        await searchFlights(normalized);

      return json(res, 200, {
        query: payload,
        provider: result.provider,
        enabled: result.enabled,
                        count: result.results.length,
        error: result.error || null,
        offers: result.results
      });
    } catch (error) {
      return json(res, 502, {
        error: 'Flight provider request failed',
        message: error.message
      });
    }
  }

  if (
    req.method === 'POST' &&
    url.pathname === '/api/travel/flights/select'
  ) {
    const user = await getUser(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    try {
      const payload = await body(req);

      if (!payload.offerId) {
        return json(res, 400, {
          error: 'offerId is required'
        });
      }

      const orders = await read('orders', []);

      const order = {
        id: id('flight'),
        userId: user.id,
        type: 'flight_discovery',
        provider: 'serpapi_google_flights',
        providerOfferId: payload.offerId,
        bookingUrl: payload.bookingUrl || null,
        status: 'partner_booking',
        paymentStatus: 'external',
        fulfillmentStatus: 'external',
        currency: payload.currency || 'USD',
        amount: Number(payload.amount || 0),
        details: payload.details || {},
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
        error: error.message || 'Flight selection failed'
      });
    }
  }

  return false;
}

module.exports = { travelRoute };
