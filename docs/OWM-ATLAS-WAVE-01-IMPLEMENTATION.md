# OWM ATLAS — Wave 01 Implementation Record

## Scope installed in this wave
1. Additive 16-parent-domain global taxonomy with the complete supplied subcategory lists.
2. Preserve the existing service catalog and its legacy domain IDs; the new taxonomy is a parent classification layer, not a destructive migration.
3. Add an expandable taxonomy explorer to the active `/platform/` landing page and the Home/Services pages.
4. Add search over the new subcategories, routed into the existing catalog search field.
5. Add geometric OWM matrix mark, horizontal/vertical lockups, app icon and favicon.
6. Add design tokens and brand usage guidelines.
7. Remove old count badges and unsupported country-wide availability/offer claims from the two updated page experiences.
8. Suppress the legacy hard-coded deal and local-feed panels on Home. These were not backed by live provider/source data in the supplied snapshot.

## Truth and data rules
- Taxonomy status is `classification_only`.
- A category does not imply an active provider, current offer, price, booking, payment or country coverage.
- Existing catalog records are not deleted or rewritten.
- The original service directory and existing routes remain in place.

## Files added
- `app/data/owm-global-taxonomy-v1.json`
- `app/js/owm-atlas-experience-v1.js`
- `app/css/owm-atlas-v1.css`
- `app/platform/owm-atlas-v1.css`
- `app/assets/brand/owm-matrix-mark.svg`
- `app/assets/brand/owm-logo-horizontal.svg`
- `app/assets/brand/owm-logo-vertical.svg`
- `app/assets/brand/app-icon.svg`
- `app/assets/brand/favicon.svg`
- `docs/OWM-ATLAS-BRAND-GUIDELINES-V1.md`

## Updated files
- `app/index.html`
- `app/services.html`
- `app/platform/index.html`

## Not included / not claimed
- No real provider onboarding, external API credentials or live listings are created by a taxonomy layer.
- No payment, wallet, booking, legal or health transaction capability is declared production-ready.
- Trademark clearance is not performed by this code package.
- No deployment, DNS, HTTPS or hosting change is performed.

## Next build waves
- Wave 02: service/provider/offer/availability/source/verification/transaction normalized records and Global Service Integration Engine.
- Wave 03: Identity & Access Management, RBAC server enforcement and Provider/Business Portal.
- Wave 04: search result provenance, order/booking state machine and messaging.
- Wave 05: regulated payment-provider adapters, ledger separation and refund/reconciliation.
- Wave 06: real estate and education vertical engines with licensed/official sources.
- Wave 07: country readiness, localization, monitoring, production deployment and security controls.
