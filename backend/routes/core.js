'use strict';

const { read, mutate } = require('../core/repository');
const { currentUser } = require('../core/auth');

const ALLOWED_RESOURCES = new Set([
  'users',
  'providers',
  'requests',
  'orders',
  'saved',
  'notifications'
]);

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function body(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;

    req.on('data', chunk => {
      if (settled) return;
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buffer.length;
      if (size > 1024 * 1024) {
        settled = true;
        const error = new Error('Payload too large');
        error.status = 413;
        reject(error);
        if (typeof req.destroy === 'function') req.destroy();
        return;
      }
      chunks.push(buffer);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        const error = new Error('Invalid JSON');
        error.status = 400;
        reject(error);
      }
    });

    req.on('error', error => {
      if (settled) return;
      settled = true;
      reject(error);
    });
  });
}

function safeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    country: user.country || null,
    createdAt: user.createdAt
  };
}

async function ownershipContext(user) {
  const [providers, businesses] = await Promise.all([
    read('providers', []),
    read('businesses', [])
  ]);

  return {
    providerIds: new Set(
      providers
        .filter(row => row && row.userId === user.id && row.id != null)
        .map(row => String(row.id))
    ),
    businessIds: new Set(
      businesses
        .filter(row => row && row.userId === user.id && row.id != null)
        .map(row => String(row.id))
    )
  };
}

function canReadRecord(resource, row, user, context) {
  if (!row || typeof row !== 'object') return false;

  switch (resource) {
    case 'users':
      return row.id === user.id;
    case 'providers':
    case 'saved':
    case 'notifications':
      return row.userId === user.id;
    case 'requests':
      return row.userId === user.id || row.providerUserId === user.id ||
        (row.providerId != null && context.providerIds.has(String(row.providerId)));
    case 'orders':
      return row.userId === user.id ||
        (row.providerId != null && context.providerIds.has(String(row.providerId))) ||
        (row.businessId != null && context.businessIds.has(String(row.businessId)));
    default:
      return false;
  }
}

async function coreRoute(req, res) {
  const requestUrl = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );
  const parts = requestUrl.pathname.split('/').filter(Boolean);

  if (
    parts.length < 3 ||
    parts.length > 4 ||
    parts[0] !== 'api' ||
    parts[1] !== 'core'
  ) {
    return json(res, 404, { error: 'Resource Not Found' });
  }

  const resource = parts[2];
  const itemId = parts.length === 4 ? parts[3] : null;

  if (!ALLOWED_RESOURCES.has(resource) || (itemId !== null && !itemId)) {
    return json(res, 404, { error: 'Resource Not Found' });
  }

  const user = await currentUser(req);
  if (!user || !user.id) {
    return json(res, 401, { error: 'Unauthorized' });
  }

  // User records are identity data: expose only a deliberately safe projection.
  // Creation/deletion belongs to the dedicated registration/account workflows.
  if (resource === 'users') {
    if (req.method !== 'GET') {
      return json(res, 405, { error: 'Method Not Allowed' });
    }
    if (itemId && itemId !== String(user.id)) {
      return json(res, 404, { error: 'Item Not Found' });
    }
    const safe = safeUser(user);
    return json(res, 200, itemId ? safe : {
      resource,
      count: 1,
      data: [safe]
    });
  }

  if (req.method === 'GET') {
    const collection = await read(resource, []);
    const context = (resource === 'orders' || resource === 'requests')
      ? await ownershipContext(user)
      : { providerIds: new Set(), businessIds: new Set() };

    if (itemId) {
      const item = collection.find(row => row && String(row.id) === itemId);
      if (!item || !canReadRecord(resource, item, user, context)) {
        // Use 404 for both absent and non-owned records to reduce ID enumeration.
        return json(res, 404, { error: 'Item Not Found' });
      }
      return json(res, 200, item);
    }

    const visible = collection.filter(row =>
      canReadRecord(resource, row, user, context)
    );
    return json(res, 200, {
      resource,
      count: visible.length,
      data: visible
    });
  }

  // Resource creation must use its domain route so that service validation,
  // workflow state, identity, and pricing rules cannot be bypassed here.
  if (req.method === 'POST') {
    return json(res, 405, { error: 'Method Not Allowed' });
  }

  // Only user-owned saved items and notifications may be removed through this
  // generic endpoint. Orders, requests, provider profiles, and accounts have
  // explicit lifecycle workflows and are not hard-deleted here.
  if (req.method === 'DELETE' && itemId &&
      (resource === 'saved' || resource === 'notifications')) {
    let deleted = false;
    await mutate(resource, rows => {
      const index = rows.findIndex(row =>
        row && String(row.id) === itemId && row.userId === user.id
      );
      if (index < 0) return rows;
      rows.splice(index, 1);
      deleted = true;
      return rows;
    }, []);

    if (!deleted) {
      return json(res, 404, { error: 'Item Not Found' });
    }
    return json(res, 200, { deleted: itemId });
  }

  return json(res, 405, { error: 'Method Not Allowed' });
}

module.exports = { coreRoute };
