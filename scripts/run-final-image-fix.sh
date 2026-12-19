#!/data/data/com.termux/files/usr/bin/bash
set -euo pipefail
cd "$HOME/one-world"

printf '\n=== APPLY FINAL V11 IMAGE FIX ===\n'
node scripts/fix-v11-images-final.mjs

printf '\n=== UNIT TESTS ===\n'
node --test scripts/test-v11-images-final.test.mjs

printf '\n=== RESTART BACKEND ===\n'
pkill -f "node backend/server.js" 2>/dev/null || true
nohup node backend/server.js > backend.log 2>&1 < /dev/null &
sleep 3

printf '\n=== SERVED IMAGE TEST ===\n'
node scripts/test-v11-images-final-http.mjs

printf '\n=== FINAL COUNTS ===\n'
printf 'SERVICES='; curl -fsS http://127.0.0.1:3000/api/services | node -e 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>{const x=JSON.parse(s); console.log(Array.isArray(x)?x.length:(x.services?.length??Object.keys(x.services||{}).length));});'
printf 'ASSETS='; find app/assets/service-images -maxdepth 1 -type f -name '*.svg' | wc -l
printf 'MANIFEST='; grep -o '"[^"]*": {' app/data/service-image-manifest.js | wc -l
printf '\n=== DONE ===\n'
