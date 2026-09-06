# One World Matrix — L5-M.10 Provider Connectivity & Credential Readiness

Purpose: distinguish provider configuration readiness from actual network reachability.

New endpoint:
- GET /api/providers/connectivity
- GET /api/providers/connectivity?probe=1

`probe=1` performs lightweight network probes against configured providers. It never invents LIVE status.

States:
- blocked-by-configuration
- reachable
- unreachable
- not-probed
- registry

This patch is backend-only and does not modify V11 HTML/CSS/JS.
