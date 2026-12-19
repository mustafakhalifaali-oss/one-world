# OWM Real Integrations — Wave 02

**Package:** `OWM-REAL-INTEGRATIONS-WAVE-02`  
**Build policy:** one consolidated installer, 25 implementation stages, no tests/audits/assurance during this build wave. Operations and connector APIs are protected by a locally generated operator access token.

## 1. Canonical catalog rule

- Canonical operational service catalog: **620** records in `app/data/service-catalog-2026.json`.
- Extension/discovery layer: **487** service types across **40** domains. These are taxonomy options, not 487 verified offers, providers, inventory records, or bookings.
- V11/285 remains archived for compatibility and history. It is not the primary catalog.
- The 620 service IDs and the 620 readiness rows are joined by `serviceId`. No service is deleted, and no readiness row is promoted to LIVE by this package.

## 2. What this wave installs

1. A canonical catalog loader for the existing 620-service JSON.
2. A new `/platform/operations.html` operations center.
3. Server endpoints under `/api/owm/operations/*` and `/api/owm/integrations/*`.
4. A single integration registry with required and optional environment keys.
5. Live MapTiler geocoding (when a key is configured).
6. Adzuna job search, gated behind an explicit commercial-agreement setting.
7. OpenAlex scholarly-work search.
8. Eurostat official-statistics dataset retrieval.
9. Duffel flight-offer search only.
10. CMS NPPES public NPI directory search, limited to US provider directory records; it does not verify a clinician's licence.
11. Readiness displays that distinguish missing credentials, configured credentials, commercial approval, and verified live operation.
12. Provider coverage/readiness/activation routes switched from the historical 285 map to the canonical 620-service source.
13. Legacy catalog file and compatibility endpoints preserved.
14. Fixed FX sample tables in the active v2/experience paths replaced with live Frankfurter reference data. This is **not** a bank, card, cash, transfer or payment quote.
15. Existing fixed-country probes removed from provider connectivity and Wave 1 activation probes.
16. Main platform navigation updated with the Operations Center.
17. Static home/event examples no longer fabricate local-currency conversions using stale fixed rates; the discovery feed uses global recommendations rather than hardcoded country-targeted content.
18. Static discovery cards no longer display fabricated ratings, sample prices, instant-booking claims, unverified-provider claims or unsupported security/coverage badges.
19. Outbound provider calls receive per-IP and global per-connector request budgets in addition to the project-wide API limit.
20. A random operator-access token protects all Operations Center and integration API paths.
21. The operator token is stored privately outside the served project tree and is never printed in the installer log.
22. The backup, manifest and rollback script preserve the prior `.env` and operator-token state.
23. The Production Assurance runner is paused by the installer if its normal filename is present.
24. A local `.env.owm-integrations.example` file lists provider prerequisites; provider secret values are intentionally blank.
25. The dashboard accepts the operator token for the current browser tab and stores it in `sessionStorage`, not persistent local storage.

## 3. Real execution endpoints

| Integration | Endpoint in OWM | What it actually does | Prerequisites / boundaries |
|---|---|---|---|
| MapTiler | `GET /api/owm/integrations/maps/geocode?q=...` | Forward geocoding | `MAPTILER_API_KEY` or `OWM_GEOCODING_API_KEY`; restrict API keys and keep service tokens private. |
| Adzuna | `GET /api/owm/integrations/jobs/search?q=...&country=us` | Job-ad search | `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, and `ADZUNA_COMMERCIAL_AGREEMENT_CONFIRMED=true` only after written commercial permission. A key alone is not commercial approval. |
| OpenAlex | `GET /api/owm/integrations/research/search?q=...` | Scholarly works discovery | `OPENALEX_API_KEY` is required for production API requests; `OPENALEX_MAILTO` is an optional contact identifier. |
| Eurostat | `GET /api/owm/integrations/europe/statistics?dataset=nama_10_gdp&geo=EU27_2020` | Official statistical dataset retrieval | Public REST API; select valid dataset codes and dimensions. |
| Duffel | `POST /api/owm/integrations/flights/search` | Creates an offer request and retrieves flight offers | `DUFFEL_ACCESS_TOKEN`; this wave does not create an airline order, issue a ticket, take payment or confirm a booking. |
| CMS NPPES | `GET /api/owm/integrations/health/nppes/search?lastName=...&state=NY` | Searches the public US NPI directory | No API key in this adapter; NPI is not proof of current professional licence, good standing or provider availability. |

### Other existing adapters/flows

The project already contains server-side adapters for Frankfurter reference FX, Wikimedia Commons media metadata, Open-Meteo, World Bank indicators, Crossref, Open Library, WHO topics/emergency information, UNESCO UIS, Geoapify and SerpApi-based discovery. They remain separate from transaction fulfilment. Open-Meteo commercial production use needs its commercial subscription/key/customer endpoint. The Amadeus adapter in the project is search-oriented; flight search must not be presented as ticketing.

The existing Stripe code in `backend/routes/payments.js` has Checkout and signed-webhook handling. It is not equivalent to a complete marketplace Connect onboarding, seller verification and payout program. This wave reports the prerequisites; it does not create a regulated financial service or enable payouts simply because environment variables exist.

## 4. Credential setup

### Operations Center access

The installer generates a random 256-bit hex token if `OWM_OPERATIONS_ACCESS_TOKEN` is absent or empty. If a non-empty token already exists, it is preserved. The value is not printed in the installer log; the private local copy is written to `$HOME/.owm-operations-access-token` with mode `0600`. After installation and server restart, read that file locally and enter the token in the Operations Center password field. The browser keeps it in `sessionStorage` for the current tab only. Never paste this token into chat, source code, screenshots or logs. This is a bootstrap operator gate; replace it with full account/role-backed RBAC, MFA and audit controls before multi-operator production use.

1. Copy `.env.owm-integrations.example` into a secure local note or merge only the required entries into the project's existing `.env`.
2. Never replace the project's existing `.env` wholesale.
3. Never commit `.env`, keys, tokens, private keys or webhook secrets.
4. Keep server credentials on the server only. Do not put secrets in `app/`, HTML, CSS, browser JavaScript or public repository files.
5. Restrict keys by service, environment, API scope, allowed origin/IP where supported, and budget.
6. Rotate any credential that has been pasted into chat, logs, screenshots or source code.
7. Do not set `ADZUNA_COMMERCIAL_AGREEMENT_CONFIRMED=true` until the commercial permission has actually been obtained and retained in the company's records.

### Provider account prerequisites

- **MapTiler:** create an API key and restrict its allowed origin or use a server-only service token in a separately implemented adapter. The current OWM route accepts the API-key environment variables shown above.
- **Adzuna:** register for API credentials; commercial use requires written permission under Adzuna's terms. Do not use the commercial gate as a substitute for the agreement.
- **OpenAlex:** API key required for production; a free key can be created in the OpenAlex account. Configure `OPENALEX_API_KEY`; `OPENALEX_MAILTO` is optional.
- **Eurostat:** identify the exact dataset code and dimensions before interpreting returned JSON-stat data.
- **Duffel:** obtain an organization access token and configure the intended test/live environment in the provider account. A search offer is not an order; booking requires a selected offer, passenger data and payment/order steps.
- **NPPES:** results are US public registry data. Confirm professional status with the applicable state licensing authority and any required board/credentialing source.
- **Open-Meteo:** obtain the commercial subscription, API key and customer API endpoint before commercial production traffic. The free endpoint is for evaluation/prototyping and non-commercial use.
- **Stripe:** keep `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` server-side. Complete Stripe account review, supported-country checks, legal terms, disputes/refunds, tax and webhook configuration. Stripe Connect onboarding and payouts require separate implementation and platform approval; do not assume every country can onboard or receive payouts.
- **Adyen:** platform approval, merchant account, balance-platform configuration, seller verification and webhook work are prerequisites; this package does not activate Adyen.
- **Persona / Veriff:** configure hosted inquiry/session flows and signature-verified webhooks, bind each result to the correct user/session, define retention and deletion rules, and establish manual review/appeal handling. Credential presence is not a completed KYC decision.
- **Twilio Verify:** configure the Verify service, allowed channels, consent, E.164 phone normalization, attempt limits and abuse monitoring. SMS delivery alone is not proof of identity.
- **Shippo:** configure account/token, carrier services, package data, customs requirements and signed tracking webhooks. Rates/labels/tracking should not imply shipment pickup or delivery until carrier events confirm it.
- **OpenAI:** use a dedicated project API key, server-side secret storage, usage limits, privacy controls and permission-filtered retrieval. Never expose the key in browser code.
- **Google Places:** a Cloud project, billing and restricted API key are required. Review Google Maps Platform EEA display restrictions before combining Google Places content with non-Google map displays.
- **Unsplash:** use API-returned image URLs with the required source/photographer attribution and current API terms.

## 5. Build status versus production status

This package is code installation, not proof of deployment readiness.

- `configured` means the required environment variables are present.
- `COMMERCIAL_APPROVAL_REQUIRED` means an agreement gate is not confirmed.
- `liveVerified` remains false in the registry until an actual provider call is verified and evidenced.
- Service readiness continues to reflect the source file. This wave does not turn any of the 620 services into `VERIFIED_LIVE`.
- A listing, discovery result, API key, or successful search does not itself establish provider licensing, offer availability, order acceptance, booking, payment settlement or fulfilment.

## 6. Security and engineering constraints

- PostgreSQL is the target system-of-record in the approved architecture. This package does not claim that the 620-row service master has already been migrated into PostgreSQL: the current runtime catalog and readiness seed are still read from the preserved JSON artifacts. A controlled additive table/import/cutover remains pending. This wave does not alter database schema, migrate records or change existing `.env` database/TLS settings. It backs up `.env` and adds/preserves only `OWM_OPERATIONS_ACCESS_TOKEN` to protect the operations APIs.
- Service definitions remain separate from provider offers/listings and transaction records.
- OAuth implementation work must follow the current OAuth 2.0 security BCP, including PKCE for public clients and exact redirect URI validation.
- The Operations Center is responsive and uses accessible labels/live result regions; the full platform must still complete its WCAG 2.2 AA review before launch.
- No automated network probes, tests, syntax checks, migrations, database backup actions or Production Assurance workflows are run by this build installer. The prior PostgreSQL TLS-not-active blocker and the migration-manifest reconciliation must be resolved before a catalog-to-PostgreSQL cutover.
- The installer backs up every file it replaces, the prior `.env`, and the prior operator-token file, then writes a file manifest for rollback.

## 7. Official documentation

- MapTiler Geocoding: https://docs.maptiler.com/cloud/api/geocoding/
- MapTiler API-key security: https://docs.maptiler.com/guides/developer/credentials/api-key/
- Adzuna Terms: https://developer.adzuna.com/docs/terms_of_service
- OpenAlex authentication and API keys: https://help.openalex.org/api/authentication/
- Eurostat Statistics API: https://ec.europa.eu/eurostat/en/web/user-guides/data-browser/api-data-access/api-getting-started/api
- Duffel Offer Requests: https://duffel.com/docs/api/v2/offer-requests
- Duffel Create Order: https://duffel.com/docs/api/v2/orders/create-order
- CMS NPPES: https://npiregistry.cms.hhs.gov/
- Open-Meteo pricing / commercial licence: https://open-meteo.com/en/pricing
- Stripe Connect: https://docs.stripe.com/connect
- Twilio Verify: https://www.twilio.com/docs/verify/api
- OAuth 2.0 Security BCP (RFC 9700): https://www.rfc-editor.org/rfc/rfc9700.html
- WCAG 2.2: https://www.w3.org/TR/WCAG22/

---

**Operator note:** the first post-install action is to add only the credentials for integrations that OWM has an account and legal basis to use, then explicitly invoke one connector at a time from the Operations Center. This package does not automatically test all external services or activate payments, identity verification, ticketing or marketplace payouts.
