# L4-F2 — Provider Specialization Execution

This batch adds three truthful specialized paths:

- `global-weather` → Open-Meteo forecast (`LIVE_DATA`), commercial endpoint/key or a configured self-hosted Open-Meteo base required for production use.
- `education-education-scholarships` → ScholarshipAPI (`LIVE_SEARCH`), API key required to enable.
- `work-finance` → World Bank indicator data (`LIVE_DATA`), public provider path with country/indicator parameters.

No service is promoted to a transactional capability without a transactional backend.
Optional-key providers return an explicit disabled state when not configured; they do not fabricate results.
