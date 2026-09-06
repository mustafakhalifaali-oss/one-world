const { getReadiness } = require('../core/production');

function readinessRoute(req, res) {
  if (req.method !== 'GET' || req.url.split('?')[0] !== '/api/readiness') return false;

  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(getReadiness()));
  return true;
}

module.exports = { readinessRoute };
