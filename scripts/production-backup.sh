#!/usr/bin/env bash
set -euo pipefail
BASE="/opt/one-world-matrix/app"
ENV="/opt/one-world-matrix/secrets/.env.production"
cd "$BASE"
exec docker compose --env-file "$ENV" -f infra/docker-compose.production.secure.yml run --rm app node scripts/postgres-backup.js
