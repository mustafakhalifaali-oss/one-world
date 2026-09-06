#!/data/data/com.termux/files/usr/bin/bash
set -e
ROOT="$PWD"
SRC="/sdcard/Download/one-world-l4h-education-health-official-patch"
mkdir -p "$ROOT/backend/providers" "$ROOT/backend/routes" "$ROOT/app/data" "$ROOT/scripts"
cp "$SRC/backend/providers/openlibrary.js" "$ROOT/backend/providers/openlibrary.js"
cp "$SRC/backend/providers/who-emergencies.js" "$ROOT/backend/providers/who-emergencies.js"
cp "$SRC/backend/routes/service-actions.js" "$ROOT/backend/routes/service-actions.js"
cp "$SRC/app/data/launch-capabilities.json" "$ROOT/app/data/launch-capabilities.json"
cp "$SRC/scripts/phase-l4h-provider-gate.js" "$ROOT/scripts/phase-l4h-provider-gate.js"
cp "$SRC/L4H_EDUCATION_HEALTH_OFFICIAL.md" "$ROOT/L4H_EDUCATION_HEALTH_OFFICIAL.md"
node "$ROOT/scripts/phase-l4h-provider-gate.js"
