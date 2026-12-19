'use strict';

const fs = require('fs');
const path = require('path');

const root = process.cwd();
const routePath = path.join(root, 'backend/routes/matrix-platform.js');
const pagePath = path.join(root, 'app/platform/index.html');

function readRequired(file, label) {
  if (!fs.existsSync(file)) throw new Error(`${label} not found: ${path.relative(root, file)}`);
  return fs.readFileSync(file, 'utf8');
}

function writeIfChanged(file, before, after) {
  if (before !== after) fs.writeFileSync(file, after, 'utf8');
}

let route = readRequired(routePath, 'OWM platform API router');
const routeImport = "const globalEcosystemRoute = require('../platform/matrix/global-ecosystem/route');";
const routeMarker = 'OWM_GLOBAL_ECOSYSTEM_ROUTE_V1';
if (!route.includes(routeImport)) {
  const anchor = "const integrations = require('../platform/matrix/integrations');";
  if (!route.includes(anchor)) throw new Error('Could not find the existing integrations import in matrix-platform.js; no router source was overwritten.');
  route = route.replace(anchor, `${anchor}\n${routeImport} // ${routeMarker}`);
}
if (!route.includes(routeMarker)) route = route.replace(routeImport, `${routeImport} // ${routeMarker}`);
if (!route.includes('globalEcosystemRoute(req, res)')) {
  const anchor = "  if (!path.startsWith('/api/platform/')) return false;";
  if (!route.includes(anchor)) throw new Error('Could not find the safe API-router dispatch point; no router source was overwritten.');
  route = route.replace(anchor, `${anchor}\n  // ${routeMarker}\n  const globalEcosystemHandled = await globalEcosystemRoute(req, res);\n  if (globalEcosystemHandled !== false) return globalEcosystemHandled;`);
}
writeIfChanged(routePath, fs.readFileSync(routePath, 'utf8'), route);

let page = readRequired(pagePath, 'Active OWM platform homepage');
if (!page.includes('/platform/global-platform.css')) {
  const link = '  <link rel="stylesheet" href="/platform/global-platform.css?v=20261209.3">';
  if (!page.includes('</head>')) throw new Error('Could not find </head> in active platform homepage.');
  page = page.replace('</head>', `${link}\n</head>`);
}
if (!page.includes('/platform/global-platform.js')) {
  const script = '  <script src="/platform/global-platform.js?v=20261209.3" defer></script>';
  if (!page.includes('</body>')) throw new Error('Could not find </body> in active platform homepage.');
  page = page.replace('</body>', `${script}\n</body>`);
}
writeIfChanged(pagePath, fs.readFileSync(pagePath, 'utf8'), page);

console.log('OWM_GLOBAL_PLATFORM_INTEGRATION=APPLIED');
console.log('EXISTING_HOMEPAGE_AND_ROUTER=PATCHED_IN_PLACE');
