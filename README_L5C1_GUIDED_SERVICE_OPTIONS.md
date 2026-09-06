# L5-C.1 — Guided Service Options

This patch preserves the V11 UI and 285-service catalog. It changes only the in-service interaction model:

- Service-specific selectable option groups replace mandatory free-text "what do you need?" fields.
- City and country remain optional contextual filters.
- Hotel dates/occupancy remain structured inputs.
- Currency uses structured base/quote currency choices.
- Service history is retained silently for future Account/History features, but no "previous runs" counter is shown to users.
- The existing `/api/service-action` flow, result rendering, save, source, and pagination behavior remain intact.

The patch does not redesign or replace V11.
