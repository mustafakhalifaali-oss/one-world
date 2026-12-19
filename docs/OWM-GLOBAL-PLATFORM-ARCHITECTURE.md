# ONE WORLD MATRIX — Global Platform Architecture

## Product intent

One World Matrix is a global, multi-sided digital ecosystem connecting consumers, providers, merchants, businesses, organizations and professionals to services, products, commerce and opportunities. The platform is being extended in-place; its existing 40 current domains and service catalog remain in place. The 16 parent taxonomy groups are a classification layer, not a replacement catalog and not proof of operating coverage.

## Current foundation reused

The implementation reuses OWM's existing Node.js HTTP server, `matrix-platform.js` API router, Matrix identity/session system, tenancy and membership model, role-permission mapping, service catalog, provider/business profiles, published listings, booking engine, PostgreSQL pool/context and row-level security helpers. The immutable baseline Matrix schema was not modified. The new schema is an independent checksum-controlled additive migration.

## Integrated platform model

The domain model distinguishes:

- **Taxonomy:** 16 cross-sector parent domains mapped to existing OWM domains.
- **Service:** the canonical description and catalog classification.
- **Provider / Business:** the accountable party, represented by a provider or business workspace.
- **Offer:** the commercial terms proposed by a provider.
- **Availability:** time/capacity or inventory availability, only when maintained by an authorized provider.
- **Source / Provenance:** origin URL, collection time, source update time, validity, license and verification state.
- **Country readiness:** legal review, actual sources, languages, payment rails, shipping/transport and verified provider coverage.
- **Request:** a consumer's expressed need, private by default with explicit opt-in to provider matching.
- **Quote:** a provider's fixed, estimated or consultation response.
- **Order:** the accepted quote and accountable execution record; this is separate from payment settlement.
- **Verification:** a record of evidence review. A badge is not granted by creating a record or uploading a reference.

## Implemented in this code package

- Added the complete parent taxonomy JSON and subcategory lists; mapped each parent to existing OWM domain slugs without deleting them.
- Added public taxonomy, overview, global search, source registry and country-readiness endpoints.
- Added service request submission with UUID idempotency. Requests are private by default; the opt-in changes discoverability to provider workspaces.
- Added provider opportunity retrieval, subject to provider/business workspace membership and role permission.
- Added fixed, estimated and consultation quotes.
- Added quote acceptance/rejection and order creation with separate payment status.
- Added guarded order-state transitions. A seller cannot start paid work while its payment status remains unpaid or failed.
- Added request messaging after a provider is assigned.
- Added verification-record submission and review endpoints with tenant-scoped RLS; evidence references must use secure-vault references, never raw IDs or direct file URLs.
- Added append-only service provenance records with source, external record reference, collection/source-update/expiry timestamps, confidence and license metadata; providers can attach provenance only to services in their own workspace.
- Added source registry records with honest connection/access states.
- Added responsive bilingual UI for taxonomy, published-service search, request submission, request quotes, provider opportunities, messages, order status, sources and country readiness.
- Added provider-facing real-estate and education forms plus dedicated published-record search; ownership and institutional confirmation remain separate explicit states.
- Added additive installer backups and in-place integration. Existing homepage and API router files are patched rather than replaced.

## Core safety properties

- Existing Matrix accounts, sessions, tenant profiles, services, listings, bookings and legacy domains remain untouched.
- Provider actions are blocked unless the current account is a member of a provider or business workspace and holds the required permission.
- Request sharing is opt-in. Customer identity is not sent in the public opportunity query.
- The service catalog search returns published OWM listing data, never invented external results.
- The source registry does not imply a connector is live.
- Quote acceptance does not execute a payment. A paid quote remains `awaiting_payment` / `not_paid` until a licensed payment integration is connected and confirms settlement.
- Reference FX data is not represented as an executable exchange quote.
- Verification evidence references are restricted to the associated provider/business tenant. No raw IDs should be stored in this field.
- The API uses bounded JSON request bodies and non-cacheable responses for private records.

## Integration principles and external research

### Commerce architecture

Medusa is a useful public reference for modular commerce primitives, provider adapters, product/cart/order/payment modules and workflow orchestration. OWM does not wholesale-replace its existing account/catalog/booking core with a second commerce runtime. Any later extracted module must have a clear system-of-record boundary, a documented data migration and a licensing review. Medusa's public repository describes an MIT open-source core with separately licensed enterprise packages.

### Search

Meilisearch is an MIT-licensed, self-hostable full-text, semantic and hybrid search option. It is not added as a runtime dependency in this package because the current project already exposes PostgreSQL search and a device-side Termux deployment has resource constraints. A search index can be introduced behind an adapter when query volume and relevance evaluation justify it; PostgreSQL remains the authoritative source of truth.

### Real estate

RESO Web API and the RESO Data Dictionary are standards, not a property inventory provider. Property data access and credentials must be obtained from the relevant MLS or data provider. OWM must not claim live MLS inventory from the existence of RESO support alone.

### Financial references

Frankfurter supplies reference exchange rates from central banks and official sources. These rates are not bank execution rates, remittance offers, settlement rates, or a payment service. OWM's existing FX capability must preserve this distinction.

### Security

OWASP ASVS 5.0.0 is the secure-development verification baseline. The OWASP API Security Top 10 is used as a design checklist for object-level authorization, authentication, function-level authorization, resource controls, SSRF, misconfiguration, inventory and unsafe API consumption. No security-audit execution was run as part of this code build.

## Next direct engineering work (without creating duplicate product layers)

Continue strengthening the shared identity and account lifecycle, server-side permission enforcement, provider onboarding and verification workflow, provider/business portal operations, normalized availability and inventory, booking/order state synchronization, secure messaging and notifications, source connector lifecycle, country readiness administration, payment-provider adapters and ledger boundaries, secure file vault integration, OWM AI tool orchestration with provenance, operations console and analytics. Keep the modular monolith while the domain model and workloads are still evolving.

## Operational truth

The package has been generated from the OWM source snapshot available in this conversation and has not been installed on the user's Termux device. It has not been connected to private partner accounts or API credentials. No tests, scans, audits or service restarts were run. The target project can contain newer changes than the source snapshot; the installer therefore applies small in-place modifications to the active router and homepage and saves those exact files before patching.
