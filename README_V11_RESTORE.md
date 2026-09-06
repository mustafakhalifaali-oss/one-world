# One World Matrix — V11 UI Restoration

This patch restores the approved V11 platform UI shell only.
It does not alter the backend, provider registries, 110-service catalog, API contracts,
repository/database layers, business data, authentication, or service execution code.

Restored files:
- app/index.html
- app/css/platform-v11.css
- app/js/platform-v11.js
- app/sw.js
- scripts/phase33-l5-v11-platform-ux-test.js

Do not combine this patch with L5-C.3 or later experimental UI patches.
