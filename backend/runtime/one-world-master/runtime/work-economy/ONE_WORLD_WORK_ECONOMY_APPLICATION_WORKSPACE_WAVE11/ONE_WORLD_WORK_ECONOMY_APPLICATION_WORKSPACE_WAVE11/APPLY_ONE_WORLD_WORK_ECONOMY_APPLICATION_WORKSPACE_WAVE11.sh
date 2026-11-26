#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${OW_ROOT:-$HOME/one-world}";SRC="$(cd "$(dirname "$0")"&&pwd)";STAMP="$(date +%Y%m%d-%H%M%S)";SNAP="$ROOT/recovery/wave11-application-workspace-$STAMP"
[ -d "$ROOT" ] || { echo "ERROR: project root not found: $ROOT";exit 1; }
mkdir -p "$SNAP" "$ROOT/backend/runtime/work-economy/application-workspace"
cp "$ROOT/backend/runtime/work-economy/application-workspace/"*.js "$SNAP/" 2>/dev/null || true
cp "$SRC/ONE_WORLD_APPLICATION_WORKSPACE_REGISTRY_V1.json" "$ROOT/backend/runtime/work-economy/application-workspace/registry.json"
cp "$SRC/application-workspace-engine.js" "$ROOT/backend/runtime/work-economy/application-workspace/"
cp "$SRC/application-workspace-route.js" "$ROOT/backend/runtime/work-economy/application-workspace/"
node --check "$ROOT/backend/runtime/work-economy/application-workspace/application-workspace-engine.js"
echo "WAVE11_APPLICATION_STATE=APPLIED";echo "ROOT=$ROOT";echo "RECOVERY_SNAPSHOT=$SNAP";echo "NOTE=Register route in server only after controlled integration checks."
