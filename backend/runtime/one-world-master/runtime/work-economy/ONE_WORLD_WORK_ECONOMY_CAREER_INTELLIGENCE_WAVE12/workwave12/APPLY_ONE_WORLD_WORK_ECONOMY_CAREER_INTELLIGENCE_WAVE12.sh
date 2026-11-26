#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${OW_ROOT:-$HOME/one-world}"
[ -d "$ROOT" ] || { echo "ERROR: project root not found: $ROOT"; exit 1; }
mkdir -p "$ROOT/backend/runtime/work-economy/career-intelligence"
cp intelligence-engine.js "$ROOT/backend/runtime/work-economy/career-intelligence/"
cp intelligence-route.js "$ROOT/backend/runtime/work-economy/career-intelligence/"
node "$ROOT/backend/runtime/work-economy/career-intelligence/intelligence-engine.js" >/dev/null
printf '%s\n' "WAVE12_APPLIED=$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$ROOT/backend/runtime/work-economy/career-intelligence/APPLICATION_RECORD.txt"
echo "WAVE12_APPLY=PASS"
