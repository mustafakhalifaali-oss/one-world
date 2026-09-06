'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const serverPath = path.join(root, 'backend', 'server.js');
const routePath = path.join(root, 'backend', 'routes', 'provider-activation-wave1.js');
if (!fs.existsSync(routePath)) throw new Error('L5-M.12 route missing');
let s = fs.readFileSync(serverPath, 'utf8');
const req = "const { activationWave1Route } = require('./routes/provider-activation-wave1');";
if (!s.includes(req)) {
  const marker = "const { providerReadinessRoute } = require('./routes/provider-readiness');";
  if (!s.includes(marker)) throw new Error('server insertion marker missing');
  s = s.replace(marker, marker + '\n' + req);
}
if (!s.includes('handledActivationWave1')) {
  const marker = "  const handledProviderReadiness = providerReadinessRoute(req, res);\n\n  if (handledProviderReadiness !== false) {\n    return;\n  }";
  if (!s.includes(marker)) throw new Error('route insertion marker missing');
  s = s.replace(marker, marker + "\n\n  const handledActivationWave1 = await activationWave1Route(req, res);\n\n  if (handledActivationWave1 !== false) {\n    return handledActivationWave1;\n  }");
}
fs.writeFileSync(serverPath, s);
console.log('L5-M.12 provider activation wave 1 installed');
