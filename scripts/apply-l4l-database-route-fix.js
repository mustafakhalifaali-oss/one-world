const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const serverPath = path.join(root, 'backend', 'server.js');
const text = fs.readFileSync(serverPath, 'utf8');

const requireNeedle = "const { providerStatusRoute } = require('./routes/provider-status');";
const requireLine = "const { databaseRoute } = require('./routes/database');";
const routeMarker = '  const handledProduct = await productRoute(req, res);';
const routeBlock = [
  '  const handledDatabase = databaseRoute(req, res);',
  '',
  '  if (handledDatabase !== false) {',
  '    return handledDatabase;',
  '  }',
  '',
].join('\n');

let next = text;
let changed = false;

if (!next.includes(requireLine)) {
  if (!next.includes(requireNeedle)) {
    throw new Error('Cannot find provider-status route import marker in backend/server.js');
  }
  next = next.replace(requireNeedle, requireNeedle + '\n' + requireLine);
  changed = true;
}

if (!next.includes('const handledDatabase = databaseRoute(req, res);')) {
  if (!next.includes(routeMarker)) {
    throw new Error('Cannot find product route marker in backend/server.js');
  }
  next = next.replace(routeMarker, routeBlock + routeMarker);
  changed = true;
}

if (changed) {
  fs.writeFileSync(serverPath, next);
  console.log('PASS: L4-L database route mounted');
} else {
  console.log('PASS: L4-L database route already mounted');
}
