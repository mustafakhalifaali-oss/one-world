# L5-D.1 — Service Runtime Matrix

V11 UI remains unchanged.

This phase introduces a backend-only runtime matrix for all 285 catalog services.

- 110 services are the existing operational core and retain their current capability/provider state.
- 175 services are catalog-first expansion entries and are explicitly marked `UNWIRED` until a real capability/provider path exists.
- The matrix detects 25 currently specialized service-action routes.
- No service is labeled LIVE merely because a generic search fallback exists.

Endpoint:

`GET /api/services/runtime`

Optional filters:

`?state=UNWIRED`
`?domain=health`

This phase does not alter V11 UI files.
