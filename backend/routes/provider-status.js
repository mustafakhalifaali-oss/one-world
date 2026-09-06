const { allProviderStatus } = require('../providers/provider-status');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function providerStatusRoute(req, res) {
  if (req.method !== 'GET') return false;

  const url = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  if (url.pathname !== '/api/providers/status') return false;

  const providers = allProviderStatus();

  return json(res, 200, {
    environment: process.env.NODE_ENV || 'development',
    providers,
    productionReady: providers.every(p => p.enabled && p.blockers.length === 0)
  });
}

module.exports = { providerStatusRoute };
