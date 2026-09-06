# One World Matrix — L5-V4 Global Platform Experience

This patch is a **UI/UX rebuild**, not a new service catalog. It intentionally replaces the old travel-first/catalog-first home with a technology-platform-first experience.

## What changes
- Company identity and mission appear before service listings.
- Navigation is organized around Platform / Discover / Services / Business / About.
- Account and currency controls are visible and coherent.
- All 13 domains are presented, not only Travel.
- Balanced service cards cover work, education, health, commerce, technology, living, community and more.
- Live status metrics come from `/api/platform/live`.
- Universal search uses `/api/search` and service drawers use `/api/service-action`.
- Business plans are loaded from `/api/business/plans`.
- Image resolution uses `/api/images` when available with domain-specific local fallback art when providers are unavailable.
- Offline/limited connectivity is visible instead of silently failing.
- A production domain remains configurable; `127.0.0.1` is treated only as a development origin.

## Explicit truth boundary
This patch does not claim that every service is transactional. Live status is shown only from platform/provider capability signals. Paid plans are real plan records, but paid billing still requires a configured billing provider before money can be collected.
