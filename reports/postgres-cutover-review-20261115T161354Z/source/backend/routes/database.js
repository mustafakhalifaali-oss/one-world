const { databaseInfo } = require('../core/database');

function databaseRoute(req, res) {
  if (req.method !== 'GET' || req.url.split('?')[0] !== '/api/database/status') return false;

  const info = databaseInfo();
  res.writeHead(info.runtimeReady ? 200 : 503, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify({
    database: {
      driver: info.driver,
      mode: info.mode,
      productionGrade: info.productionGrade,
      configured: info.configured,
      runtimeReady: info.runtimeReady,
      reason: info.reason || null
    }
  }));
  return true;
}

module.exports = { databaseRoute };
