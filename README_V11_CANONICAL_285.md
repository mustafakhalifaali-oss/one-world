# One World Matrix — V11 Canonical 285 Baseline

This patch is built from the user's current baseline and restores one canonical frontend entry:
- app/index.html -> V11
- app/css/platform-v11.css
- app/js/platform-v11.js
- app/data/services.js -> 285 catalog services (110 operational + 175 expansion)
- app/data/service-translations.js

No backend/provider files are replaced.
No prior frontend V4-V10 script is referenced by the entry page.
The V11 service rail renders all services in each domain and supports horizontal navigation.
