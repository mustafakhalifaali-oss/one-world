#!/data/data/com.termux/files/usr/bin/bash
set -eu
ROOT="${ONE_WORLD_ROOT:-$HOME/one-world}"
ARCHIVE="${1:-}"

if [ -z "$ARCHIVE" ] || [ ! -f "$ARCHIVE" ]; then
  echo "Usage: $0 /path/to/one-world-backup.tar.gz" >&2
  exit 2
fi

cd "$ROOT"
BACKUP="${ROOT}.pre-restore-$(date -u +%Y%m%dT%H%M%SZ).tar.gz"
tar --exclude='.git' --exclude='node_modules' --exclude='.env' --exclude='backend.log' --exclude='database/data/sessions.json' -czf "$BACKUP" .

tar -xzf "$ARCHIVE"
echo "RESTORED_FROM=$ARCHIVE"
echo "PRE_RESTORE_BACKUP=$BACKUP"
