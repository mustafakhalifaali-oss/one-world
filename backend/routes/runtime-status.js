'use strict';

const os = require('os');
const { allProviderStatus } = require('../providers/provider-status');

function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function runtimeStatusRoute(req, res) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (url.pathname !== '/api/runtime/status') return false;

  let providers = {};
  try { providers = allProviderStatus(); } catch (_) {}

  return json(res, 200, {
    status: 'ok',
    process: {
      uptimeSeconds: Math.floor(process.uptime()),
      memory: process.memoryUsage(),
      pid: process.pid,
      node: process.version
    },
    host: {
      platform: os.platform(),
      arch: os.arch()
    },
    providers
  });
}

module.exports = { runtimeStatusRoute };
