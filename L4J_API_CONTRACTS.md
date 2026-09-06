# One World Matrix — L4-J API Contract & Reliability Foundation

L4-J stabilizes the platform API surface without breaking existing routes.

## Contract version
- API major version: `1`
- Contract version: `1.0.0`
- Existing `/api/*` endpoints remain supported.
- New versioned aliases are available under `/api/v1/*`.

## Versioned endpoints
- `GET /api/v1/health`
- `GET /api/v1/readiness`
- `GET /api/v1/services`
- `GET /api/v1/discovery`
- `GET /api/v1/commerce/search`
- `GET /api/v1/providers/status`
- `GET /api/v1/service-action`
- `GET /api/v1/contracts`

## Stability rules
1. No provider credentials are exposed in API responses.
2. Validation failures use HTTP `422` and `code=VALIDATION_ERROR` on v1 endpoints.
3. Unknown v1 routes use HTTP `404` and `code=NOT_FOUND`.
4. Every response receives `X-Request-ID`, `X-API-Version`, and `X-Contract-Version` headers.
5. Existing unversioned routes remain available for compatibility.

## Important limitation
This phase does not migrate the JSON persistence layer to a managed production database. L4-I still blocks production launch until an external production database, off-host backups, restore drills, HTTPS/hosting, and external monitoring are verified.
