#!/data/data/com.termux/files/usr/bin/bash

cd "$HOME/one-world" || exit 1

termux-wake-lock 2>/dev/null || true

if ! curl -fsS http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    pkill -f "node backend/server.js" 2>/dev/null || true
    sleep 1
    nohup node backend/server.js > backend.log 2>&1 < /dev/null &
    sleep 2
fi

if curl -fsS http://127.0.0.1:3000/api/health >/dev/null 2>&1; then
    echo "One World is running."
    echo "http://127.0.0.1:3000"
    termux-open-url "http://127.0.0.1:3000/" 2>/dev/null || true
else
    echo "One World failed to start."
    tail -50 backend.log
    exit 1
fi
