#!/data/data/com.termux/files/usr/bin/bash
set -Eeuo pipefail
ROOT="${OWM_PROJECT_DIR:-$HOME/one-world}"
PATCH="${1:-/sdcard/Download/owm-marketplace-2026-v2.tar.gz}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP="$ROOT/backups/owm-marketplace-2026-v2-$STAMP"
PREFIX="${PREFIX:-/data/data/com.termux/files/usr}"
SERVICE="$PREFIX/var/service/one-world"
PORT="${PORT:-3000}"
say(){ printf '\n[OWM-MARKETPLACE-V2] %s\n' "$*"; }
die(){ say "ERROR: $*" >&2; exit 1; }
[ -d "$ROOT/app" ] && [ -d "$ROOT/backend" ] && [ -d "$ROOT/scripts" ] || die "Expected project directories not found in $ROOT"
[ -f "$ROOT/backend/routes/experience-2026.js" ] || die "2026 experience API is not installed; install Unified Experience 2026 first"
[ -f "$PATCH" ] || die "Patch archive not found: $PATCH"
command -v node >/dev/null 2>&1 || die "Node.js is required"
command -v tar >/dev/null 2>&1 || die "tar is required"
tar -tzf "$PATCH" >/dev/null 2>&1 || die "Patch archive is not valid"
mkdir -p "$BACKUP"
say "Backing up the active application before marketplace upgrade"
tar -czf "$BACKUP/pre-install.tar.gz" --exclude='backups' -C "$ROOT" app backend scripts
sha256sum "$BACKUP/pre-install.tar.gz" > "$BACKUP/pre-install.sha256"
rollback(){
  say "Restoring the previous application snapshot"
  rm -rf "$ROOT/app" "$ROOT/backend" "$ROOT/scripts"
  tar -xzf "$BACKUP/pre-install.tar.gz" -C "$ROOT"
  if command -v sv >/dev/null 2>&1 && [ -d "$SERVICE" ]; then sv restart "$SERVICE" || true; fi
}
trap 'status=$?; if [ "$status" -ne 0 ] && [ -f "$BACKUP/pre-install.tar.gz" ]; then rollback; fi' EXIT
say "Installing provider marketplace discovery and listing detail experience"
tar -xzf "$PATCH" -C "$ROOT"
say "Activating the paginated public listings API and listing detail API"
node --check "$ROOT/backend/routes/experience-2026.js"
node --check "$ROOT/app/js/owm-experience-2026.js"
(cd "$ROOT" && node --test scripts/owm-2026-platform.test.js)
if command -v sv >/dev/null 2>&1 && [ -d "$SERVICE" ]; then
  say "Restarting One World Matrix service"
  sv restart "$SERVICE"
  healthy=0
  for _ in $(seq 1 25); do
    if node - "$PORT" <<'NODE'
const http=require('http');
const port=Number(process.argv[2]||3000);
const req=http.get({host:'127.0.0.1',port,path:'/api/health',timeout:1800},res=>{let body='';res.setEncoding('utf8');res.on('data',x=>body+=x);res.on('end',()=>{try{const d=JSON.parse(body);process.exit(res.statusCode===200&&d.status==='ok'?0:1)}catch{process.exit(1)}})});
req.on('error',()=>process.exit(1));req.on('timeout',()=>{req.destroy();process.exit(1)});
NODE
    then healthy=1; break; fi
    sleep 1
  done
  [ "$healthy" -eq 1 ] || die "Health check failed after restart"
  say "Service health endpoint returned OK"
else
  say "No runit service found in this environment; source installation completed without service restart"
fi
trap - EXIT
say "INSTALLATION_SUCCESS"
say "BACKUP=$BACKUP"
say "DISCOVERY_PAGE=$ROOT/app/discover.html"
say "LISTING_DETAILS_PAGE=$ROOT/app/listing.html"
