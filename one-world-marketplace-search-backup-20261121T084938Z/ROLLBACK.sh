#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="${1:-$HOME/one-world}"
BACKUP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cp -p "$BACKUP_DIR/backend/routes/marketplace.js" "$ROOT/backend/routes/marketplace.js"
node --check "$ROOT/backend/routes/marketplace.js"
echo ONE_WORLD_MARKETPLACE_SEARCH_ROLLBACK_COMPLETED
