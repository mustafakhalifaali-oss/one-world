# OWM Catalog API contract

Responses use `{ "success": true, "data": ... }`. Lists include `meta.page`, `meta.pageSize`, and `meta.hasMore`.

## Create service
`POST /api/v1/catalog/services`

```json
{
  "categoryId": "domain.travel_mobility",
  "slug": "airport-transfer",
  "names": { "en": "Airport Transfer", "ar": "النقل من وإلى المطار" },
  "descriptions": { "en": "Pre-booked airport transport" },
  "attributes": { "vehicleClasses": ["standard", "business"] },
  "requirements": { "pickupLocation": true }
}
```

New services begin in `draft`. Publishing them is an admin/moderation workflow and is not exposed as an unrestricted public route.

## Create offer
`POST /api/v1/catalog/offers`

```json
{
  "serviceId": "<published-service-id>",
  "title": { "en": "Private airport pickup", "ar": "استقبال خاص من المطار" },
  "summary": { "en": "Door-to-door pickup" },
  "fulfillmentMode": "onsite"
}
```

Provider identity is derived server-side from the authenticated actor, never accepted from the request body. New offers begin as `draft`.

## Listing
`POST /api/v1/catalog/offers/:id/listings`

```json
{ "slug": "private-airport-pickup-cairo", "locale": "en", "countryCode": "EG" }
```

Listings begin as `draft`; publication must be a separately authorized moderation/publishing operation.

## Price
`POST /api/v1/catalog/offers/:id/prices`

```json
{ "priceType": "fixed", "amountMinor": 125000, "currency": "EGP", "billingUnit": "one_time", "taxBehavior": "unspecified", "countryCode": "EG" }
```

`amountMinor` is an integer in the currency's minor unit. Do not assume every currency has two decimal places in client formatting.

## Availability
`POST /api/v1/catalog/offers/:id/availability`

```json
{ "timezone": "Africa/Cairo", "startsAt": "2026-12-05T08:00:00+02:00", "endsAt": "2026-12-05T09:00:00+02:00", "capacity": 1 }
```

The server stores instants as `timestamptz` and retains the declared IANA timezone for display and scheduling semantics.
