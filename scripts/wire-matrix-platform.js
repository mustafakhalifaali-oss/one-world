'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const serverPath = path.join(root, 'backend', 'server.js');
const marker = 'OWM_MATRIX_PLATFORM_ROUTE_WIRED';
if (!fs.existsSync(serverPath)) throw new Error('backend/server.js was not found. No server file was changed.');
let source = fs.readFileSync(serverPath, 'utf8');
if (source.includes(marker)) {
  console.log('Matrix platform route is already wired into the server.');
  process.exit(0);
}
const importAnchor = "const { healthRoute } = require('./routes/health');";
const dispatchAnchor = `  const requestUrl = new URL(
    req.url,
    \`http://\${req.headers.host || '127.0.0.1'}\`
  );

  const handledCompatibility = await compatibilityRoute(req, res);`;
if (!source.includes(importAnchor) || !source.includes(dispatchAnchor)) {
  throw new Error('Server structure differs from the supported native Node route chain. No server file was changed.');
}
const backupDir = path.join(root, 'backups', `matrix-platform-wiring-${new Date().toISOString().replace(/[:.]/g, '-')}`);
fs.mkdirSync(backupDir, { recursive: true });
fs.copyFileSync(serverPath, path.join(backupDir, 'server.js'));
const backupHash = crypto.createHash('sha256').update(source).digest('hex');
source = source.replace(importAnchor, `${importAnchor}\nconst { matrixPlatformRoute } = require('./routes/matrix-platform'); // ${marker}`);
source = source.replace(dispatchAnchor, `  const requestUrl = new URL(
    req.url,
    \`http://\${req.headers.host || '127.0.0.1'}\`
  );

  const handledMatrixPlatform = await matrixPlatformRoute(req, res);
  if (handledMatrixPlatform !== false) return handledMatrixPlatform;

  const handledCompatibility = await compatibilityRoute(req, res);`);
fs.writeFileSync(serverPath, source, 'utf8');
console.log(`Matrix platform route mounted. Server backup: ${path.relative(root, path.join(backupDir, 'server.js'))}`);
console.log(`Original server SHA-256: ${backupHash}`);
