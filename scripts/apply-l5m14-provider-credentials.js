'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const serverPath = path.join(root, 'backend', 'server.js');
const routePath = path.join(root, 'backend', 'routes', 'provider-credential-readiness.js');
if (!fs.existsSync(routePath)) throw new Error('L5-M.14 route missing');
let s = fs.readFileSync(serverPath, 'utf8');
const req = "const { providerCredentialReadinessRoute } = require('./routes/provider-credential-readiness');";
if (!s.includes(req)) {
  const markers = [
    "const { providerActivationWave2Route } = require('./routes/provider-activation-wave2');",
    "const { readinessRoute } = require('./routes/provider-readiness');",
    "const { activationRoute } = require('./routes/provider-activation');"
  ];
  const marker = markers.find(m => s.includes(m));
  if (!marker) throw new Error('server provider-route require marker missing');
  s = s.replace(marker, marker + '\n' + req);
}
if (!s.includes('handledProviderCredentialReadiness')) {
  const markers = [
    "  const handledProviderActivationWave2 = await providerActivationWave2Route(req, res);\n\n  if (handledProviderActivationWave2 !== false) {\n    return handledProviderActivationWave2;\n  }",
    "  const handledReadiness = readinessRoute(req, res);\n  if (handledReadiness !== false) {\n    return handledReadiness;\n  }"
  ];
  const marker = markers.find(m => s.includes(m));
  if (!marker) throw new Error('server provider-route handler marker missing');
  const hook = "\n\n  const handledProviderCredentialReadiness = await providerCredentialReadinessRoute(req, res);\n\n  if (handledProviderCredentialReadiness !== false) {\n    return handledProviderCredentialReadiness;\n  }";
  s = s.replace(marker, marker + hook);
}
fs.writeFileSync(serverPath, s);
console.log('L5-M.14 provider credential readiness installed');
