#!/usr/bin/env bash
set -euo pipefail
DUMP="${1:-}"
[[ -n "$DUMP" && -f "$DUMP" ]] || { echo "Usage: sudo bash scripts/production-restore-drill.sh /path/to/*.dump"; exit 2; }
BASE="/opt/one-world-matrix/app"; ENV="/opt/one-world-matrix/secrets/.env.production"; cd "$BASE"
set -a; source "$ENV"; set +a
TEST_DB="one_world_restore_drill"
docker compose --env-file "$ENV" -f infra/docker-compose.production.secure.yml exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "DROP DATABASE IF EXISTS ${TEST_DB};" >/dev/null
docker compose --env-file "$ENV" -f infra/docker-compose.production.secure.yml exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "CREATE DATABASE ${TEST_DB};" >/dev/null
cat "$DUMP" | docker compose --env-file "$ENV" -f infra/docker-compose.production.secure.yml exec -T db pg_restore -U "$POSTGRES_USER" -d "$TEST_DB" --no-owner --no-privileges --exit-on-error
COUNT="$(docker compose --env-file "$ENV" -f infra/docker-compose.production.secure.yml exec -T db psql -U "$POSTGRES_USER" -d "$TEST_DB" -Atc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';")"
docker compose --env-file "$ENV" -f infra/docker-compose.production.secure.yml exec -T db psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "DROP DATABASE IF EXISTS ${TEST_DB};" >/dev/null
echo "RESTORE_DRILL_PASS tables=${COUNT}"
