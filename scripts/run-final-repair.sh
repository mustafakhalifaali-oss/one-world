#!/data/data/com.termux/files/usr/bin/sh
set -eu
cd "$HOME/one-world"

echo '=== 1. BUILD MODERN LOCAL VISUALS ==='
node scripts/build-v11-modern-visuals.mjs

echo '=== 2. REPAIR RUNTIME SAFELY ==='
node scripts/repair-runtime-final.mjs

echo '=== 3. UNIT TESTS ==='
node --test scripts/test-runtime-final.test.mjs

echo '=== 4. START BACKEND (same nohup method) ==='
pkill -f "node backend/server.js" 2>/dev/null || true
node --check backend/server.js
node --check backend/core/production.js
nohup node backend/server.js > backend.log 2>&1 < /dev/null &
PID=$!
echo "PID=$PID"
sleep 3
if ! curl -fsS --max-time 5 http://127.0.0.1:3000/api/health >/dev/null; then
  echo 'START_FAILED'
  tail -n 160 backend.log || true
  exit 1
fi
echo 'HEALTH=200'

echo '=== 5. REAL HTTP IMAGE TEST ==='
node scripts/test-static-http.mjs

echo '=== FINAL ==='
echo 'ONE_WORLD_RUNTIME=PASS'
echo 'ONE_WORLD_IMAGES_285=PASS'
