const { read, write, transaction, id } = require('../core/repository');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache'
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

async function providerRoute(req, res) {
  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  const path = url.pathname;
  const user = await auth(req);

  if (req.method === 'POST' && path === '/api/providers') {
    if (!user) {
      return json(res, 401, { error: 'Unauthorized' });
    }

    try {
      const payload = await body(req);
      const providers = await read('providers', []);

      const existing = providers.find(x => x.userId === user.id);

      if (existing) {
        return json(res, 409, {
          error: 'Provider profile already exists',
          provider: existing
        });
      }

      const provider = {
        id: id('pro'),
        userId: user.id,
        name: String(payload.name || user.name).trim(),
        businessName: String(payload.businessName || '').trim(),
        category: String(payload.category || '').trim(),
        country: String(payload.country || '').trim(),
        description: String(payload.description || '').trim(),
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      providers.push(provider);
      await write('providers', providers);

      return json(res, 201, provider);
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Provider creation failed'
      });
    }
  }

  if (req.method === 'GET' && path === '/api/providers/me') {
    if (!user) {
      return json(res, 401, { error: 'Unauthorized' });
    }

    const provider = (await read('providers', []))
      .find(x => x.userId === user.id);

    if (!provider) {
      return json(res, 404, {
        error: 'Provider profile not found'
      });
    }

    return json(res, 200, provider);
  }

  if (req.method === 'GET' && path === '/api/providers') {
    const providers = (await read('providers', []))
      .filter(x => x.status !== 'suspended');

    return json(res, 200, {
      count: providers.length,
      data: providers
    });
  }

  if (req.method === 'POST' && path === '/api/providers/requests') {
    if (!user) {
      return json(res, 401, { error: 'Unauthorized' });
    }

    const provider = (await read('providers', []))
      .find(x => x.userId === user.id);

    if (!provider) {
      return json(res, 404, {
        error: 'Provider profile not found'
      });
    }

    const requests = (await read('requests', []))
      .filter(x => x.status === 'pending');

    return json(res, 200, {
      providerId: provider.id,
      count: requests.length,
      data: requests
    });
  }

  if (req.method === 'POST' && path.startsWith('/api/providers/requests/')) {
    if (!user) {
      return json(res, 401, { error: 'Unauthorized' });
    }

    const provider = (await read('providers', []))
      .find(x => x.userId === user.id);

    if (!provider) {
      return json(res, 404, {
        error: 'Provider profile not found'
      });
    }

    const requestId = path.split('/').pop();
    const outcome = await transaction(['requests', 'orders'], async tx => {
      const requests = await tx.read('requests', []);
      const request = requests.find(x => x.id === requestId);

      if (!request) return { status: 404, body: { error: 'Request Not Found' } };
      if (request.status !== 'pending') {
        return { status: 409, body: { error: 'Request is no longer pending', status: request.status } };
      }

      const orders = await tx.read('orders', []);
      // Prevent a second order if two accept attempts race or the request was replayed.
      const existingOrder = orders.find(x => x.requestId === request.id);
      if (existingOrder) return { status: 409, body: { error: 'An order already exists for this request', order: existingOrder } };

      const acceptedAt = new Date().toISOString();
      request.providerId = provider.id;
      request.providerUserId = user.id;
      request.status = 'accepted';
      request.acceptedAt = acceptedAt;

      const order = {
        id: id('ord'), requestId: request.id, userId: request.userId,
        providerId: provider.id, serviceId: request.serviceId,
        serviceName: request.serviceName, status: 'accepted', createdAt: acceptedAt
      };
      orders.push(order);
      await tx.write('requests', requests);
      await tx.write('orders', orders);
      return { status: 201, body: { request, order } };
    });
    return json(res, outcome.status, outcome.body);
  }

  if (
    req.method === 'PATCH' &&
    path.startsWith('/api/providers/orders/')
  ) {
    if (!user) {
      return json(res, 401, { error: 'Unauthorized' });
    }

    const provider = (await read('providers', []))
      .find(x => x.userId === user.id);

    if (!provider) {
      return json(res, 404, {
        error: 'Provider profile not found'
      });
    }

    const orderId = path.split('/').pop();
    const orders = await read('orders', []);
    const order = orders.find(x => x.id === orderId);

    if (!order) {
      return json(res, 404, {
        error: 'Order Not Found'
      });
    }

    if (order.providerId !== provider.id) {
      return json(res, 403, {
        error: 'Forbidden'
      });
    }

    try {
      const payload = await body(req);
      const nextStatus = String(payload.status || '');

      const allowedTransitions = {
        accepted: ['in_progress', 'cancelled'],
        in_progress: ['completed', 'cancelled'],
        completed: [],
        cancelled: []
      };

      if (!allowedTransitions[order.status]?.includes(nextStatus)) {
        return json(res, 409, {
          error: 'Invalid order status transition',
          currentStatus: order.status,
          requestedStatus: nextStatus
        });
      }

      const outcome = await transaction(['orders', 'requests'], async tx => {
        const currentOrders = await tx.read('orders', []);
        const currentOrder = currentOrders.find(x => x.id === orderId);
        if (!currentOrder) return { status: 404, body: { error: 'Order Not Found' } };
        if (currentOrder.providerId !== provider.id) return { status: 403, body: { error: 'Forbidden' } };
        if (!allowedTransitions[currentOrder.status]?.includes(nextStatus)) {
          return { status: 409, body: { error: 'Invalid order status transition', currentStatus: currentOrder.status, requestedStatus: nextStatus } };
        }
        const now = new Date().toISOString();
        currentOrder.status = nextStatus;
        currentOrder.updatedAt = now;
        const currentRequests = await tx.read('requests', []);
        const linkedRequest = currentRequests.find(x => x.id === currentOrder.requestId);
        if (linkedRequest) {
          linkedRequest.status = nextStatus;
          linkedRequest.updatedAt = now;
          await tx.write('requests', currentRequests);
        }
        await tx.write('orders', currentOrders);
        return { status: 200, body: currentOrder };
      });
      return json(res, outcome.status, outcome.body);
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Order update failed'
      });
    }
  }

  return false;
}

module.exports = {
  providerRoute
};
