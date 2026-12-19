require('./core/env');
const http = require('http');
const fs = require('fs');
const path = require('path');

require('../app/data/services.js');

const { healthRoute } = require('./routes/health');
const { databaseRoute } = require('./routes/database');
const { servicesRoute } = require('./routes/services');
const { coreRoute } = require('./routes/core');
const { productRoute } = require('./routes/product');
const { providerRoute } = require('./routes/provider');
const { businessRoute } = require('./routes/business');
const { marketplaceRoute } = require('./routes/marketplace');
const { commerceRoute } = require('./routes/commerce');
const { monetizationRoute } = require('./routes/monetization');
const { paymentsRoute } = require('./routes/payments');
const { travelRoute } = require('./routes/travel');
const { liveRoute } = require('./routes/live');
const { discoveryRoute } = require('./routes/discovery');
const { searchRoute, officialRoute } = require('./routes/search');
const { platformRoute } = require('./routes/platform');
const { imagesRoute } = require('./routes/images');
const { serviceActionsRoute } = require('./routes/service-actions');
const { all285OperationalRoute } = require('./routes/all-285-operational');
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
const { financeRoute } = require('./routes/finance');
const { aiRoute } = require('./routes/ai');
const { supportRoute } = require('./routes/support');
const { runtimeRoute } = require('./routes/service-runtime');
const { v1Route } = require('./routes/v1');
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

    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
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

const server = http.createServer(async (req, res) => {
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

  res.setHeader('X-RateLimit-Remaining', String(limited.remaining));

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

  const handledRuntime = runtimeRoute(req, res);
  if (handledRuntime !== false) {
    return handledRuntime;
  }

  const handledContracts = contractsRoute(req, res);
  if (handledContracts !== false) {
    return handledContracts;
  }

  const handledV1 = await v1Route(req, res);
  if (handledV1 !== false) {
    return handledV1;
  }

  const handledProduct = await productRoute(req, res);

  if (handledProduct !== false) {
    return;
  }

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
  const handledProviderConnectivity = await providerConnectivityRoute(req, res);
  if (handledProviderConnectivity !== false) {
    return;
  }


  const handledFinance = await financeRoute(req, res);

  if (handledFinance !== false) {
    return;
  }

  const handledAi = await aiRoute(req, res);

  if (handledAi !== false) {
    return;
  }

  const handledSupport = await supportRoute(req, res);

  if (handledSupport !== false) {
    return;
  }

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

  const handledPayments = await paymentsRoute(req, res);

  if (handledPayments !== false) {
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

  const handledAll285Operational = await all285OperationalRoute(req, res);
  if (handledAll285Operational !== false) {
    return handledAll285Operational;
  }

  const handledServiceActions = await serviceActionsRoute(req, res);

  if (handledServiceActions !== false) {
    return;
  }

  const handledReadiness = readinessRoute(req, res);
  if (handledReadiness !== false) {
    return handledReadiness;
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
});

server.keepAliveTimeout = 5000;
server.headersTimeout = 10000;
server.requestTimeout = 15000;

installProcessErrorHandlers(console);
installGracefulShutdown(server, { logger: console });

server.listen(PORT, '0.0.0.0', () => {
  console.log(JSON.stringify({
    event: 'server_started',
    url: `http://127.0.0.1:${PORT}`,
    pid: process.pid,
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  }));
});
