# L5-M.11 — Provider Activation Dashboard

Adds a read-only engineering dashboard endpoint over the V11 + 285 baseline.

## Endpoint

`GET /api/providers/dashboard`

Optional: `?probe=1` to run the lightweight provider connectivity probes from L5-M.10. Without `probe=1`, no external network probes are attempted.

## Purpose

Aggregate service activation state, provider configuration, readiness, connectivity, and recorded E2E verification into a single truthful view.

This does not change the V11 UI and does not mark a service LIVE solely because a provider is configured.
