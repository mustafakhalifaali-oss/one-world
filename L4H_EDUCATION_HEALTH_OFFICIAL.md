# One World L4-H — Education / Health / Official Coverage

- Education books/resources: Open Library primary, Crossref secondary.
- Health emergency information: WHO Emergencies health topics.
- Government / Visa: existing official source registry remains authoritative; this patch does not fabricate global government endpoints.

Provider constraints:
- Open Library is intended for human-facing, low-volume book discovery and asks applications to identify themselves with a User-Agent/contact. It is not intended as a high-traffic commercial backend; cache responses and plan a production catalog strategy before scale.
- WHO emergency health topics provide informational content, not local emergency dispatch or medical diagnosis.
