#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${OW_ROOT:-$HOME/one-world}"
SRC="$(cd "$(dirname "$0")" && pwd)"
STAMP="$(date +%Y%m%d-%H%M%S)"
SNAP="$ROOT/recovery/wave10-career-execution-progress-$STAMP"
[ -d "$ROOT" ] || { echo "ERROR: project root not found: $ROOT"; exit 1; }
mkdir -p "$SNAP" "$ROOT/backend/runtime/work-economy/career-execution-progress"
cp "$ROOT/backend/runtime/work-economy/career-execution-progress/"*.js "$SNAP/" 2>/dev/null || true
cp "$SRC/ONE_WORLD_CAREER_EXECUTION_PROGRESS_REGISTRY_V1.json" "$ROOT/backend/runtime/work-economy/career-execution-progress/registry.json"
cp "$SRC/career-execution-progress-engine.js" "$ROOT/backend/runtime/work-economy/career-execution-progress/"
cp "$SRC/career-execution-progress-route.js" "$ROOT/backend/runtime/work-economy/career-execution-progress/"
node --check "$ROOT/backend/runtime/work-economy/career-execution-progress/career-execution-progress-engine.js"
echo "WAVE10_APPLICATION_STATE=APPLIED"
echo "ROOT=$ROOT"
echo "RECOVERY_SNAPSHOT=$SNAP"
echo "NOTE=Register the route in the server only after controlled integration checks."
