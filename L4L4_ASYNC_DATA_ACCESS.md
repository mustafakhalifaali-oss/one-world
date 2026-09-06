# L4-L.4 — Async Repository & PostgreSQL Adapter

All transactional backend route families now use the async repository boundary. JSON remains the development adapter; PostgreSQL is available only after the repository cutover gate passes.

The PostgreSQL adapter uses typed production tables where they are already authoritative in earlier migrations and a compatibility `one_world_collection_records` table for lossless collection semantics during the transition. Collection writes are serialized with PostgreSQL advisory locks to protect the current read-modify-write route semantics until domain-level transactional methods are introduced.

## Cutover

1. Apply migrations through the existing migration runner.
2. Import JSON collections with `scripts/repository-postgres-import.js`.
3. Set `DATABASE_DRIVER=postgres` only after `scripts/phase20-l4l4-async-repository-test.js` passes.
4. Run API regression and backup/restore verification.
