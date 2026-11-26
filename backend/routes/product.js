const crypto = require('crypto');

const SCRYPT_KEYLEN = 64;
const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 5;
const LOGIN_RATE = new Map();
const PASSWORD_MAX_LENGTH = 128;

const { read, mutate, append, transaction, id } = require('../core/repository');
const { ONE_WORLD_SERVICES = [] } = require('../../app/data/services.js');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(JSON.stringify(data));
}

function legacyHash(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function scryptHash(value, salt = crypto.randomBytes(16)) {
  const derived = crypto.scryptSync(value, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: 256 * 1024 * 1024
  });
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return { ok: false, needsUpgrade: false };
  if (stored.startsWith('scrypt$')) {
    const [, saltHex, hashHex] = stored.split('$');
    if (!saltHex || !hashHex) return { ok: false, needsUpgrade: false };
    const salt = Buffer.from(saltHex, 'hex');
    const actual = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: 256 * 1024 * 1024 });
    const expected = Buffer.from(hashHex, 'hex');
    return { ok: expected.length === actual.length && crypto.timingSafeEqual(expected, actual), needsUpgrade: false };
  }
  if (/^[a-f0-9]{64}$/.test(stored)) {
    const actual = Buffer.from(legacyHash(password), 'hex');
    const expected = Buffer.from(stored, 'hex');
    return { ok: expected.length === actual.length && crypto.timingSafeEqual(expected, actual), needsUpgrade: true };
  }
  return { ok: false, needsUpgrade: false };
}

function token() {
  return crypto.randomBytes(32).toString('hex');
}

async function parseAuth(req) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return null;
  }

  const value = header.slice(7).trim();

  if (!value) {
    return null;
  }

  const sessions = await read('sessions', []);
  const now = Date.now();
  const validSessions = sessions.filter(session => {
    const created = Date.parse(session.createdAt || '');
    const expires = Date.parse(session.expiresAt || '');
    const expiry = Number.isFinite(expires)
      ? expires
      : (Number.isFinite(created) ? created + SESSION_TTL_MS : 0);
    return expiry > now;
  });

  if (validSessions.length !== sessions.length) {
    const nowForCleanup = Date.now();
    await mutate('sessions', current => current.filter(session => {
      const created = Date.parse(session.createdAt || '');
      const expires = Date.parse(session.expiresAt || '');
      const expiry = Number.isFinite(expires)
        ? expires
        : (Number.isFinite(created) ? created + SESSION_TTL_MS : 0);
      return expiry > nowForCleanup;
    }));
  }

  const session = validSessions.find(x => x.token === value);
  if (!session) return null;

  const user = (await read('users', [])).find(x => x.id === session.userId);
  return user || null;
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

function safeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    country: user.country || null,
    createdAt: user.createdAt
  };
}

function clientIp(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.socket?.remoteAddress || 'unknown';
}

function loginAllowed(key) {
  const now = Date.now();
  for (const [entryKey, record] of LOGIN_RATE.entries()) {
    if (now - record.startedAt >= LOGIN_WINDOW_MS) LOGIN_RATE.delete(entryKey);
  }
  const record = LOGIN_RATE.get(key);
  if (!record || now - record.startedAt >= LOGIN_WINDOW_MS) {
    LOGIN_RATE.set(key, { startedAt: now, failures: 0 });
    return true;
  }
  return record.failures < LOGIN_MAX_FAILURES;
}

function recordLoginFailure(key) {
  const now = Date.now();
  const record = LOGIN_RATE.get(key);
  if (!record || now - record.startedAt >= LOGIN_WINDOW_MS) {
    LOGIN_RATE.set(key, { startedAt: now, failures: 1 });
    return;
  }
  record.failures += 1;
}

function clearLoginFailures(key) {
  LOGIN_RATE.delete(key);
}

function validNewPassword(password) {
  return password.length >= 10
    && /[A-Z]/.test(password)
    && /[a-z]/.test(password)
    && /\d/.test(password);
}

async function productRoute(req, res) {
  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  const path = url.pathname;

  if (req.method === 'POST' && path === '/api/auth/register') {
    try {
      const payload = await body(req);

      const name = String(payload.name || '').trim();
      const email = String(payload.email || '').trim().toLowerCase();
      const password = String(payload.password || '');

      if (!name || !email || !validNewPassword(password)) {
        return json(res, 400, {
          error: 'name, email and password(min 10 chars with upper, lower and number) are required'
        });
      }

      const user = {
        id: id('usr'), name, email, passwordHash: scryptHash(password),
        country: payload.country || null, createdAt: new Date().toISOString()
      };
      const accessToken = token();
      const outcome = await transaction(['users', 'sessions'], async tx => {
        const users = await tx.read('users', []);
        if (users.some(x => x.email === email)) return { conflict: true };
        const sessions = await tx.read('sessions', []);
        const now = new Date();
        users.push(user);
        sessions.push({
          id: id('ses'), token: accessToken, userId: user.id,
          createdAt: now.toISOString(),
          expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString()
        });
        await tx.write('users', users);
        await tx.write('sessions', sessions);
        return { conflict: false };
      });
      if (outcome.conflict) return json(res, 409, { error: 'Email already registered' });

      return json(res, 201, { accessToken, user: safeUser(user) });
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Registration failed'
      });
    }
  }

  if (req.method === 'POST' && path === '/api/auth/login') {
    try {
      const payload = await body(req);

      const email = String(payload.email || '').trim().toLowerCase();
      const password = String(payload.password || '');
      const key = `${clientIp(req)}|${email}`;

      if (!loginAllowed(key)) {
        return json(res, 429, {
          error: 'Too many login attempts. Try again later.'
        });
      }

      const users = await read('users', []);
      const user = users.find(x => x.email === email);
      const verified = user ? verifyPassword(password, user.passwordHash) : { ok: false, needsUpgrade: false };

      if (!user || !verified.ok) {
        recordLoginFailure(key);
        return json(res, 401, {
          error: 'Invalid credentials'
        });
      }

      clearLoginFailures(key);

      if (verified.needsUpgrade) {
        const upgradedHash = scryptHash(password);
        await mutate('users', current => {
          const currentUser = current.find(x => x.id === user.id);
          if (currentUser) currentUser.passwordHash = upgradedHash;
          return current;
        });
        user.passwordHash = upgradedHash;
      }

      const accessToken = token();
      await append('sessions', {
        id: id('ses'),
        token: accessToken,
        userId: user.id,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString()
      });

      return json(res, 200, {
        accessToken,
        user: safeUser(user)
      });
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Login failed'
      });
    }
  }

  if (req.method === 'POST' && path === '/api/auth/logout') {
    const header = req.headers.authorization || '';
    const value = header.startsWith('Bearer ')
      ? header.slice(7).trim()
      : '';

    if (!value) {
      return json(res, 200, { loggedOut: true });
    }

    await mutate('sessions', sessions => sessions.filter(x => x.token !== value));

    return json(res, 200, {
      loggedOut: true
    });
  }

  if (req.method === 'GET' && path === '/api/me') {
    const user = await parseAuth(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    return json(res, 200, {
      user: safeUser(user)
    });
  }

  if (req.method === 'GET' && path === '/api/me/saved') {
    const user = await parseAuth(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    const saved = (await read('saved', [])).filter(x => x.userId === user.id);

    return json(res, 200, {
      count: saved.length,
      data: saved
    });
  }

  if (req.method === 'POST' && path === '/api/me/saved') {
    const user = await parseAuth(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    try {
      const payload = await body(req);
      const serviceId = String(payload.serviceId || '').trim();

      const service = ONE_WORLD_SERVICES.find(
        x => x && x.id === serviceId
      );

      if (!service) {
        return json(res, 404, {
          error: 'Service Not Found'
        });
      }

      const record = {
        id: id('sav'),
        userId: user.id,
        serviceId,
        createdAt: new Date().toISOString()
      };

      const outcome = await append(
        'saved',
        record,
        x => x.userId === user.id && x.serviceId === serviceId
      );
      if (!outcome.inserted) {
        return json(res, 200, { saved: true, serviceId });
      }

      return json(res, 201, record);
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Save failed'
      });
    }
  }

  if (req.method === 'GET' && path === '/api/me/notifications') {
    const user = await parseAuth(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    const notifications = (await read('notifications', []))
      .filter(x => x.userId === user.id);

    return json(res, 200, {
      count: notifications.length,
      data: notifications
    });
  }

  if (req.method === 'POST' && path === '/api/requests') {
    const user = await parseAuth(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    try {
      const payload = await body(req);
      const serviceId = String(payload.serviceId || '').trim();

      const service = ONE_WORLD_SERVICES.find(
        x => x && x.id === serviceId
      );

      if (!service) {
        return json(res, 404, {
          error: 'Service Not Found'
        });
      }

      const request = {
        id: id('req'),
        userId: user.id,
        serviceId,
        serviceName: service.name,
        status: 'pending',
        details: payload.details || {},
        createdAt: new Date().toISOString()
      };

      await append('requests', request);

      return json(res, 201, request);
    } catch (error) {
      return json(res, 400, {
        error: error.message || 'Request creation failed'
      });
    }
  }

  if (req.method === 'GET' && path === '/api/me/requests') {
    const user = await parseAuth(req);

    if (!user) {
      return json(res, 401, {
        error: 'Unauthorized'
      });
    }

    const requests = (await read('requests', []))
      .filter(x => x.userId === user.id);

    return json(res, 200, {
      count: requests.length,
      data: requests
    });
  }

  if (req.method === 'GET' && path === '/api/me/orders') {
    const user = await parseAuth(req);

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

module.exports = {
  productRoute
};
