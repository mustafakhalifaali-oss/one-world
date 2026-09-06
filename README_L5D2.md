# L5-D.2 — Guided Options to Real Runtime Mapping

Baseline is V11 + 285. This patch changes only `app/js/platform-v11.js` and the test script. V11 CSS is included only as an integrity reference; it is not modified by the patch.

Purpose: map service-specific guided selections to the existing `/api/service-action` contract for the first Tier-A services, while keeping country/city optional and removing any previous-run counter from the service workspace.
