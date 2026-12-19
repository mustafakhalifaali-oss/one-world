const http = require('http');
const fs = require('fs');
const path = require('path');

require('../app/data/services.js');

const { healthRoute } = require('./routes/health');
const { servicesRoute } = require('./routes/services');
const { coreRoute } = require('./routes/core');
const { platformRoute } = require('./routes/platform');

const PORT = process.env.PORT || 3000;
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

const server = http.createServer((req, res) => {
  const requestUrl = new URL(
    req.url,
    `http://${req.headers.host || '127.0.0.1'}`
  );

  if (req.method === 'GET' && requestUrl.pathname === '/api/health') {
    return healthRoute(req, res);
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

server.listen(PORT, () => {
  console.log(`One World Technologies running on http://127.0.0.1:${PORT}`);
});
