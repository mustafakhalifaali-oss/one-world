# L4-K — Production Data & Deployment Foundation

## Objective
Move One World from JSON persistence toward a production-grade database strategy without breaking the existing API or 110-service catalog.

## Current state
- JSON store remains the default development/single-instance driver.
- A PostgreSQL schema baseline and migration manifest are now present.
- Database configuration is centralized in `backend/core/database.js`.
- Production deployment should select `DATABASE_DRIVER=postgres` and provide `DATABASE_URL` after the `pg` dependency and migration process are provisioned in the target environment.

## Important boundary
This phase does **not** claim that PostgreSQL is already running in production. It establishes the schema, configuration contract, preflight checks, and migration boundary needed for the production cutover.

## Cutover sequence
1. Provision PostgreSQL.
2. Add the pinned `pg` production dependency.
3. Apply numbered migrations.
4. Import validated JSON data through a controlled migration script.
5. Run API contract + business integrity tests.
6. Switch `DATABASE_DRIVER=postgres`.
7. Run restore drill and external monitoring checks.

## Data safety
The existing JSON files remain untouched so the cutover is reversible until the production database is validated.
