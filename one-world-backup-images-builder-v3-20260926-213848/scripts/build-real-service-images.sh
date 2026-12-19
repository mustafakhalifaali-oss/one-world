#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
ROOT="$HOME/one-world"
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
node "$SCRIPT_DIR/build-real-service-images.js"
