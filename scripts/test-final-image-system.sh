#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
node --test scripts/test-service-images.test.mjs
if curl -fsS http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
  node scripts/test-service-images-http.mjs
else
  echo "IMAGE_HTTP_TEST=SKIPPED (backend is not running)"
fi
