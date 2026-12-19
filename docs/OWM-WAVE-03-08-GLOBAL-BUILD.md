# One World Matrix — Waves 03 to 08 (Consolidated Build)

## Purpose

This release is an additive expansion of the existing Matrix platform. It does not replace the legacy OWM route chain, the existing Matrix identity/tenant/catalog/booking modules, the canonical service taxonomy, or the Wave 02 Operations Center and connector adapters.

The installer creates a file-level backup and rollback manifest, installs the new API/UI/schema layer, mounts the new API below `/api/platform/expansion`, and leaves the active server process untouched. The database migration is additive and idempotent. Project tests, audits and scans remain deferred until the final project completion stage, as requested.

## Wave map

### Wave 03 — Identity & Business Infrastructure

- Reuses the existing Matrix account authentication, session token, workspaces, tenant membership, role/permission and team model.
- Adds an extended account profile and explicit versioned consent records.
- Adds an account dashboard with workspace-aware context.
- Existing password hashing and session revocation remain the authentication base; this release does not invent an email-delivery or password-reset provider.

### Wave 04 — Global Marketplace

- Favorites for published listings.
- Review submission requires a completed Matrix booking; reviews enter `pending` moderation and are not published automatically.
- Quote requests are connected to the exact listing and offer and can be answered by an authorized workspace member.
- Existing service catalog, provider profiles, offers, listings and availability remain the primary marketplace objects.

### Wave 05 — Orders & Fulfillment

- Adds an order aggregate separate from the existing booking aggregate.
- Supports fixed-price and free active offers; quote-based and “from” prices must use the quote workflow before checkout.
- Supports customer cancellation before payment and seller fulfillment state changes with event history.
- An order being placed is not evidence that funds were captured or that delivery has completed.

### Wave 06 — Commerce & Finance

- Adds provider-neutral payment intents, invoices, subscriptions and ledger data structures.
- Payment intents remain `awaiting_provider_activation` until a payment provider, legal account, commercial agreement, webhook and settlement workflow are activated.
- This release does not collect card data, expose provider secrets, capture money, issue refunds or create spendable wallet balances.
- Ledger posting remains an internal financial-control capability for the later payment activation phase; no unbalanced or simulated entries are generated.

### Wave 07 — Communications & AI Orchestration

- Adds conversations and messages between a customer and the seller workspace, with in-app notifications.
- Adds user-owned support tickets and ticket messages, plus outbox jobs for future support operations.
- Adds assistant task intake and status tracking. Tasks explicitly remain `awaiting_ai_provider_activation`; the platform does not pretend to have generated an AI answer without a configured model provider.

### Wave 08 — Trust, Safety & Integration Operations

- Adds user-submitted trust reports and business/provider verification cases.
- Verification cases enter human review; submission is not an approval, regulatory licence check or identity guarantee.
- Adds a provider-neutral connector registry with capability and commercial-gate metadata. Registry rows are seeded as `planned` and are not marked live by the presence of environment variables.
- Adds schema foundations for webhook event idempotency, an internal outbox and request idempotency. No background worker or external provider activation is started by this release.

## New Control Center

Open: `/platform/control-center.html`. The page includes account/profile editing, saved listings, quote requests, fixed/free order creation, completed-booking reviews, first-contact conversations, order payment-intent preparation, messaging, notifications, support tickets, trust reports, verification submissions and connector visibility.

The page reads the existing `sessionStorage` key `matrix_token`, shared with the main Matrix platform page when opened in the same browser tab. If the session is absent, it directs the user to the existing platform sign-in flow.

## API surface

All new endpoints are under `/api/platform/expansion` and use the existing Matrix bearer session:

- `GET /capabilities`
- `GET /dashboard`
- `GET|PUT /account/profile`
- `POST /account/consents`
- `GET|POST /favorites`, `DELETE /favorites/:listingId`
- `GET /listings/:listingId/reviews`, `POST /reviews`
- `GET|POST /quotes`, `PATCH /quotes/:quoteId`
- `GET|POST /orders`, `POST /orders/:orderId/cancel`, `POST /orders/:orderId/fulfillment`
- `POST /orders/:orderId/payment-intents`
- `GET|POST /conversations`, `GET|POST /conversations/:conversationId/messages`
- `GET /notifications`, `POST /notifications/:id/read`
- `GET|POST /support/tickets`, `GET|POST /support/tickets/:ticketId/messages`
- `POST /assistant/tasks`, `GET /assistant/tasks`
- `POST /trust/reports`
- `GET|POST /verification/cases`
- `GET /integrations/registry`, `GET /readiness`

## Database and deployment boundary

The schema migration uses the existing shared PostgreSQL pool and the `matrix_schema_migrations` registry. If `DATABASE_URL` is unavailable or the existing Matrix baseline is missing, the code/UI installation still completes and records the database schema as deferred. The migration does not change or drop existing OWM tables or data.

The installer deliberately does not restart Node, run `sv up`, kill old processes, restart PostgreSQL, activate Production Assurance, run tests, or start provider workers. This preserves the currently serving process and avoids duplicating the server while the Termux service manager state is being reconciled during the final runtime cutover.

## Canonical taxonomy

- Existing canonical service definitions: **620**.
- Additional service types: **487**.
- These are taxonomy counts, not provider listings or live offers. Live marketplace results still require actual provider/business listings and valid offer state.

## Completion terminology

- **Build installed:** code, UI and migration package are installed.
- **Integration ready:** provider accounts, credentials, commercial rights, event signatures, fulfillment mapping, support operations and settlement rules are configured.
- **Production live:** real provider operations are activated, monitored and supported.

Waves 03–08 deliver the consolidated build and integration foundations. They do not claim that payments, AI execution, KYC, webhooks or third-party provider operations are live.
