#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${ONE_WORLD_ROOT:-$HOME/one-world}"
[ -d "$ROOT" ] || { echo "ERROR: project not found: $ROOT"; exit 1; }
STAMP=$(date +%Y%m%d_%H%M%S)
SNAP="$ROOT/.one-world-recovery/wave13-$STAMP"
mkdir -p "$SNAP" "$ROOT/backend/runtime/work-economy/career-intelligence-feedback"
cp -f "$ROOT/backend/routes/work-economy-runtime-route.js" "$SNAP/" 2>/dev/null || true
cp -f career-intelligence-feedback-loop.js career-intelligence-feedback-route.js "$ROOT/backend/runtime/work-economy/career-intelligence-feedback/"
cp -f ONE_WORLD_CAREER_INTELLIGENCE_FEEDBACK_LOOP_REGISTRY_V1.json "$ROOT/backend/runtime/work-economy/career-intelligence-feedback/"
node validate-wave13.js
cat > "$ROOT/backend/runtime/work-economy/career-intelligence-feedback/APPLICATION_RECORD.json" <<REC
{"artifact":"ONE_WORLD_CAREER_INTELLIGENCE_FEEDBACK_LOOP","version":"V1","status":"APPLIED","appliedAt":"$(date -Iseconds)","root":"$ROOT","recoverySnapshot":"$SNAP"}
REC
echo "WAVE13_APPLY=PASS"
echo "RECOVERY=$SNAP"
