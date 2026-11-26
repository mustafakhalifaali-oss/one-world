#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
PROJECT="${ONE_WORLD_HOME:-$HOME/one-world}"
cd "$PROJECT"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP=".recovery/work-economy-provider-wave3-$STAMP"
mkdir -p "$BACKUP"
[ -f app/data/services.js ] || { echo 'ERROR: app/data/services.js not found'; exit 1; }
[ -f backend/server.js ] || { echo 'ERROR: backend/server.js not found'; exit 1; }
mkdir -p backend/providers/work-economy app/data
cp -p backend/server.js "$BACKUP/server.js"
cp -p app/data/services.js "$BACKUP/services.js"
cp -p provider-runtime.js backend/providers/work-economy/provider-runtime-wave3.js
cp -p validate-wave3.js backend/providers/work-economy/validate-wave3.js
node backend/providers/work-economy/validate-wave3.js provider-capability-matrix-wave2.json
# Integration is intentionally guarded: route insertion is only performed when the server anchor is uniquely present.
node - <<'NODE'
const fs=require('fs'); const p='backend/server.js'; const s=fs.readFileSync(p,'utf8');
const importLine="const { route: workEconomyProviderWave3Route } = require('./providers/work-economy/provider-runtime-wave3');";
if(!s.includes(importLine)){
 const anchor="const http = require('http');";
 if(!s.includes(anchor)) throw new Error('SERVER_SAFE_ANCHOR_NOT_FOUND');
 fs.writeFileSync(p,s.replace(anchor,anchor+'\n'+importLine));
}
const s2=fs.readFileSync(p,'utf8');
const call="  const handledWorkEconomyProviderWave3 = await workEconomyProviderWave3Route(req, res);\n  if (handledWorkEconomyProviderWave3) return;";
if(!s2.includes('handledWorkEconomyProviderWave3')){
 const anchor='  // ROUTES';
 if(!s2.includes(anchor)) throw new Error('SERVER_ROUTE_ANCHOR_NOT_FOUND');
 fs.writeFileSync(p,s2.replace(anchor,call+'\n'+anchor));
}
NODE
node --check backend/providers/work-economy/provider-runtime-wave3.js
printf '%s\n' "APPLIED=YES" "RECOVERY=$BACKUP" "CAPABILITY=CAREER_OCCUPATION_SKILL_MATCHING" "VACANCY_SEARCH=NO" "TRANSACTIONAL=NO"
