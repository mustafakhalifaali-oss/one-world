#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
PROJECT="${ONE_WORLD_HOME:-$HOME/one-world}"
cd "$PROJECT"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP=".recovery/work-economy-wave9-$STAMP"
mkdir -p "$BACKUP"
mkdir -p backend/runtime/work-economy
cp -p app/data/services.js "$BACKUP/services.js" 2>/dev/null || true
cp -p backend/server.js "$BACKUP/server.js" 2>/dev/null || true
cp -p outcome-engine.js backend/runtime/work-economy/outcome-engine.js
cp -p outcome-route.js backend/runtime/work-economy/outcome-route.js
node backend/runtime/work-economy/validate-wave9.js
node -e "const {ONE_WORLD_SERVICES}=require('./app/data/services'); if(ONE_WORLD_SERVICES.length!==285) process.exit(1); console.log('CANONICAL_285=PASS')"
printf '%s\n' "APPLIED_WAVE9=PASS" "BACKUP=$BACKUP" "APPLICATION_RECORD=$(date -Iseconds)" > backend/runtime/work-economy/WAVE9_APPLICATION_RECORD.txt
