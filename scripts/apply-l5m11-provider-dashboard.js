'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const serverPath = path.join(root, 'backend', 'server.js');
const sourcePath = path.join(root, 'backend', 'routes', 'provider-dashboard.js');
if (!fs.existsSync(sourcePath)) throw new Error('L5-M.11 route missing');
let source = fs.readFileSync(serverPath, 'utf8');
const requireLine = "const { providerDashboardRoute } = require('./routes/provider-dashboard');";
if (!source.includes(requireLine)) {
  const marker = "const { providerReadinessRoute } = require('./routes/provider-readiness');";
  if (!source.includes(marker)) throw new Error('server insertion marker missing: provider readiness');
  source = source.replace(marker, `${marker}\n${requireLine}`);
}
if (!source.includes('handledProviderDashboard')) {
  const marker = "  const handledProviderReadiness = providerReadinessRoute(req, res);\n\n  if (handledProviderReadiness !== false) {\n    return;\n  }";
  if (!source.includes(marker)) throw new Error('server insertion marker missing: provider readiness block');
  const block = `${marker}\n\n  const handledProviderDashboard = await providerDashboardRoute(req, res);\n\n  if (handledProviderDashboard !== false) {\n    return handledProviderDashboard;\n  }`;
  source = source.replace(marker, block);
}
fs.writeFileSync(serverPath, source);
console.log('L5-M.11 provider dashboard installed');
