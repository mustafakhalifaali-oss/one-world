const crypto = require('crypto');
const net = require('net');

const startedAt = Date.now();
const windows = new Map();

const DEFAULT_RATE_WINDOW_MS = 60 * 1000;
const DEFAULT_RATE_MAX = 120;
const AUTH_RATE_MAX = 20;
const MAX_BODY_BYTES = 1024 * 1024;

function requestId() {
  return crypto.randomBytes(12).toString('hex');
}

function rateConfig(pathname) {
  const path = String(pathname || '');
  const isAuthOperation =
    /^\/api\/auth\/(?:login|register|logout)$/.test(path) ||
    /^\/api\/core\/(?:users|sessions)(?:\/|$)/.test(path);

  return {
    windowMs: DEFAULT_RATE_WINDOW_MS,
    max: isAuthOperation ? AUTH_RATE_MAX : DEFAULT_RATE_MAX,
    bucket: isAuthOperation ? 'auth' : 'api'
  };
}

function clientKey(req) {
  // Never trust client-supplied X-Forwarded-For by default: direct clients
  // can forge it and obtain a fresh rate-limit identity on every request.
  // Enable TRUST_PROXY=1 only when this server is reachable exclusively
  // through a reverse proxy that overwrites the forwarding header.
  if (process.env.TRUST_PROXY === '1') {
    const forwarded = String(req.headers['x-forwarded-for'] || '')
      .split(',')[0]
      .trim();
    if (forwarded && net.isIP(forwarded)) return forwarded;
  }

  const remote = req.socket && req.socket.remoteAddress;
  return remote && net.isIP(remote) ? remote : 'unknown';
}

function rateLimit(req, pathname) {
  // Static web assets are not API operations and must never consume the
  // API rate-limit budget. The service catalog may load hundreds of SVGs.
  const path = String(pathname || '');
  if (!path.startsWith('/api/')) {
    return {
      allowed: true,
      remaining: null,
      resetAt: 0,
      skipped: true
    };
  }

  const now = Date.now();
  const { windowMs, max, bucket } = rateConfig(path);
  const key = `${clientKey(req)}|${bucket}`;
  let entry = windows.get(key);

  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs };
    windows.set(key, entry);
  }

  entry.count += 1;

  // Bound memory use even under high-cardinality client traffic.
  if (windows.size > 5000) {
    for (const [k, v] of windows) {
      if (v.resetAt <= now) windows.delete(k);
    }
    if (windows.size > 10000) {
      const excess = windows.size - 10000;
      let removed = 0;
      for (const k of windows.keys()) {
        windows.delete(k);
        if (++removed >= excess) break;
      }
    }
  }

  return {
    allowed: entry.count <= max,
    remaining: Math.max(0, max - entry.count),
    resetAt: entry.resetAt
  };
}

function applyProductionHeaders(res, id) {
  res.setHeader('X-Request-ID', id);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), microphone=(), camera=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Cache-Control', 'no-store');
}

function sendRateLimited(res, resetAt, id) {
  res.writeHead(429, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Request-ID': id,
    'Retry-After': String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)))
  });
  res.end(JSON.stringify({
    error: 'Too Many Requests',
    requestId: id
  }));
}

function getReadiness() {
  return {
    status: 'ready',
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    node: process.version,
    environment: process.env.NODE_ENV || 'development',
    pid: process.pid,
    timestamp: new Date().toISOString()
  };
}

function installGracefulShutdown(server, { drainMs = 10000, logger = console } = {}) {
  let shuttingDown = false;

  const shutdown = signal => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.log(JSON.stringify({ event: 'shutdown_start', signal, timestamp: new Date().toISOString() }));

    server.close(() => {
      logger.log(JSON.stringify({ event: 'shutdown_complete', signal, timestamp: new Date().toISOString() }));
      process.exit(0);
    });

    setTimeout(() => {
      logger.error(JSON.stringify({ event: 'shutdown_forced', signal, timestamp: new Date().toISOString() }));
      process.exit(1);
    }, drainMs).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

function installProcessErrorHandlers(logger = console) {
  process.on('uncaughtException', error => {
    logger.error(JSON.stringify({
      event: 'uncaught_exception',
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString()
    }));
  });

  process.on('unhandledRejection', reason => {
    logger.error(JSON.stringify({
      event: 'unhandled_rejection',
      message: reason instanceof Error ? reason.message : String(reason),
      timestamp: new Date().toISOString()
    }));
  });
}

function maxBodyBytes() {
  return MAX_BODY_BYTES;
}

module.exports = {
  requestId,
  rateLimit,
  applyProductionHeaders,
  sendRateLimited,
  getReadiness,
  installGracefulShutdown,
  installProcessErrorHandlers,
  maxBodyBytes
};
