#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="$HOME/one-world"
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
node "$SCRIPT_DIR/verify-real-service-images.js"
