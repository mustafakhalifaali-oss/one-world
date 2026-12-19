#!/data/data/com.termux/files/usr/bin/sh
set -eu
ROOT="$HOME/one-world"
BOOT="$HOME/.termux/boot"
mkdir -p "$BOOT"
cat > "$BOOT/one-world" <<'SH'
#!/data/data/com.termux/files/usr/bin/sh
set -eu
termux-wake-lock || true
cd "$HOME/one-world"
nohup node backend/server.js >> backend.log 2>&1 < /dev/null &
SH
chmod +x "$BOOT/one-world"
echo "TERMUX_BOOT_SCRIPT=$BOOT/one-world"
