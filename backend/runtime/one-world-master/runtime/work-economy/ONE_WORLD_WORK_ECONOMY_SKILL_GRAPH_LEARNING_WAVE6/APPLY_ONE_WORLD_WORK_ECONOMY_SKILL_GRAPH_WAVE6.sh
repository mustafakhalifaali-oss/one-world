#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${OW_ROOT:-$HOME/one-world}"
SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
[ -d "$ROOT" ] || { echo "ERROR: project root not found: $ROOT"; exit 1; }
SNAP="$ROOT/.one-world-recovery/wave6-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$SNAP" "$ROOT/backend/runtime/work-economy-skill-graph"
cp -a "$ROOT/backend/runtime/work-economy-skill-graph" "$SNAP/runtime-before" 2>/dev/null || true
cp "$SRC_DIR/skill-graph-engine.js" "$ROOT/backend/runtime/work-economy-skill-graph/"
cp "$SRC_DIR/skill-graph-route.js" "$ROOT/backend/runtime/work-economy-skill-graph/"
node "$SRC_DIR/validate-wave6.js"
node --check "$ROOT/backend/runtime/work-economy-skill-graph/skill-graph-engine.js"
node --check "$ROOT/backend/runtime/work-economy-skill-graph/skill-graph-route.js"
printf 'WAVE6_APPLICATION=APPLIED\nDATE=%s\nROOT=%s\n' "$(date -Is)" "$ROOT" > "$ROOT/.one-world-wave6-application-record"
echo "WAVE6_APPLY=PASS"
