#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
BACKUP_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
ROOT="${OWM_ROOT:-$HOME/one-world}"
TARGET="$ROOT/backend/routes/core.js"
EXPECTED_PATCHED="$(awk -F= '$1=="patched_sha256" {print $2}' "$BACKUP_DIR/MANIFEST.txt")"
ORIGINAL="$BACKUP_DIR/originals/backend/routes/core.js"
[ -f "$TARGET" ] || { echo 'ROLLBACK_ABORTED=TARGET_MISSING'; exit 1; }
[ -f "$ORIGINAL" ] || { echo 'ROLLBACK_ABORTED=BACKUP_MISSING'; exit 1; }
CURRENT="$(sha256sum "$TARGET" | awk '{print $1}')"
[ "$CURRENT" = "$EXPECTED_PATCHED" ] || { echo "ROLLBACK_ABORTED=TARGET_CHANGED:$CURRENT"; exit 1; }
cp -p "$ORIGINAL" "$TARGET.rollback.$$"
mv -f "$TARGET.rollback.$$" "$TARGET"
echo 'OWM_CORE_AUTHZ_ROLLBACK_OK'
echo "RESTORED=$TARGET"
