# One World Matrix — L4-I Production Foundation

## Scope
This phase hardens the current Node HTTP platform without changing the 110-service catalog or the public API contract.

## Added
- Request IDs (`X-Request-ID`)
- In-process rate limiting for single-instance deployments
- Request timeouts and HTTP keep-alive limits
- Graceful SIGTERM/SIGINT shutdown
- Uncaught exception/unhandled rejection logging
- `/api/readiness`
- Private boundary for `/api/core/*`
- Production backup/restore scripts
- Production preflight checks

## Important boundary
The included rate limiter is process-local. A horizontally scaled deployment must move rate-limit state to a shared store (for example Redis) before enabling multiple application instances.

## Secrets
`.env` remains outside archives and is ignored by git. Provider keys must be supplied through the deployment secret store.

## Backups
Use `scripts/backup-production.sh` for a data/code archive. Do not include `.env` or session state in portable backups.

## Remaining production gates
- HTTPS / TLS termination
- Managed deployment target
- External monitoring + alerting
- Centralized logs
- Distributed rate limiting for multi-instance deployments
- Scheduled off-host backups + restore drill
- Production database migration from JSON-file persistence
- Domain/DNS
- Privacy/terms/support/incident process
