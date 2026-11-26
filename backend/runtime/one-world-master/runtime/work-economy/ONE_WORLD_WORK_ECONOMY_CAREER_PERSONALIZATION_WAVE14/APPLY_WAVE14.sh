#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${OW_ROOT:-$HOME/one-world}";SRC="$(cd "$(dirname "$0")"&&pwd)";STAMP="$(date +%Y%m%d-%H%M%S)";SNAP="$ROOT/recovery/wave14-career-personalization-$STAMP"
[ -d "$ROOT" ]||{ echo "ERROR_PROJECT_NOT_FOUND";exit 1;};mkdir -p "$SNAP" "$ROOT/backend/runtime/work-economy/career-personalization"
cp "$ROOT/backend/runtime/work-economy/career-personalization/"*.js "$SNAP/" 2>/dev/null||true
cp "$SRC/registry.json" "$ROOT/backend/runtime/work-economy/career-personalization/"
cp "$SRC/career-personalization-engine.js" "$ROOT/backend/runtime/work-economy/career-personalization/"
cp "$SRC/career-personalization-route.js" "$ROOT/backend/runtime/work-economy/career-personalization/"
node --check "$ROOT/backend/runtime/work-economy/career-personalization/career-personalization-engine.js"
echo "WAVE14_APPLICATION_STATE=APPLIED";echo "ROOT=$ROOT";echo "RECOVERY=$SNAP"
