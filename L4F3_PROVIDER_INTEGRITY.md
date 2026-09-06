# L4-F3 — Provider Integrity & Production Guards

This stage does not pretend that optional providers are globally complete.

- Open-Meteo free API is non-commercial; production requires a commercial key/endpoint or a self-hosted deployment.
- ScholarshipAPI is currently live for Australia and New Zealand; broader country coverage is still expanding.
- Crossref is public but production usage should identify the application with `CROSSREF_MAILTO` and respect its rate/concurrency limits.
- World Bank is scoped to macro-economic indicators, not consumer banking or personal finance transactions.

The `/api/providers/status` endpoint exposes provider readiness without exposing secrets.
