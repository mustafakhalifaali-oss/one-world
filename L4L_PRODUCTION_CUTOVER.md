# One World Matrix — L4-L Production Cutover

L4-L converts the L4-K data foundation into a controlled production-cutover path.

## Architecture
- Development/default: JSON single-instance mode.
- Production target: PostgreSQL via `DATABASE_DRIVER=postgres` and `DATABASE_URL`.
- PostgreSQL is optional at code-load time; the application fails clearly if postgres mode is selected without the `pg` driver.
- Migrations are checksum-locked and recorded in `_one_world_migrations`.
- `database/migrations/001_initial.sql` is the current schema baseline.

## Cutover sequence
1. Provision PostgreSQL.
2. Install the `pg` runtime dependency in the production image/host.
3. Set `NODE_ENV=production` and database secrets through the host secret manager.
4. Run `node scripts/database-migrate.js` once against the target database.
5. Run `node scripts/production-cutover-preflight.js` and require `productionCutoverReady=true`.
6. Keep the application on a single replica until all shared-state components are confirmed.
7. Put HTTPS/reverse proxy/WAF in front of the application.
8. Enable external monitoring and off-host encrypted backups.

## Important boundary
L4-L does not silently migrate live JSON records or pretend that a PostgreSQL connection exists. Data migration from the development JSON corpus to production requires an explicit, reviewed import step because payment, identity and operational records must not be copied blindly.
