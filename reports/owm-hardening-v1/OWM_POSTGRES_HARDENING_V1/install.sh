#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail
ROOT="${1:-$HOME/one-world}"
ROOT="$(cd "$ROOT" && pwd)"
BUNDLE="$(cd "$(dirname "$0")" && pwd)"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
REPORT="$ROOT/reports/postgres-hardening-v1-$STAMP"
BACKUP="$REPORT/backup"
mkdir -p "$BACKUP" "$ROOT/reports"

declare -A PROTECTED=(
  ["app/data/services.js"]="fae267d91d7e9a3eaca305f7fe160d54e1ed2bc331082691e8f188153cf20800"
  ["app/js/service-options-v2.js"]="6a80f70794c00059bb071571233c19653e73b5442f5a39a77676cf2065214010"
  ["app/js/service-options-v3-l6.js"]="41877289dcb5b5f99f7b150e8f43e4c07c4662ec206c6a2735bef9d749c6ea23"
  ["app/data/service-index-v5.json"]="238322a5bd1906a0b0d34f6c97cb764633ca9753f1045cb43c60903fc36198e7"
)

hash_file() { sha256sum "$1" | awk '{print $1}'; }
for rel in "${!PROTECTED[@]}"; do
  test -f "$ROOT/$rel" || { echo "STOP: protected file missing: $rel"; exit 20; }
  actual="$(hash_file "$ROOT/$rel")"
  [[ "$actual" == "${PROTECTED[$rel]}" ]] || { echo "STOP: protected hash mismatch: $rel"; exit 21; }
done

targets=(
  backend/core/repository.js
  backend/core/postgres.js
  backend/core/postgres-cutover-gate.js
)
for rel in "${targets[@]}"; do
  test -f "$ROOT/$rel" || { echo "STOP: target missing: $rel"; exit 22; }
  mkdir -p "$BACKUP/$(dirname "$rel")"
  cp -p "$ROOT/$rel" "$BACKUP/$rel"
done

for rel in "${targets[@]}"; do
  install -D -m 0644 "$BUNDLE/patch/$rel" "$ROOT/$rel"
done
install -D -m 0644 "$BUNDLE/patch/database/migrations/20261115_001_repository_v2.sql" \
  "$ROOT/database/migrations/20261115_001_repository_v2.sql"

if command -v node >/dev/null 2>&1; then
  node --check "$ROOT/backend/core/repository.js"
  node --check "$ROOT/backend/core/postgres.js"
  node --check "$ROOT/backend/core/postgres-cutover-gate.js"
else
  echo "STOP: node is required for syntax validation"; exit 23
fi

for rel in "${!PROTECTED[@]}"; do
  actual="$(hash_file "$ROOT/$rel")"
  [[ "$actual" == "${PROTECTED[$rel]}" ]] || { echo "STOP: protected file changed: $rel"; exit 24; }
done

{
  echo "PATCH=OWM_POSTGRES_HARDENING_V1"
  echo "UTC=$STAMP"
  echo "BACKUP=$BACKUP"
  echo "NODE_SYNTAX=PASS"
  echo "PROTECTED_CATALOG_HASHES=PASS"
  echo "DATABASE_DRIVER=UNCHANGED"
  echo "MIGRATIONS_EXECUTED=NO"
  echo "JSON_TO_POSTGRES_TRANSFER=NOT_PERFORMED"
  echo "CUTOVER_APPROVAL=NOT_SET"
  echo "FILES_CHANGED:"
  printf '%s\n' "${targets[@]}" "database/migrations/20261115_001_repository_v2.sql"
} | tee "$REPORT/INSTALL-REPORT.txt"

echo "INSTALL_RESULT=PATCH_APPLIED_WITH_DATABASE_STEPS_SKIPPED"
echo "REPORT=$REPORT/INSTALL-REPORT.txt"
