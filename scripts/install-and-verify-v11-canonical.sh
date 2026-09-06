#!/data/data/com.termux/files/usr/bin/bash
set -e
cd "$(dirname "$0")/.."
cp app/index.html app/index.html.pre-v11-canonical.bak 2>/dev/null || true
pkill -f "node backend/server.js" 2>/dev/null || true
nohup node backend/server.js > backend.log 2>&1 < /dev/null &
sleep 2
node scripts/phase37-v11-stable-285-runtime-test.js
