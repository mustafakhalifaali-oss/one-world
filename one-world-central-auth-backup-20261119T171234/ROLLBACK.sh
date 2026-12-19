#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
BACKUP_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$BACKUP_DIR/.." && pwd)"
check() {
  local rel="$1" expected="$2" actual
  actual="$(sha256sum "$ROOT/$rel" | awk '{print $1}')"
  [ "$actual" = "$expected" ] || { echo "ROLLBACK_ABORTED: SOURCE_CHANGED=$rel; NO_FILES_WRITTEN" >&2; exit 2; }
}
check "backend/routes/provider.js" "cc3e00a92c1abc98bda6f24ea1ba02066161fbbf47e6e985e9cf2cc50253ffb4"
check "backend/routes/finance.js" "8c5464c16dbf5a28d16477a7ba2c4a18f94707f1ddbbcf6b9cbceade2ae190c7"
check "backend/routes/travel.js" "805b320e507a4779d706d7eebb53f2edf9d16631589e79e0f1fd5d7b75a62fea"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
for f in provider.js finance.js travel.js; do
  cp "$BACKUP_DIR/originals/backend/routes/$f" "$TMP/$f.restore"
  mv "$TMP/$f.restore" "$ROOT/backend/routes/$f"
done
echo "OWM_CENTRAL_AUTH_ROLLBACK_OK"
