#!/data/data/com.termux/files/usr/bin/bash
set -eu
ROOT="${ONE_WORLD_ROOT:-$HOME/one-world}"
BACKUP_DIR="${ONE_WORLD_BACKUP_DIR:-$HOME/one-world-backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TARGET="$BACKUP_DIR/one-world-$STAMP.tar.gz"

mkdir -p "$BACKUP_DIR"
cd "$ROOT"

tar \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='.env' \
  --exclude='backend.log' \
  --exclude='database/data/sessions.json' \
  --exclude='.recovery' \
  -czf "$TARGET" .

sha256sum "$TARGET" > "$TARGET.sha256"
echo "BACKUP=$TARGET"
echo "CHECKSUM=$TARGET.sha256"
