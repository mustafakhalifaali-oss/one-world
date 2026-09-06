# One World Matrix — L5-M.4 Provider Coverage Activation

This is a **backend-only** patch for the fixed V11 + 285 baseline.

## Scope
- Adds `/api/providers/activation` for per-service activation truth.
- Adds explicit adapters for specialized providers already present in the project.
- Makes `/api/providers/execute` able to reach those specialized adapters through the provider family router.
- Keeps internal platform services as `PLATFORM` rather than routing them to external providers.
- Does **not** modify V11 HTML/CSS or redesign the frontend.

## States
- `EXECUTABLE`: a configured provider path is available in the current environment. This does not guarantee an external request will succeed.
- `UNCONFIGURED`: provider family exists but credentials/configuration are missing.
- `PLATFORM`: internal One World capability.
- `UNWIRED`: no provider family mapped.

## Specialized adapters
- Weather → Open-Meteo
- Currency → Frankfurter
- Books → OpenLibrary
- Research → Crossref
- Education statistics → UNESCO UIS
- Scholarships → Scholarship API
- Macro finance → World Bank
- Jobs → SerpAPI Jobs
- Hotels → SerpAPI Hotels
- Flights → SerpAPI
- Health discovery → Geoapify
- Government/Visa → Official Source Registry

No provider is marked LIVE solely from this classification.
