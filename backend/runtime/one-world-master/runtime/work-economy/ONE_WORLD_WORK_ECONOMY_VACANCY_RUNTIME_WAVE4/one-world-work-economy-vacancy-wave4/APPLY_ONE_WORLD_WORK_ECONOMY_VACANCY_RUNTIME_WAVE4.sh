#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
PROJECT="${ONE_WORLD_HOME:-$HOME/one-world}"
cd "$PROJECT"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP=".recovery/work-economy-vacancy-wave4-$STAMP"
mkdir -p "$BACKUP" backend/runtime/work-economy-vacancy
cp -p backend/runtime/work-economy-vacancy/* "$BACKUP/" 2>/dev/null || true
cp -p "${ONE_WORLD_WAVE4_SOURCE:-/mnt/data/workwave4/one-world-work-economy-vacancy-wave4/vacancy-providers.js}" backend/runtime/work-economy-vacancy/vacancy-providers.js
cp -p "${ONE_WORLD_WAVE4_SOURCE_DIR:-/mnt/data/workwave4/one-world-work-economy-vacancy-wave4}/vacancy-runtime-route.js" backend/runtime/work-economy-vacancy/vacancy-runtime-route.js
node backend/runtime/work-economy-vacancy/vacancy-runtime-route.js --help >/dev/null 2>&1 || true
node "${ONE_WORLD_WAVE4_SOURCE_DIR:-/mnt/data/workwave4/one-world-work-economy-vacancy-wave4}/validate-wave4.js"
printf 'APPLICATION_RECORD=GENERATED\nBACKUP=%s\n' "$BACKUP" > backend/runtime/work-economy-vacancy/APPLICATION_RECORD.txt
printf 'APPLY_STATUS=APPLIED\nBACKUP=%s\n' "$BACKUP"
