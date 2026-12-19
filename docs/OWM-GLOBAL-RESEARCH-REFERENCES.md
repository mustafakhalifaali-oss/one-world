# OWM Global Platform — Engineering Research References

Research checked on 9 December 2026. These sources inform design decisions; they are not proof of an OWM commercial partnership or active API connection.

| Area | Reference | Relevance / constraint |
|---|---|---|
| Multi-domain commerce | https://github.com/medusajs/medusa | Modular commerce primitives, workflows and providers. Public repository describes an MIT core plus separately licensed enterprise packages. Used as an architecture reference, not installed as a duplicate platform runtime. |
| Search | https://github.com/meilisearch/meilisearch | Self-hosted full-text, semantic and hybrid search; MIT community engine, with licensing distinctions for enterprise functionality. Deferred until PostgreSQL search is inadequate. |
| Real estate standards | https://www.reso.org/reso-web-api/ | RESO provides API/data standards. MLS inventory and access credentials come from the MLS/data provider, not RESO. |
| FX data | https://frankfurter.dev/ | Reference rates from official/central-bank sources; not transaction execution or settlement. |
| Security verification | https://owasp.org/www-project-application-security-verification-standard/ | ASVS 5.0.0 secure-development and application-control verification baseline. |
| API security | https://github.com/OWASP/API-Security | OWASP API Security Top 10 risks and secure API design guidance. |
| Vector search | https://github.com/pgvector/pgvector | Optional PostgreSQL-native vector search for later semantic retrieval, contingent on database extension availability and operational value. |
| Geospatial UI | https://github.com/maplibre/maplibre-gl-js | Open-source vector map rendering reference; a map provider/tile source and its terms are still required. |
| Geocoding policy | https://operations.osmfoundation.org/policies/nominatim/ | The public Nominatim endpoint is capacity-limited: maximum one request/second, identifiable User-Agent/Referer, attribution and caching; it is not an unrestricted production geocoder. |
| Durable workflows | https://github.com/temporalio/temporal | Durable workflow reference for complex long-running operations. Not added now because it creates a separate service/runtime before OWM needs it. |

Search scope included official project pages and public GitHub repositories for the relevant domains. It is not a claim that every website worldwide, private repositories, private company documentation, or private Claude conversations were searched or accessed.

## Verified constraints used in this build

- RESO explicitly states that it provides standards, not MLS inventory or credentials; MLS/data access must be obtained from the local MLS/data provider under its licensing and credential process.
- Frankfurter describes its output as reference exchange rates from central banks and official sources. These are not executable payment, remittance or settlement quotes.
- The public OpenStreetMap Nominatim endpoint is capacity-limited and requires a maximum rate of one request per second, application identification, attribution and caching. OWM should use a commercial or self-hosted geocoding service for production scale unless the published service policy is deliberately met.
- OWASP ASVS 5.0.0 is the current stable verification baseline referenced here; the OWASP API Security Top 10 documents API-specific risks such as object-level authorization, authentication and unrestricted resource consumption.
- pgvector can keep vector data inside PostgreSQL, while Meilisearch provides a separate full-text/semantic/hybrid search engine. Neither is added as a mandatory runtime dependency in this package; OWM keeps PostgreSQL authoritative and can adopt a dedicated index when actual search scale requires it.

