# L4-L.6 — PostgreSQL Runtime, Backup/Restore & Integrity Drill

This phase deliberately does **not** flip production defaults by itself.

Required runtime configuration:
- `DATABASE_DRIVER=postgres`
- `DATABASE_URL=<PostgreSQL URL>`
- `POSTGRES_EXPECTED_MANIFEST=database/migrations/manifest.json`

Recommended sequence:
1. Run `node scripts/postgres-runtime-preflight.js`.
2. Run the existing cutover/import flow from L4-L.5.
3. Create a physical PostgreSQL dump with `node scripts/postgres-backup.js`.
4. Restore that dump into an isolated database using `POSTGRES_BACKUP_FILE` + `RESTORE_DRILL_DATABASE_URL` and `node scripts/postgres-restore-drill.js`.
5. Run `node scripts/phase22-postgres-integrity-drill.js` against the migrated database.
6. Run API regression and launch-readiness gates.

Never restore into the primary production database. The restore drill must target a separately provisioned database.
