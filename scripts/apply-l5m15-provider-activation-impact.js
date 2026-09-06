'use strict';
const fs = require('fs');
const path = require('path');
const serverPath = path.join(__dirname, '..', 'backend', 'server.js');
const markerRequire = "const { providerActivationImpactRoute } = require('./routes/provider-activation-impact');";
const markerHandler = "  const handledProviderActivationImpact = providerActivationImpactRoute(req, res);\n\n  if (handledProviderActivationImpact !== false) {\n    return handledProviderActivationImpact;\n  }\n\n";
let src = fs.readFileSync(serverPath, 'utf8');
if (!src.includes(markerRequire)) {
  const anchor = "const { activationRoute } = require('./routes/provider-activation');";
  if (!src.includes(anchor)) throw new Error('provider activation require anchor missing');
  src = src.replace(anchor, anchor + "\n" + markerRequire);
}
if (!src.includes('const handledProviderActivationImpact = providerActivationImpactRoute(req, res);')) {
  const anchor = "  const handledProviderActivation = activationRoute(req, res);\n\n  if (handledProviderActivation !== false) {\n    return;\n  }\n\n";
  if (!src.includes(anchor)) throw new Error('provider activation handler anchor missing');
  src = src.replace(anchor, anchor + markerHandler);
}
fs.writeFileSync(serverPath, src);
console.log('L5-M.15 provider activation impact installed');
