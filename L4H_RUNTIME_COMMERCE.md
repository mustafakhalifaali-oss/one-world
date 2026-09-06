# One World Matrix — L4-H Runtime + Commerce Patch

This patch is based on the uploaded `one-world-l4h-current.tar.gz`.

Included:
- synchronized `capabilities.json`, `discovery-registry.json`, and `launch-capabilities.json` (110/110)
- corrected obsolete Discovery tests (Google Places -> Geoapify)
- explicit global Discovery runtime test that fails on unexpected HTTP 502/5xx
- Commerce Provider Family / Orchestrator
- `/api/commerce/search` with Marketplace, local discovery, and web discovery modes
- Commerce integrity gate
- registry alignment gate
- launch-readiness audit updates

Commercial boundary:
- Marketplace is `LIVE_PLATFORM`
- external commerce remains discovery/search
- no external payment capture, inventory reservation, or fulfillment is claimed
