# ONE WORLD MATRIX — Frontend Rebuild (UI Layer)

## Included
- Rebuilt `app/platform/index.html` entry point.
- Rebuilt global application shell, navigation and responsive layout in `owm-global.js` and `owm-global.css`.
- Preserved the supplied 16-domain taxonomy, 620 service catalog records, service option profiles and 620 service SVG assets.
- Multi-level hash routes for home, marketplace/domains, service directory, domain details, service details, offers, opportunities, OWM AI workspace, orders, favorites, provider workspace, business workspace and account/security/privacy/settings/devices/subscriptions/integrations.
- Arabic/English UI switch, responsive mobile navigation, local favorites and locally saved service selections.

## Apply
Copy the included `app/platform/` directory over the existing `app/platform/` directory in the project. Keep the existing server and backend untouched. The current route `/platform/` remains the entry point.

## Important operational boundary
This is a frontend/UI rebuild only. It does not add or modify backend services, database schemas, migrations, authentication, payment processing, booking/order execution, provider onboarding APIs, live listings, or AI model connections. These workspaces are deliberately marked as awaiting integrations rather than showing fabricated live data.

## Asset provenance
The archive reuses the 620 SVG illustrations supplied in the uploaded source archive (`app/platform/assets/services/`). These are vector illustrations, not photographic stock images. No third-party photo library or external stock-photo license is represented as included.

## Catalog mapping note
The supplied taxonomy has 16 parent domains while the existing 620-record catalog uses 13 legacy domain identifiers. The frontend retains all source records and maps legacy groups into the parent taxonomy using the mapping table in `owm-global.js`. A catalog mapping is organizational only; it does not establish provider availability, coverage, pricing or operational readiness.

## Verification performed
- JavaScript syntax validation with Node.js (`node --check`).
- Confirmed 620 catalog service IDs each have a matching SVG asset in the supplied `assets/services` directory.
- No backend, database, migration, or deployment configuration was changed.
