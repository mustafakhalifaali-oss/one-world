# OWM Catalog Reconciliation Plan

## Objective
Reconcile legacy catalog sources (including historical V6/V7/V8 layers and differing counts) into a governed canonical catalog without losing source records or service coverage.

## Canonical entities
- `catalog_domains`: top-level domains.
- `catalog_categories`: hierarchical classification.
- `services`: canonical service definitions.
- `service_versions`: versioned descriptions and schema metadata.
- `service_source_records`: provenance links to every legacy source record.
- `providers`: provider identities and verification states.
- `provider_offers`: provider-specific offer, price, area, availability and terms.

These are logical target entities, not an instruction to create tables before mapping the existing schema.

## Reconciliation workflow
1. Inventory all catalog tables, files, seeds and runtime sources.
2. Record source identifier, source version, locale, domain, category and status.
3. Normalize identifiers and text without discarding original values.
4. Generate candidate duplicate groups; do not auto-merge ambiguous records.
5. Assign canonical service IDs and retain all source mappings.
6. Validate domain/category/service coverage against the legacy inventory.
7. Run old and new reads in parallel where feasible.
8. Switch reads behind a feature flag after parity checks.
9. Archive obsolete representations only after measured stability and a rollback window.

## Required invariants
- No source record is deleted during reconciliation.
- Every canonical service can be traced to its source records.
- Every merge has a deterministic rule or a reviewed decision.
- Unknown fields and locale-specific content are preserved until mapped.
- Catalog counts are reported by source, status and unique canonical entity; raw totals must not be compared as if they were the same metric.
