# One World Matrix — L5-M.6 Provider Activation by Priority

Backend-only control-plane layer for the fixed V11 + 285 baseline.

## Route
GET /api/providers/activation/plan

Optional filters:
- tier=P0..P3
- state=EXECUTABLE|UNCONFIGURED|PLATFORM|UNWIRED
- domain=<domain id>

## Principles
- P0 prioritizes high-value/high-frequency/cross-domain services.
- Priority never implies LIVE.
- Activation truth remains EXECUTABLE, UNCONFIGURED, PLATFORM, or UNWIRED.
- No V11 UI or CSS files are modified.
