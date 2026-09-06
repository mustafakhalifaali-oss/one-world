# One World L4-H — Education / Health / Official Source Expansion (corrected)

This patch is built against the current L4-F3 tree and is self-contained: it includes the provider modules required by the updated service-actions route and updates the launch capability source of truth.

## Scope
- Education: UNESCO UIS data, Open Library books, ScholarshipAPI, Crossref research.
- Health: WHO health topics/emergency content and Geoapify discovery.
- Government/Visa: curated official source registry for a limited set of countries plus global sources.

## Truthfulness rules
- Official-source mappings are curated links, not proof of full national service integration.
- WHO content is informational, not diagnosis or treatment.
- Geoapify health results are local discovery/directory data, not medical advice.
- ScholarshipAPI coverage is limited and remains disabled unless its key is configured.
- Open Library requests are discovery-only and should respect its current API usage guidelines.
- UNESCO UIS is used for official education statistics/data, not institution admissions or scholarship search.
