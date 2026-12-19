#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
ROOT="${ONE_WORLD_ROOT:-$HOME/one-world}"

printf '%s\n' '=== One World Matrix V5 Safe Recovery + Visual Isolation ==='
printf 'ROOT=%s\n' "$ROOT"
printf '%s\n' 'This operation snapshots catalog files before any change.'
printf '%s\n' 'It never deletes app/data or service-option files.'
printf '%s\n' ''

node "$SCRIPT_DIR/one-world-v5.js" --root "$ROOT" --apply

printf '%s\n' ''
printf '%s\n' '=== Package self-tests ==='
node "$SCRIPT_DIR/one-world-v5.test.js"

printf '%s\n' ''
printf '%s\n' '=== Final root verification ==='
node "$SCRIPT_DIR/one-world-v5.js" --root "$ROOT" --verify-only

printf '%s\n' ''
printf '%s\n' 'DONE.'
printf '%s\n' 'Restart the existing backend normally after reviewing the V5 report. Do not run any older V1/V3/V4 image patch again.'
