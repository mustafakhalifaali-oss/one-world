# One World Matrix — L5-V11 Platform UX Rebuild

This patch is built from the current project baseline. It replaces the served frontend shell with a product-style platform layout while preserving the existing backend, 110-service catalog, authentication, business, language and currency systems.

## Goals
- Compact, structured header with account/business/language/currency.
- Global brand mark retained.
- Small, readable company introduction instead of oversized hero typography.
- Horizontal domain rail and horizontal service rails; avoids one long vertical catalog.
- No legacy `platform-v6.js` or `catalog-platform.js` in the served entry point.
- Service cards open an in-page workspace and can call `/api/service-action`.
- Real images are requested from `/api/images`; local domain art remains as a clean fallback.
- 13-language selector is connected to the existing locale catalog system.
- Currency selector is connected to the existing finance service action.
- Business plans use `/api/business/plans`.
- Development service worker is kept non-caching to prevent stale localhost UI.

## Verification
`node scripts/phase33-l5-v11-platform-ux-test.js`
