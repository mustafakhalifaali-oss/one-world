# Production Deployment Boundary

The current application can run as a single Node.js instance. The deployment target may be a container or a managed Node host; the application does not assume a specific provider.

## Required production controls
1. Terminate HTTPS at the edge/load balancer.
2. Set `NODE_ENV=production` and inject secrets through the host secret manager.
3. Keep `.env` outside source archives and source control.
4. Run at least one readiness/health monitor against `/api/readiness`.
5. Keep off-host encrypted backups and perform a restore drill before launch.
6. Do not run multiple application replicas until the rate limiter and JSON persistence are replaced with shared production infrastructure.

## Current architectural limitation
JSON files are suitable for this development/single-instance phase but are not the final production database. Moving to a transactional database is a mandatory gate before meaningful multi-instance scale.
