'use strict';

const { databaseInfo } = require('../core/database');
const { ping } = require('../core/postgres');

async function databaseRoute(req, res) {
  if (req.method !== 'GET' || req.url.split('?')[0] !== '/api/database/status') return false;

  const info = databaseInfo();
  let runtimeReady = info.driver === 'json';
  let connectionTested = false;
  let reason = info.reason || null;

  if (info.driver === 'postgres' && info.configured && info.driverAvailable) {
    try {
      runtimeReady = await ping();
      connectionTested = true;
      reason = runtimeReady ? null : 'POSTGRES_PING_FAILED';
    } catch (error) {
      runtimeReady = false;
      connectionTested = true;
      reason = error && typeof error.code === 'string'
        ? error.code
        : 'POSTGRES_CONNECTION_FAILED';
    }
  }

  const status = runtimeReady ? 200 : 503;
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify({
    database: {
      driver: info.driver,
      mode: info.mode,
      productionGrade: info.productionGrade,
      configured: info.configured,
      driverAvailable: info.driverAvailable,
      connectionTested,
      runtimeReady,
      reason
    }
  }));
  return true;
}

module.exports = { databaseRoute };
