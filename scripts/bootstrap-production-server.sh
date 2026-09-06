#!/usr/bin/env bash
set -euo pipefail
APP_NAME="one-world-matrix"
INSTALL_DIR="/opt/${APP_NAME}"
ARCHIVE="${1:-}"
if [[ -z "$ARCHIVE" || ! -f "$ARCHIVE" ]]; then echo "Usage: sudo bash scripts/bootstrap-production-server.sh /path/to/one-world-matrix-production.tar.gz"; exit 2; fi
if [[ "$(id -u)" -ne 0 ]]; then echo "Run as root/sudo on Linux production host."; exit 2; fi
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl openssl tar docker.io docker-compose-plugin
systemctl enable --now docker
mkdir -p "$INSTALL_DIR" "$INSTALL_DIR/secrets"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
if [[ -d "$INSTALL_DIR/app" ]]; then tar -C "$INSTALL_DIR" -czf "/root/${APP_NAME}-before-${stamp}.tar.gz" app 2>/dev/null || true; fi
rm -rf "$INSTALL_DIR/app"
mkdir -p "$INSTALL_DIR/app"
tar -xzf "$ARCHIVE" -C "$INSTALL_DIR/app" --strip-components=1
cd "$INSTALL_DIR/app"
[[ -f package.json ]] || { echo "package.json missing"; exit 1; }
if [[ ! -f "$INSTALL_DIR/secrets/.env.production" ]]; then
  umask 077
  cat > "$INSTALL_DIR/secrets/.env.production" <<'ENVEOF'
NODE_ENV=production
ONE_WORLD_DOMAIN=REPLACE_WITH_DOMAIN
ACME_EMAIL=REPLACE_WITH_ACME_EMAIL
POSTGRES_DB=one_world
POSTGRES_USER=one_world
POSTGRES_PASSWORD=REPLACE_WITH_LONG_RANDOM_SECRET
DATABASE_DRIVER=postgres
DATABASE_URL=postgresql://one_world:REPLACE_WITH_URL_SAFE_PASSWORD@db:5432/one_world
ENVEOF
fi
ln -sfn "$INSTALL_DIR/secrets/.env.production" "$INSTALL_DIR/app/.env.production"
if grep -q 'REPLACE_WITH_' "$INSTALL_DIR/secrets/.env.production"; then
  echo "SERVER_BOOTSTRAP_PREPARED=1"
  echo "EDIT $INSTALL_DIR/secrets/.env.production BEFORE starting production."
  exit 0
fi
docker compose --env-file "$INSTALL_DIR/secrets/.env.production" -f infra/docker-compose.production.secure.yml build
docker compose --env-file "$INSTALL_DIR/secrets/.env.production" -f infra/docker-compose.production.secure.yml up -d db
docker compose --env-file "$INSTALL_DIR/secrets/.env.production" -f infra/docker-compose.production.secure.yml run --rm app node scripts/repository-postgres-import.js
docker compose --env-file "$INSTALL_DIR/secrets/.env.production" -f infra/docker-compose.production.secure.yml up -d app caddy
docker compose --env-file "$INSTALL_DIR/secrets/.env.production" -f infra/docker-compose.production.secure.yml ps
