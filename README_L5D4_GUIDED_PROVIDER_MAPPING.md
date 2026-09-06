# L5-D.4 — Guided Options → Provider Mapping

Baseline: V11 + 285 services.

No V11 visual redesign is included.

Behavioral changes only:
- Removes implicit first-option selection from guided service option chips; users choose explicitly.
- Converts selected service-specific options into normalized runtime parameters.
- Passes meaningful guided selections into existing provider queries where supported.
- Adds a transparent secondary semantic-web route for health specialty/procedure selections when SERPAPI is configured; Geoapify remains the preferred local-place baseline otherwise.
- Country remains globally sourced from the existing 195-country catalog; city remains optional.
- The user does not need to type the service query.

Truthfulness rule: an option is never labelled as a provider-side facet unless the selected provider actually applies it. Fallback modes are returned explicitly.
