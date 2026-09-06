# L5-M.12 — Provider Activation Wave 1

Adds a protected engineering endpoint for the first high-value activation wave (P0/P1), with provider-gated execution.

## Endpoints

- `GET /api/providers/activation/wave1`
  - Protected by the existing activation-control policy.
  - Defaults to the top P0/P1 candidates.
  - `probe=1` performs lightweight provider connectivity probes before execution.
  - Persists truthful E2E verification states to `database/data/provider-e2e-verification.json`.

- `GET /api/providers/activation/wave1/blockers`
  - Returns current P0/P1 blockers from the activation/readiness model.

## Truthful states

`VERIFIED_LIVE`, `UNCONFIGURED`, `PROVIDER_UNAVAILABLE`, `PROVIDER_TIMEOUT`, `PROVIDER_ERROR`, `PLATFORM`, `UNWIRED`.

## Important

This patch does not change the V11 UI, the 285-service catalog, or credentials. A provider is never considered live merely because it is configured.

The wave runner performs a connectivity pre-check only when `probe=1`. Credentialed probes inject API keys only at runtime and never return the key in API responses.
