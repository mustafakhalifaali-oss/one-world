# One World Matrix — Current Roadmap

## Completed foundation
- [x] 110-service operational capability catalog
- [x] 13-language service/catalog architecture
- [x] Authentication hardening with scrypt and session expiry
- [x] Provider specialization and integrity gates
- [x] Global discovery architecture
- [x] Government / Visa official-source registry
- [x] Health and Education specialized providers
- [x] Commerce / Marketplace provider family
- [x] L4-H registry and runtime integrity closure

## Current track — L4-I Production Foundation
- [x] Request IDs
- [x] In-process rate limiting for single-instance deployments
- [x] Request timeouts and graceful shutdown
- [x] Readiness endpoint
- [x] Private boundary for core data APIs
- [x] Portable backup/restore scripts
- [x] Production preflight gate
- [ ] HTTPS / managed deployment
- [ ] External monitoring and alerting
- [ ] Off-host scheduled backups + restore drill
- [ ] Production database migration from JSON-file persistence

## Next
### L4-J — API Contract & Platform Reliability
Stabilize versioned public contracts, provider fallbacks, observability, and migration tooling.

### PWA / Mobile
Only after production API contracts and release gates are stable.

### Company launch
Domain, legal documents, support, provider agreements, billing/payment operations, analytics, and incident response.


## L4-K — Production Data & Deployment Foundation
- PostgreSQL schema/migrations baseline
- Database configuration boundary
- Data integrity preflight
- Controlled JSON → PostgreSQL cutover plan
- Production database remains pending until the target environment is provisioned
