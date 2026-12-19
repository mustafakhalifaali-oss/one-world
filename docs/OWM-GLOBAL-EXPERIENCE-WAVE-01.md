# OWM Global Experience Wave 01

## Architectural intent

This is an additive UI and discovery wave for the existing Matrix Platform. It keeps the current modular-monolith deployment, PostgreSQL schema, authentication model, tenancy boundaries, RLS policies, and legacy application routes intact.

The wave preserves three distinct layers:

1. **Canonical service map:** 285 core service records in `app/data/services.js`, plus 12 intelligence and 23 platform-core elements (320 product elements total).
2. **Extended discovery taxonomy:** 40 global domains and 487 service options in `backend/platform/matrix/extended-catalog.json`.
3. **Runtime marketplace records:** published service/listing/offer rows stored in PostgreSQL. Only these runtime rows are shown as published offers.

The taxonomy is not an assertion that 487 providers or 487 operational services exist. Provider capacity, offer publication, licensing, KYC, payment readiness and execution are separate facts.

## New routes and pages

- `/platform/services.html`: canonical vs extended catalog explorer; published listing search; listing detail and booking request.
- `/platform/opportunities.html`: the 120 opportunity-type taxonomy and published Opportunity records, queried separately.
- `/platform/integrations.html`: current integration configuration metadata, Frankfurter reference FX and search-only Amadeus flight offers.

## API change

`GET /api/platform/services` now accepts `serviceType` in addition to the existing `q`, `category`, `country` and `limit` filters. Valid types are `service`, `product`, `opportunity`, and `event`. SQL remains parameterized; existing published/active listing constraints are retained.

## Price correctness

The homepage price renderer now converts minor units using the currency's ISO fraction digits rather than dividing every amount by 100. This avoids incorrect values for zero- or three-decimal currencies.

## Integration truth states

- Wikimedia Commons: image search data with attribution/licence metadata.
- Frankfurter: reference exchange-rate data, not a transaction or payment rate.
- Unsplash: requires a server-side API key.
- Amadeus: flight-offer search only; ticket issue, final price confirmation, booking and payment are outside this integration.
- Payment gateway: not configured.
- Maps/geocoding: planned.

`configured` means credentials exist in server environment; this wave does not claim that a live connection was revalidated.

## Geographic and currency presentation

The active Matrix landing/discovery experience no longer includes the previously explicit non-target country option or its city example, no longer pre-populates a local airport code, and no longer offers the corresponding currency as a default reference-currency option. The platform's generic international currency and service-country fields remain extensible; no existing customer data is rewritten.

## Deployment and rollback

The apply script stores a file-by-file recovery copy beneath `.recovery/` before it replaces anything. It pauses the Assurance runner by renaming its entry script to `.PAUSED` while preserving the source, and it does not run tests, Assurance, database migrations, or data mutations. The Node service is restarted only if the expected runit service is present. The rollback script restores previous files and removes files introduced by this wave.

## Deferred work

- The production-assurance TLS stop at `RUNTIME_POSTGRES_SSL_NOT_ACTIVE` remains unresolved and intentionally untouched during this build wave.
- Real payment provider onboarding, maps/geocoding provider, KYC/licensing integrations, email verification delivery, and Amadeus ticketing/consolidator work remain separate integrations.
- This wave does not claim the entire global catalog is operational; it exposes published runtime records and keeps taxonomy clearly labelled.
