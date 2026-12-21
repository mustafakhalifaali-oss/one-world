require('./core/env');
const http = require('http');
const fs = require('fs');
const path = require('path');

require('../app/data/services.js');

const { compatibilityRoute } = require('./routes/compatibility-v3');
const { compatibilityRoute: compatibilityRouteV4 } = require('./routes/compatibility-v4');
const { healthRoute } = require('./routes/health');
const { matrixPlatformRoute } = require('./routes/matrix-platform'); // OWM_MATRIX_PLATFORM_ROUTE_WIRED
const { databaseRoute } = require('./routes/database');
const { servicesRoute } = require('./routes/services');
const { coreRoute } = require('./routes/core');
const { productRoute } = require('./routes/product');
const { experience2026Route } = require('./routes/experience-2026');
const { providerRoute } = require('./routes/provider');
const { businessRoute } = require('./routes/business');
const { paymentsRoute } = require('./routes/payments');
const { marketplaceRoute } = require('./routes/marketplace');
const { commerceRoute } = require('./routes/commerce');
const { monetizationRoute } = require('./routes/monetization');
const { travelRoute } = require('./routes/travel');
const { liveRoute } = require('./routes/live');
const { discoveryRoute } = require('./routes/discovery');
const { searchRoute, officialRoute } = require('./routes/search');
const { platformRoute } = require('./routes/platform');
const { imagesRoute } = require('./routes/images');
const { serviceActionsRoute } = require('./routes/service-actions');
const { providerStatusRoute } = require('./routes/provider-status');
const { coverageRoute: providerCoverageRoute } = require('./routes/provider-coverage');
const { providerExecutionRoute } = require('./routes/provider-execution');
const { activationRoute } = require('./routes/provider-activation');
const { providerActivationImpactRoute } = require('./routes/provider-activation-impact');
const { providerActivationWave2Route } = require('./routes/provider-activation-wave2');
const { providerCredentialReadinessRoute } = require('./routes/provider-credential-readiness');
const { priorityRoute } = require('./routes/provider-priority');
const { batchActivationRoute } = require('./routes/provider-batch-activation');
const { providerReadinessRoute } = require('./routes/provider-readiness');
const { activationWave1Route } = require('./routes/provider-activation-wave1');
const { providerDashboardRoute } = require('./routes/provider-dashboard');
const { readinessRoute } = require('./routes/readiness');
const { providerConnectivityRoute } = require('./routes/provider-connectivity');
const { contractsRoute } = require('./routes/contracts');
const { runtimeRoute } = require('./routes/service-runtime');
const { globalIntegrationsRoute } = require('./routes/global-integrations');
const { operationsCenterRoute } = require('./routes/operations-center');
const { v1Route } = require('./routes/v1');
const { v2CoreRoute } = require('./routes/v2-core');
const {
  requestId,
  rateLimit,
  applyProductionHeaders,
  sendRateLimited,
  installGracefulShutdown,
  installProcessErrorHandlers
} = require('./core/production');
const { assertPostgresCutoverSafe } = require('./core/postgres-cutover-gate');

const PORT = process.env.PORT || 3000;
assertPostgresCutoverSafe();
const APP_ROOT = path.join(__dirname, '..', 'app');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
};

function sendJSON(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(JSON.stringify(data));
}

function serveStatic(res, pathname) {
  let decoded;

  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return sendJSON(res, 400, { error: 'Bad Request' });
  }

  if (decoded.includes('..')) {
    return sendJSON(res, 403, { error: 'Forbidden' });
  }

  let filePath = path.join(APP_ROOT, decoded);

  if (decoded === '/') {
    filePath = path.join(APP_ROOT, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    return sendJSON(res, 404, { error: 'Not Found' });
  }

  if (fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Server Error');
    }

    const ext = path.extname(filePath).toLowerCase();

    const isServiceImage = decoded.startsWith('/assets/service-images/') && ext === '.svg';
    const isMutableAppAsset = ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json' || decoded === '/sw.js';
    const cacheControl = isServiceImage
      ? 'public, max-age=31536000, immutable'
      : isMutableAppAsset
        ? 'no-store'
        : 'no-cache';

    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': cacheControl
    });

    res.end(data);
  });
}

function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), microphone=(), camera=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
}

const server = http.createServer((req, res) => {
  // OWM_RUNTIME_HARDENING_V1: contain rejected async route handlers.
  const OWM_RUNTIME_HARDENING_V1 = (async () => {
  const id = requestId();
  const started = Date.now();
  applySecurityHeaders(res);
  applyProductionHeaders(res, id);
  res.setHeader('X-Request-ID', id);
  res.setHeader('X-API-Version', '1');
  res.setHeader('X-Contract-Version', '1.0.0');

  const requestUrlForGuard = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  const limited = rateLimit(req, requestUrlForGuard.pathname);
  if (!limited.allowed) {
    return sendRateLimited(res, limited.resetAt, id);
  }

  if (Number.isFinite(limited.remaining)) {
    res.setHeader('X-RateLimit-Remaining', String(limited.remaining));
  }

  req.setTimeout(15000, () => {
    if (!res.headersSent) {
      res.writeHead(408, { 'Content-Type': 'application/json; charset=utf-8', 'X-Request-ID': id });
      res.end(JSON.stringify({ error: 'Request Timeout', requestId: id }));
    }
    req.destroy();
  });

  const requestUrl = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  const handledMatrixPlatform = await matrixPlatformRoute(req, res);
  if (handledMatrixPlatform !== false) return handledMatrixPlatform;

  const handledCompatibility = await compatibilityRoute(req, res);
  if (handledCompatibility !== false) {
    return handledCompatibility;
  }
  const handledCompatibilityV4 = await compatibilityRouteV4(req, res);
  if (handledCompatibilityV4 !== false) return handledCompatibilityV4;

  const handledRuntime = runtimeRoute(req, res);
  if (handledRuntime !== false) {
    return handledRuntime;
  }

  const handledGlobalIntegrations = await globalIntegrationsRoute(req, res);
  if (handledGlobalIntegrations !== false) return handledGlobalIntegrations;

  const handledOperationsCenter = await operationsCenterRoute(req, res);
  if (handledOperationsCenter !== false) {
    return handledOperationsCenter;
  }

  const handledContracts = contractsRoute(req, res);
  if (handledContracts !== false) {
    return handledContracts;
  }

  const cleanRoutes = {
    '/account': '/account.html',
    '/money': '/money.html',
    '/provider': '/provider.html',
    '/workspace': '/workspace.html',
    '/compare': '/compare.html',
    '/subscriptions': '/money.html'
  };
  if (req.method === 'GET' && cleanRoutes[requestUrl.pathname]) {
    req.url = cleanRoutes[requestUrl.pathname] + (requestUrl.search || '');
  }

  const handledV2 = await v2CoreRoute(req, res);
  if (handledV2 !== false) {
    return handledV2;
  }

  const handledV1 = await v1Route(req, res);
  if (handledV1 !== false) {
    return handledV1;
  }

  const handledProduct = await productRoute(req, res);

  if (handledProduct !== false) {
    return;
  }

  const handledExperience2026 = await experience2026Route(req, res);
  if (handledExperience2026 !== false) return handledExperience2026;

  const handledProvider = await providerRoute(req, res);

  if (handledProvider !== false) {
    return;
  }

  const handledProviderStatus = await providerStatusRoute(req, res);

  if (handledProviderStatus !== false) {
    return;
  }

  const handledProviderCoverage = await providerCoverageRoute(req, res);

  if (handledProviderCoverage !== false) {
    return;
  }

  const handledProviderExecution = await providerExecutionRoute(req, res);

  if (handledProviderExecution !== false) {
    return;
  }

  const handledProviderActivation = activationRoute(req, res);

  if (handledProviderActivation !== false) {
    return;
  }

  const handledProviderActivationImpact = await providerActivationImpactRoute(req, res);

  if (handledProviderActivationImpact !== false) {
    return handledProviderActivationImpact;
  }

  const handledProviderBatchActivation = await batchActivationRoute(req, res);

  if (handledProviderBatchActivation !== false) {
    return;
  }

  const handledProviderPriority = priorityRoute(req, res);

  if (handledProviderPriority !== false) {
    return;
  }

  const handledProviderReadiness = providerReadinessRoute(req, res);

  if (handledProviderReadiness !== false) {
    return;
  }

  const handledActivationWave1 = await activationWave1Route(req, res);

  if (handledActivationWave1 !== false) {
    return handledActivationWave1;
  }

  const handledProviderActivationWave2 = await providerActivationWave2Route(req, res);

  if (handledProviderActivationWave2 !== false) {
    return handledProviderActivationWave2;
  }

  const handledProviderCredentialReadiness = await providerCredentialReadinessRoute(req, res);

  if (handledProviderCredentialReadiness !== false) {
    return handledProviderCredentialReadiness;
  }

  const handledProviderDashboard = await providerDashboardRoute(req, res);

  if (handledProviderDashboard !== false) {
    return handledProviderDashboard;
  }
  const handledProviderConnectivity = providerConnectivityRoute(req, res);
  if (handledProviderConnectivity !== false) {
    return;
  }


  const handledPayments = await paymentsRoute(req, res);
  if (handledPayments !== false) return handledPayments;

  const handledBusiness = await businessRoute(req, res);

  if (handledBusiness !== false) {
    return;
  }

  const handledMarketplace =
    await marketplaceRoute(req, res);

  if (handledMarketplace !== false) {
    return;
  }

  const handledCommerce =
    await commerceRoute(req, res);

  if (handledCommerce !== false) {
    return;
  }

  const handledMonetization =
    await monetizationRoute(req, res);

  if (handledMonetization !== false) {
    return;
  }

  const handledTravel =
    await travelRoute(req, res);

  if (handledTravel !== false) {
    return;
  }

  const handledLive = await liveRoute(req, res);

  if (handledLive !== false) {
    return;
  }

  const handledDiscovery = await discoveryRoute(req, res);

  if (handledDiscovery !== false) {
    return handledDiscovery;
  }

  const handledSearch = await searchRoute(req, res);

  if (handledSearch !== false) {
    return;
  }

  const handledOfficial = await officialRoute(req, res);

  if (handledOfficial !== false) {
    return;
  }

  const handledImages = await imagesRoute(req, res);

  if (handledImages !== false) {
    return;
  }

  const handledServiceActions = await serviceActionsRoute(req, res);

  if (handledServiceActions !== false) {
    return;
  }

  const handledReadiness = readinessRoute(req, res);
  if (handledReadiness !== false) {
    return handledReadiness;
  }

  if (req.method === 'GET' && requestUrl.pathname === '/api/owm-v2/config') {
    return sendJSON(res, 200, {
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ''
    });
  }

  if (req.method === 'GET' && requestUrl.pathname === '/api/health') {
    return healthRoute(req, res);
  }

  if (requestUrl.pathname === '/api/database/status') {
    return databaseRoute(req, res);
  }

const handledPlatform = platformRoute(
    req,
    res,
    requestUrl.pathname,
    requestUrl.searchParams
  );

  if (handledPlatform !== false) {
    return;
  }


  if (requestUrl.pathname.startsWith('/api/core/')) {
    return coreRoute(req, res);
  }

if (req.method === 'GET' && requestUrl.pathname === '/api/services') {
    return servicesRoute(req, res);
  }

  if (req.method === 'GET') {
    return serveStatic(res, requestUrl.pathname);
  }

  return sendJSON(res, 405, { error: 'Method Not Allowed' });
  })();

  Promise.resolve(OWM_RUNTIME_HARDENING_V1).catch((error) => {
    const requestIdHeader = res.getHeader('X-Request-ID') || null;
    const safeCode = error && typeof error.code === 'string' ? error.code : 'INTERNAL_ERROR';
    console.error(JSON.stringify({
      event: 'request_handler_error',
      requestId: requestIdHeader,
      code: safeCode,
      method: req.method || null,
      timestamp: new Date().toISOString()
    }));
    if (res.destroyed || res.writableEnded) return;
    if (res.headersSent) {
      res.destroy();
      return;
    }
    res.writeHead(500, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify({ error: 'Internal Server Error', requestId: requestIdHeader }));
  });
});

server.keepAliveTimeout = 5000;
server.headersTimeout = 10000;
server.requestTimeout = 15000;

installProcessErrorHandlers(console);
installGracefulShutdown(server, { logger: console });

// OWM_RUNTIME_HARDENING_V1: close the lazy PostgreSQL pool after HTTP shutdown.
const { close: closePostgresPool } = require('./core/postgres');
let postgresPoolClosePromise = null;
server.once('close', () => {
  if (postgresPoolClosePromise) return;
  postgresPoolClosePromise = Promise.resolve()
    .then(() => closePostgresPool())
    .then(() => {
      console.log(JSON.stringify({ event: 'postgres_pool_closed', timestamp: new Date().toISOString() }));
    })
    .catch((error) => {
      const safeCode = error && typeof error.code === 'string' ? error.code : 'POSTGRES_POOL_CLOSE_FAILED';
      console.error(JSON.stringify({ event: 'postgres_pool_close_error', code: safeCode, timestamp: new Date().toISOString() }));
      process.exitCode = 1;
    });
});

server.on('error', (error) => {
  const safeCode = error && typeof error.code === 'string' ? error.code : 'HTTP_SERVER_ERROR';
  console.error(JSON.stringify({ event: 'http_server_error', code: safeCode, timestamp: new Date().toISOString() }));
  process.exitCode = 1;
});

server.listen(PORT, () => {
  console.log(JSON.stringify({
    event: 'server_started',
    url: `http://127.0.0.1:${PORT}`,
    pid: process.pid,
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  }));
});
