# L4-L Database Status Route Fix

## Purpose
Mount the database status route that was added by L4-L but was not registered in `backend/server.js`.

## Expected runtime
`GET /api/database/status` returns HTTP 200 in JSON development mode and exposes only non-secret database state.

Example:

```json
{
  "database": {
    "driver": "json",
    "mode": "json",
    "productionGrade": false,
    "configured": true,
    "runtimeReady": true,
    "reason": null
  }
}
```

No credentials or connection strings are returned.
