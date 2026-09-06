'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const serverPath = path.join(root, 'backend', 'server.js');
const routePath = path.join(root, 'backend', 'routes', 'provider-activation-wave2.js');
if (!fs.existsSync(routePath)) throw new Error('L5-M.13 route missing');
let s = fs.readFileSync(serverPath, 'utf8');
const req = "const { providerActivationWave2Route } = require('./routes/provider-activation-wave2');";
if (!s.includes(req)) {
  const markers = [
    "const { activationRoute } = require('./routes/provider-activation');",
    "const { activationWave1Route } = require('./routes/provider-activation-wave1');"
  ];
  const marker = markers.find(m => s.includes(m));
  if (!marker) throw new Error('server provider activation require marker missing');
  s = s.replace(marker, marker + '\n' + req);
}
if (!s.includes('handledProviderActivationWave2')) {
  const hookA = "  const handledActivationWave1 = await activationWave1Route(req, res);\n\n  if (handledActivationWave1 !== false) {\n    return handledActivationWave1;\n  }";
  const hookB = "  const handledReadiness = readinessRoute(req, res);\n  if (handledReadiness !== false) {\n    return handledReadiness;\n  }";
  const marker = s.includes(hookA) ? hookA : (s.includes(hookB) ? hookB : null);
  if (!marker) throw new Error('server handler insertion marker missing');
  const hook = "\n\n  const handledProviderActivationWave2 = await providerActivationWave2Route(req, res);\n\n  if (handledProviderActivationWave2 !== false) {\n    return handledProviderActivationWave2;\n  }";
  s = s.replace(marker, marker + hook);
}
fs.writeFileSync(serverPath, s);
console.log('L5-M.13 provider activation wave 2 installed');
