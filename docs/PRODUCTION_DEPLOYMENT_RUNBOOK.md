# One World Matrix — Production Deployment Runbook

1. Provision a Linux host/managed container runtime with Docker.
2. Point the public DNS A/AAAA record for `ONE_WORLD_DOMAIN` to the host.
3. Create `.env.production` from `.env.production.example` and generate a strong PostgreSQL password.
4. Set `DATABASE_URL`, `ONE_WORLD_DOMAIN`, and `ACME_EMAIL`.
5. Run `node scripts/production-deployment-preflight.js --strict`.
6. Start PostgreSQL and wait for its health check.
7. Run migrations 001–003.
8. Run the reviewed JSON→PostgreSQL import.
9. Verify counts and payload hashes.
10. Execute backup and restore into an isolated database.
11. Start the application and verify `/api/readiness`, `/api/v1/health`, `/api/database/status`, and `/api/v1/services`.
12. Start Caddy and verify HTTPS from an external network.
13. Configure external uptime/alerting.
14. Schedule off-host backups and periodically drill restore.
15. Only then declare production cutover complete.
