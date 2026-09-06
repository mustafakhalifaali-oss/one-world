#!/data/data/com.termux/files/usr/bin/bash
cd "$HOME/one-world" || exit 1

pkill -f "node backend/server.js" 2>/dev/null || true
sleep 1

nohup node backend/server.js > backend.log 2>&1 < /dev/null &
PID=$!

sleep 2

if kill -0 "$PID" 2>/dev/null; then
  echo "One World server started: PID $PID"
  echo "http://127.0.0.1:3000"
else
  echo "ERROR: One World server failed to start"
  tail -50 backend.log
  exit 1
fi
