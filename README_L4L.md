# L4-L — Production Cutover & Deployment

This patch adds the controlled PostgreSQL cutover path, migration runner, database status endpoint, production preflight, and a Docker Compose production topology.

Default behavior remains unchanged: `DATABASE_DRIVER=json`.

Do not switch to `DATABASE_DRIVER=postgres` until PostgreSQL is provisioned and the `pg` runtime dependency is installed.
