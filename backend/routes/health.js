const { getHealth } = require('../core/health');

function healthRoute(req, res) {
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8'
  });

  res.end(JSON.stringify(getHealth()));
}

module.exports = { healthRoute };
