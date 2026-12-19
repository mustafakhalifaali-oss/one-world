#!/usr/bin/env bash
set -Eeuo pipefail
BACKUP_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd -- "$BACKUP_DIR/.." && pwd)"
TARGET="$ROOT/backend/routes/business.js"
SOURCE="$BACKUP_DIR/backend/routes/business.js"
EXPECTED_AFTER="072f745b02c2ec8135f03a0986f8754c286562743ad7c9e713f3be01597e0b48"
EXPECTED_BEFORE="76767aaa8a2bffb5ed3a2042285995b2cc13b1dd434abf0dae53bd7b95eea3f3"
hash_file() { sha256sum "$1" | awk '{print $1}'; }
[[ -f "$TARGET" && -f "$SOURCE" ]] || { echo "ROLLBACK_SOURCE_MISSING"; exit 2; }
ACTUAL="$(hash_file "$TARGET")"
[[ "$ACTUAL" == "$EXPECTED_AFTER" ]] || { echo "SOURCE_CHANGED=$TARGET"; echo "ROLLBACK_NOT_APPLIED"; exit 20; }
[[ "$(hash_file "$SOURCE")" == "$EXPECTED_BEFORE" ]] || { echo "BACKUP_HASH_MISMATCH"; exit 21; }
TMP="$TARGET.rollback.$$"
cp -p "$SOURCE" "$TMP"
mv -f "$TMP" "$TARGET"
echo "OWM_BUSINESS_AUTH_ROLLBACK_OK"
