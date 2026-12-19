const { read, write, id } = require('../core/repository');
const { currentUser } = require('../core/auth');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache'
  });

  res.end(JSON.stringify(data));
}

function body(req) {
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

async function coreRoute(req, res) {
  const requestUrl = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  const parts = requestUrl.pathname.split('/').filter(Boolean);
  const resource = parts[2];
  const itemId = parts[3];

  const allowed = new Set([
    'users',
    'providers',
    'requests',
    'orders',
    'saved',
    'notifications'
  ]);

  if (!allowed.has(resource)) {
    return json(res, 404, { error: 'Resource Not Found' });
  }

  // Production boundary: core resources are private application data.
  // Explicit public catalog routes (/api/services, /api/search, etc.) stay outside this route.
  const user = await currentUser(req);
  if (!user) {
    return json(res, 401, { error: 'Unauthorized' });
  }

  const collection = await read(resource, []);

  if (resource === 'users') {
    if (itemId && itemId !== user.id) {
      return json(res, 403, { error: 'Forbidden' });
    }
    if (!itemId) {
      return json(res, 200, { resource, count: 1, data: [user] });
    }
  }

  if (req.method === 'GET' && !itemId) {
    return json(res, 200, {
      resource,
      count: collection.length,
      data: collection
    });
  }

  if (req.method === 'GET' && itemId) {
    const item = collection.find(x => x.id === itemId);

    if (!item) {
      return json(res, 404, { error: 'Item Not Found' });
    }

    return json(res, 200, item);
  }

  if (req.method === 'POST') {
    try {
      const payload = await body(req);

      const record = {
        id: id(resource.slice(0, 3)),
        createdAt: new Date().toISOString(),
        ...payload
      };

      collection.push(record);
      await write(resource, collection);

      return json(res, 201, record);
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Invalid Request'
      });
    }
  }

  if (req.method === 'DELETE' && itemId) {
    const next = collection.filter(x => x.id !== itemId);

    if (next.length === collection.length) {
      return json(res, 404, { error: 'Item Not Found' });
    }

    await write(resource, next);

    return json(res, 200, {
      deleted: itemId
    });
  }

  return json(res, 405, { error: 'Method Not Allowed' });
}

module.exports = {
  coreRoute
};
