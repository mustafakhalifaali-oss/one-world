#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

COUNT="$(node - <<'NODE'
const m = require('./app/data/services');
process.stdout.write(String(Array.isArray(m.ONE_WORLD_MASTER_MAP?.services) ? m.ONE_WORLD_MASTER_MAP.services.length : -1));
NODE
)"
[[ "$COUNT" == "285" ]] || { echo "SERVICE_COUNT=$COUNT"; exit 1; }

node --check backend/server.js
node --check app/data/services.js

for forbidden in .env .env.production; do
  [[ ! -e "$forbidden" ]] || { echo "FORBIDDEN_SECRET_FILE=$forbidden"; exit 1; }
done

[[ -f render.yaml ]] || { echo "MISSING=render.yaml"; exit 1; }
grep -q 'healthCheckPath: /api/health' render.yaml
grep -q 'DATABASE_URL' render.yaml

echo "SERVICE_COUNT=285"
echo "SYNTAX=PASS"
echo "SECRET_FILES=ABSENT"
echo "RENDER_CONFIG=PASS"
echo "PREFLIGHT=READY"
