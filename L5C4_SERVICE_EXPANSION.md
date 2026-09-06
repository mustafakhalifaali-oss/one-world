# L5-C.4 — 175 Service Expansion

Adds 175 first-class service modules to the One World catalog without modifying the V11 UI shell. The catalog now contains 285 services: 110 previously operational core services + 175 expansion entries. The expansion is catalog-first and explicitly not marked LIVE until real capability/provider execution is added.

## Scope
- 175 new service entries across the existing 13 domains.
- Images resolved through existing `/api/images` using service imageQuery.
- Existing V11 UI files are not modified.
- Existing operational provider/capability registry remains the source of truth for LIVE claims.
- English + Arabic source translations are added for the 175 new entries; other locales retain the existing fallback behavior until localization expansion is completed.
