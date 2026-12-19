# One World Matrix — Catalog Platform Architecture

## Bounded contexts

- **Category**: navigational taxonomy and hierarchy.
- **Service**: canonical definition of what can be requested; independent of vendors and prices.
- **Provider**: remains in the existing identity/business/provider subsystem. Catalog stores only an opaque `provider_ref`.
- **Offer**: a provider's commercial or operational proposal for a service.
- **Listing**: a localized, time-bounded publication surface for an offer.
- **Price**: a versionable offer price represented in integer minor units and an explicit currency.
- **Availability**: time windows with an explicit IANA timezone and optional capacity.

## API mount

The API is an Express-compatible middleware. Register JSON parsing before it, then mount it at `/api/v1/catalog`:

```js
const { createCatalogApi } = require('./platform/catalog/catalog-api');
app.use('/api/v1/catalog', createCatalogApi({
  pool: existingPostgresPool,
  authenticate: existingSessionResolver,
  authorize: existingPermissionChecker,
  resolveProviderRef: existingProviderIdentityResolver
}));
```

The names above are integration slots, not functions supplied by this package. Connect them to the project's existing central session, permission and provider identity implementations. Do not create a parallel login system.

`authenticate(req)` must return `{ id: string, tenantId: string }` only after validating the existing central session. `authorize(actor, scope, req)` must return literal `true` only when the actor has the requested permission. `resolveProviderRef(actor, req)` must return the provider/business identity already assigned to that actor. The client cannot choose its own provider identity.

## Routes

- `GET /categories?parentId=`
- `GET /services?q=&categoryId=&page=&pageSize=`
- `GET /services/:id`
- `GET /offers?q=&serviceId=&categoryId=&country=&page=&pageSize=`
- `GET /offers/:id`
- `POST /services`
- `POST /offers`
- `POST /offers/:id/listings`
- `POST /offers/:id/prices`
- `POST /offers/:id/availability`
- `POST /services/:id/publish` (permission: `catalog:service:publish`)
- `POST /offers/:id/activate` (permission: `catalog:offer:activate`)
- `POST /listings/:id/publish` (permission: `catalog:listing:publish`)

Writes remain disabled (503) until all three central security adapters are supplied. Writes also require scoped authorization. Physical deletion is deliberately absent; use lifecycle states and an audited archive workflow.

## Deployment sequence

1. Install the additive files.
2. Connect migration execution to the existing database connection string.
3. Apply `schema.sql` (namespaced `owm_catalog_*` tables; no legacy table alterations).
4. Seed the domain roots; inserts are idempotent and existing records are retained.
5. Mount middleware after the project's JSON parser and before its 404 handler.
6. Run the catalog tests and then test endpoints in staging before enabling production writes.

## Important boundaries

This package does not claim that payment processing, bookings, KYC, or provider verification are implemented by the catalog. It provides the discovery, offer publication, price and availability foundation. Payments and order fulfilment must be separate bounded contexts. Public reads return published records only. Database credentials remain in server environment variables, never browser code.
