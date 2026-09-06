# One World Matrix — L5-M.7 Batch End-to-End Activation

Backend-only control-plane enhancement for the fixed V11 + 285 baseline after L5-M.6.

## Scope
- Adds a local/control-plane route: `GET /api/providers/activation/batch?tier=P0&location=...&country=...&lang=...&limit=...`.
- Executes prioritized services against their existing provider-family adapters.
- Uses bounded per-provider timeout and parallel fan-out to avoid the 15-second server request timeout.
- Reports truthfully as `LIVE_CANDIDATE`, `UNCONFIGURED`, `PLATFORM`, `UNWIRED`, `PROVIDER_ERROR`, or `PROVIDER_TIMEOUT`.
- Does not mark a service LIVE merely because a provider route exists.
- No V11 HTML/CSS changes.

## Security behavior
- In development, loopback callers are allowed for local diagnostics.
- In production, set `ACTIVATION_CONTROL_KEY` and send `X-One-World-Activation-Key`.

## Verification
- `scripts/phase47-l5m7-batch-activation-test.js` verifies the P0 batch route.
