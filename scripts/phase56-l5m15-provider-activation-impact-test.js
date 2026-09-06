'use strict';
const fs = require('fs');
const path = require('path');
const { buildProviderImpactReport } = require('../backend/routes/provider-activation-impact');
const routePath = path.join(__dirname, '..', 'backend', 'routes', 'provider-activation-impact.js');
const serverPath = path.join(__dirname, '..', 'backend', 'server.js');
if (!fs.existsSync(routePath)) throw new Error('route missing');
const report = buildProviderImpactReport();
if (report.serviceCount !== 285) throw new Error(`expected 285 services, got ${report.serviceCount}`);
if (!Array.isArray(report.providers) || report.providers.length < 3) throw new Error('provider ranking too small');
if (!report.metricDefinition.includes('not financial ROI')) throw new Error('metric guard missing');
for (const row of report.providers) {
  if (!row.provider || !Number.isFinite(row.weightedImpact)) throw new Error('invalid provider row');
  if (!row.recommendedAction) throw new Error('missing recommendation');
  if (row.credentialEnv && row.credentialEnv.includes('KEY_') && row.credentialEnv.length < 5) throw new Error('unexpected credential field');
}
const src = fs.readFileSync(serverPath, 'utf8');
const requireCount = (src.match(/providerActivationImpactRoute/g) || []).length;
if (requireCount < 2) throw new Error('route not integrated');
console.log(JSON.stringify({
  status: 'PASS',
  l5m15: true,
  serviceCount: report.serviceCount,
  providerCount: report.providerCount,
  topProvider: report.providers[0]?.provider || null,
  topImpact: report.providers[0]?.weightedImpact || 0
}));
