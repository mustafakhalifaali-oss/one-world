# One World L4-H — Education / Government / Health Coverage

## Scope

This increment replaces broad generic search for a focused subset with source-specific capabilities:

- `health-health`, `health-nurses-home-care`, `health-mental-wellbeing`, `health-vision`, `health-medical-services` → WHO Health Topics (`LIVE_CONTENT`).
- `education-knowledge-learning` → UNESCO Institute for Statistics Data API (`LIVE_DATA`).
- `safety-government`, `safety-visas-documents`, `travel-visas-immigration` → curated official-source registry (`OFFICIAL_SOURCE`).

## Important limits

- WHO integration is informational/content-oriented. It is not a diagnosis or treatment engine.
- UNESCO UIS integration exposes internationally comparable education statistics, not course or scholarship listings.
- The official-source registry is intentionally curated and does **not** claim global government coverage yet. Unknown countries return only applicable global sources rather than inventing a government URL.

## Verification

Static syntax, module loading, launch-capability mapping, and the 110-service count were verified locally. Direct internet calls to WHO/UNESCO could not be executed in this container because outbound DNS is unavailable; runtime verification must occur in the project's deployment environment.
