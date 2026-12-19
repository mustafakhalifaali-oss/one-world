# One World Matrix — Module Architecture

## Architecture decision
Use a modular monolith as the current target. Domain modules have explicit ownership and contracts while sharing the existing deployment and PostgreSQL infrastructure. Extract services only when measurable scaling, reliability, team-ownership or deployment needs justify the operational cost.

## Shared platform capabilities
Identity, authorization, audit, localization, country/currency configuration, feature flags, notifications, observability and integration adapters are shared capabilities. A module must not bypass central authentication or invent its own user identity model.

## Domain boundaries
- Identity: authentication, sessions and account recovery.
- Users: individual profiles and preferences.
- Businesses: organizations, branches and staff relationships.
- Authorization: roles, permissions and resource scopes.
- Catalog: canonical categories and service definitions.
- Providers: provider identity, eligibility and service areas.
- Marketplace: provider-specific offers/listings and discovery.
- Commerce: product catalog, stores and inventory.
- Orders: order lifecycle and fulfillment state.
- Bookings: availability and reservations.
- Subscriptions: plans, entitlements and billing periods.
- Pricing: price rules, fees and commissions.
- Payments: payment-provider orchestration and transaction state.
- Ledger: immutable financial postings and reconciliation.
- Loyalty: non-cash points and rewards, separate from money.
- Messaging/Notifications: communication and delivery channels.
- Search/Geolocation: discovery indexes and place resolution.
- AI: permission-aware orchestration over approved APIs.
- Analytics: reporting and operational metrics.
- Security/Admin: governance, moderation, audit and administration.
- Integrations: external provider adapters, webhooks and developer APIs.

## Catalog invariants
1. A Service is a canonical definition of what can be provided.
2. An Offer/Listing is a provider-owned commercial instance of a Service.
3. Price, availability, location, terms and fulfillment belong to the Offer, not the canonical Service.
4. A service being present in the catalog does not imply that a provider is available.
5. Provider verification and regulatory credentials are jurisdiction-specific states with evidence and expiry where applicable.

## Compatibility and migration
- PostgreSQL remains authoritative for transactional records.
- Do not infer a canonical catalog solely from row counts or version labels.
- Preserve source IDs and provenance during catalog reconciliation.
- Use additive migrations, explicit backfills, validation, and rollback plans.
- Keep legacy readers/adapters until dependent workflows have migrated.
- Never delete legacy catalog records as a shortcut for deduplication.

## Operational truth
Every user-visible capability must report its actual state: available, limited, coming soon, or unavailable. Configured credentials do not prove an integration is live. Sandbox transactions are never represented as settled cash.

## Module manifest status
The `planned` status in `backend/platform/module-manifest.json` records intended architecture only. It does not assert that the corresponding business workflows are implemented or enabled.
