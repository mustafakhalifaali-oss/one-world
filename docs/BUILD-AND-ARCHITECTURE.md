# One World Matrix — New Global Platform Build

This build adds a new, separately namespaced platform surface while retaining all legacy OWM services and tables.

## Delivered layers

1. **New identity** — independent accounts, credentials, sessions, login, registration and logout. Legacy identity is not reused by `/platform/`.
2. **Password security** — Node.js `scrypt` (N=65536, r=8, p=2) with per-password random salt, opaque bearer sessions, SHA-256 token digests at rest, and constant-time derived-key comparison.
3. **Workspace tenancy** — personal, provider and business workspaces, each with its own tenant identifier.
4. **RBAC** — owner, admin, publisher, provider and member roles mapped to explicit permission codes.
5. **Provider profiles** — new provider profiles and workspace ownership, with verification state explicitly `unverified` until a real KYC process is connected.
6. **Business profiles** — separate business organizations and workspace membership.
7. **Global taxonomy** — 40 existing approved domain definitions seeded into the new namespace without overwriting existing rows.
8. **Service catalog** — tenant-owned services, service types, category, geography and lifecycle status.
9. **Offers and pricing** — fixed/from/quote/free models; monetary values use integer minor units and explicit ISO currency code.
10. **Listings and publication** — service + offer are draft until authorized publication changes the service, offer and listing lifecycle atomically.
11. **Availability** — time-zone-aware windows with capacity and booked-count constraints.
12. **Bookings** — customer requests and seller-side state transitions, with slot row locking and capacity decrement on cancellation.
13. **Tenant isolation** — all tenant-owned reads/writes include scoped SQL and PostgreSQL RLS policies; request transactions set local account/tenant context.
14. **Native HTTP integration** — routes plug into the existing `http.createServer` dispatch chain. No Express Router is introduced.
15. **Single PostgreSQL pool** — `backend/platform/matrix/db/index.js` calls the existing `backend/core/postgres.getPool()` and never creates a second pool.
16. **New UI** — separate responsive Arabic-first experience at `/platform/`, with discovery, search, auth modal, provider/business workspaces, service/offer creation and booking views.
17. **Team management** — add existing accounts to a workspace and assign scoped roles; owner-only admin assignment.
18. **Operational tests** — validation, password handling, pricing rules, schema isolation and route namespace tests.

## Route map

- `GET /api/platform/health`
- `POST /api/platform/auth/register`
- `POST /api/platform/auth/login`
- `POST /api/platform/auth/logout`
- `GET /api/platform/me`
- `GET /api/platform/domains`
- `GET /api/platform/services?q=&category=&country=&limit=`
- `GET /api/platform/workspace/services?tenantId=`
- `POST /api/platform/providers`
- `GET /api/platform/provider/portal?tenantId=`
- `POST /api/platform/businesses`
- `GET /api/platform/business/portal?tenantId=`
- `POST /api/platform/services`
- `POST /api/platform/services/:serviceId/offers`
- `POST /api/platform/listings/:listingId/publish`
- `POST /api/platform/listings/:listingId/availability`
- `POST /api/platform/bookings`
- `GET /api/platform/bookings?tenantId=`
- `POST /api/platform/bookings/:bookingId/status`
- `GET /api/platform/team/members?tenantId=`
- `POST /api/platform/team/members` (member must already have an account)
- `PATCH /api/platform/team/members/:membershipId`

## Data and security boundaries

All new storage uses `matrix_*` tables. This migration does not drop, rename, or rewrite existing OWM tables. The migration has a checksum guard. Existing PostgreSQL pool lifecycle and shutdown remain owned by `backend/core/postgres.js`.

New passwords use `scrypt` because it is available in the installed Node runtime without adding a dependency. Argon2id is generally preferred by OWASP where an audited implementation is available; it can be adopted later with a controlled password-hash upgrade path. Email verification and outbound email are not claimed as operational: accounts are explicitly returned with `emailVerified: false` until an email delivery/verification provider is connected. Provider/business verification remains `unverified` until KYC is integrated.

Bookings create a request only. The payment status is `not_requested`; no card/bank payment is captured and no financial service is represented as active.

## Runtime

The existing server is a native Node HTTP server, not Express. The wiring script inserts a native asynchronous handler in the route dispatch chain before legacy compatibility routes and before static/404 handling. The UI is served through the existing static file handler from `app/platform/index.html`.

## Full delivery sequence in this bundle

1. New account registration and login namespace.
2. Salted password derivation and account lockout counters.
3. Opaque bearer sessions with server-side revocation.
4. Personal workspace created at registration.
5. Independent provider workspace and provider profile.
6. Independent business workspace and business profile.
7. Workspace memberships and scoped roles.
8. Permission catalogue and role-to-permission mapping.
9. PostgreSQL row-level security for tenant-owned records.
10. Transaction-local account and tenant context.
11. Global taxonomy and public discovery endpoints.
12. Draft service creation.
13. Offer creation and pricing validation.
14. Listing creation and atomic publication.
15. Time-zone-aware availability and capacity.
16. Customer booking requests.
17. Seller confirmation, decline, completion and cancellation lifecycle.
18. Workspace team membership and role management.
19. Native HTTP route integration and single-pool reuse.
20. New discovery and workspace web interface.

## Additional API actions

- `GET /api/platform/listings/:slug` returns the public listing detail and remaining future slots.
- `POST /api/platform/listings/:listingId/availability` adds a future availability window.
- `POST /api/platform/team/members` adds an already-registered account to a workspace.
- `PATCH /api/platform/team/members/:membershipId` changes a non-owner member's role or membership status. Owner membership is protected; ownership transfer is intentionally not exposed in this initial operating surface.

## Honest production boundary

This is a functional foundation for identity, multi-tenant workspaces, catalog publishing, availability and booking requests. It does not claim that email verification, KYC checks, payment capture, refunds, outbound email/SMS, or regulated financial services are live. New accounts report email as unverified; new provider and business profiles report `unverified`; bookings begin with `payment_status = not_requested`. The browser keeps the bearer token in `sessionStorage`, so this is a first operating UI rather than a final hardened identity experience. A later security release should move to secure HttpOnly cookies or another reviewed token-delivery pattern, add CSRF controls where applicable, and connect email verification and KYC providers.
