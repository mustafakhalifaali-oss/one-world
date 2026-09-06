'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const serverPath = path.join(root, 'backend', 'server.js');
let source = fs.readFileSync(serverPath, 'utf8');

const requireLine = "const { providerConnectivityRoute } = require('./routes/provider-connectivity');";
const callBlock = `\n  const handledProviderConnectivity = providerConnectivityRoute(req, res);\n  if (handledProviderConnectivity !== false) {\n    return;\n  }\n`;

if (!source.includes(requireLine)) {
  const marker = "const { readinessRoute } = require('./routes/readiness');";
  if (!source.includes(marker)) throw new Error('server insertion marker missing: readiness route');
  source = source.replace(marker, `${marker}\n${requireLine}`);
}

if (!source.includes('handledProviderConnectivity')) {
  const marker = "  const handledProviderReadiness = providerReadinessRoute(req, res);\n\n  if (handledProviderReadiness !== false) {\n    return;\n  }";
  if (!source.includes(marker)) throw new Error('server insertion marker missing: provider readiness block');
  source = source.replace(marker, `${marker}${callBlock}`);
}

fs.writeFileSync(serverPath, source);
console.log('L5-M.10 provider connectivity route installed');
