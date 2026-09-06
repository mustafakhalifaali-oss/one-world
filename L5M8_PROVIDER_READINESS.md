# L5-M.8 — Provider Readiness & Activation Targets

V11 UI is not modified.

Adds:
- GET /api/providers/readiness
- GET /api/providers/readiness/targets?limit=25

The readiness layer distinguishes platform-ready services, executable services, and configuration-blocked services. It aggregates provider blockers without claiming that a configured provider is live until a real execution request succeeds.
