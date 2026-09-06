# One World Matrix — L5-C.1 Live Service Runtime

This patch is FUNCTIONAL ONLY. It intentionally does NOT replace the V11 HTML or CSS and does not change the service catalog or visual layout.

## Changes
- Keeps the existing V11 platform shell and service card design unchanged.
- Makes the whole service card clickable while preserving the existing Open button.
- Adds specialized service runtime forms inside the existing service workspace/modal for hotels, jobs, weather, currency, books, scholarships, research, education, health places, government/visa, finance, emergency/health content, and generic discovery.
- Calls `/api/service-action` with service-specific parameters.
- Renders structured results, provider/capability status, source links, images when supplied, and load-more pagination.
- Adds Save for authenticated users using `/api/me/saved`.
- Does not change `/app/index.html`, V11 CSS, domains, services, or layout.

## Validation
`phase34-l5-live-service-runtime-test.js` verifies that the V11 UI shell is still the served shell, 110 services remain available, and representative service-action routes are reachable. External providers may still return 502 when their credentials/network are unavailable; that is reported as provider availability, not hidden.
