# One World Matrix — Catalog Core

## Product model

The catalog is the platform's canonical map of what can be discovered. It is not the order system, payment ledger, provider identity system, or inventory database.

- **Category**: navigational classification, globally stable slug, localized labels, optional parent.
- **Service**: canonical definition of the capability being offered. It exists independently of any seller or price.
- **Provider**: the person, business, or organization accountable for delivery. Verification and compliance belong to the provider lifecycle, not to the service definition.
- **Offer**: a provider's commercial proposal for a service: price model, terms, service area, and delivery conditions.
- **Listing**: the discoverable presentation of an offer in search, category pages, campaigns, and storefronts.
- **Availability**: time-zone-aware capacity or working windows. It is separate from the offer's descriptive content.
- **Pricing**: explicit currency and integer minor units; never store monetary amounts as floating-point values.

A product sold as physical inventory should ultimately use the Commerce/Product domain and reference the same provider identity. Do not force stock, cart, shipment, or tax behavior into the Service entity.

## Publication lifecycle

A service and a provider can exist before an offer is published. An offer must be published before its listing becomes publicly discoverable. Hiding a listing must not delete the offer, service, provider, bookings, or financial records. Archival is a lifecycle state, not physical deletion.

Provider verification is not inferred from a published listing. Sponsorship is not inferred from a boolean flag; it must be backed by an auditable campaign and payment entitlement in the monetization domain.

## Architectural boundary

`catalog-application.js` is the use-case layer. It depends on a repository port, not on PostgreSQL or HTTP. `catalog-memory-repository.js` is only a development/test adapter. Production wiring must implement the documented repository methods with the existing backend repository and database transaction conventions.

No database schema, existing route, existing catalog record, or installed integration is modified by this addition. The next integration step is to connect the repository port to the current persistence layer and expose the use cases through the platform API without duplicating catalog data.

## Required invariants

1. Service definition is independent from provider and offer.
2. Every offer references an existing service and provider.
3. Every listing references an existing offer.
4. Public search returns published listings only.
5. Money is represented as integer minor units plus an ISO-style three-letter currency code.
6. Availability includes an explicit IANA time zone.
7. Locale, country, currency, and time zone are explicit; never infer them from a user's language or IP.
8. Verification, ranking, sponsorship, payment, booking, and settlement remain separate bounded contexts.
9. Preserve source identifiers and provenance when legacy catalog records are connected; reconciliation must precede any migration or merge.
10. Prefer hide/archive over destructive deletion so references and audit history remain intact.
