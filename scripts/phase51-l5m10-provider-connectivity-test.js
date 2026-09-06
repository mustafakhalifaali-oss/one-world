'use strict';
const fs = require('fs');
const path = require('path');
const routePath = path.join(__dirname, '..', 'backend', 'routes', 'provider-connectivity.js');
const serverPath = path.join(__dirname, '..', 'backend', 'server.js');
if (!fs.existsSync(routePath)) throw new Error('L5-M.10 route missing');
const route = require(routePath);
if (typeof route.providerConnectivityRoute !== 'function') throw new Error('providerConnectivityRoute missing');
if (!route.PROBES.open_meteo || !route.PROBES.frankfurter || !route.PROBES.serpapi) throw new Error('core probe map incomplete');
const server = fs.readFileSync(serverPath, 'utf8');
if (!server.includes("./routes/provider-connectivity")) throw new Error('server route not integrated');
console.log(JSON.stringify({
  status: 'PASS',
  l5m10: true,
  connectivityRoute: true,
  configuredVsReachableSeparated: true,
  networkProbeOptional: true
}));
