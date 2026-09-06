# One World Matrix — L4-L.6

L4-L.6 adds the operational PostgreSQL runtime drill without silently switching the project from JSON to PostgreSQL.

Included:
- PostgreSQL runtime preflight
- physical `pg_dump` backup
- isolated `pg_restore` verification
- collection-count integrity drill
- explicit documentation of the safe cutover order

JSON mode remains unchanged by default.
