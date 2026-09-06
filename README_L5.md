# One World Matrix — L5 Live Platform Experience

## What this patch changes
- Adds a live platform status strip powered by `/api/platform/live`.
- Adds a dynamic universal-search experience that routes recognized intents to existing live service-action providers.
- Adds a discovery-style live feed and visual service cards.
- Adds 13 local visual fallbacks so service cards are never blank when external image providers are unavailable.
- Adds `/api/platform/live` runtime telemetry.
- Makes `/api/images` return a local fallback visual when Wikimedia is unavailable, without exposing secrets.
- Adds an automated L5 gate: `scripts/phase25-l5-live-platform-test.js`.

## Important truth boundaries
- The live strip reflects the running One World backend and capability registry.
- Recognized search intents call the existing service-action providers; provider/API availability still depends on configured credentials and network access.
- Local SVG visuals are presentation fallbacks, not claims of real provider imagery.
- No existing service was removed.
- `DATABASE_DRIVER=json` remains the development mode.
