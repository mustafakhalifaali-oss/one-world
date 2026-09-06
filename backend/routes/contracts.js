const { getContracts } = require('../api/contracts');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function contractsRoute(req, res) {
  if (req.method !== 'GET') return false;
  const pathname = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`).pathname;
  if (pathname !== '/api/contracts' && pathname !== '/api/v1/contracts') return false;
  return json(res, 200, getContracts());
}

module.exports = { contractsRoute };
