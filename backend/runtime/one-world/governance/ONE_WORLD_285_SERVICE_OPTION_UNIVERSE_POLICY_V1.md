# ONE WORLD MATRIX — 285 SERVICE OPTION UNIVERSE POLICY V1

**Status:** NON-NEGOTIABLE / PRIMARY PLATFORM REQUIREMENT
**Scope:** All 285 canonical services
**Effective:** 2026-09-10

## 1. Core rule

ONE WORLD MATRIX SHALL NOT impose a fixed upper limit on the number of option groups, capabilities, sub-services, filters, attributes, structured inputs, conditional inputs, actions, or service relationships belonging to any canonical service.

The previous structural validator limits such as `minimum=3` and `maximum=10` (or any earlier 3–5/3–10 rule) are NOT product requirements and MUST NOT be used to cap the service model or UI.

## 2. Canonical service count

The platform has exactly **285 canonical services**.

This policy does NOT authorize creation of service 286 or deletion/merging of a canonical service. Newly discovered functionality must be classified as one of:

- capability of an existing service;
- option/attribute/filter/input of an existing service;
- legitimate sub-service of an existing service;
- related service relationship to another existing canonical service;
- provider-specific capability;
- country/localization-specific capability;
- conditional capability.

## 3. Completeness rule

Each service must have a **Service Option Universe**, not a small preset list.

The universe must be expanded from authoritative domain research and provider documentation and may contain any number of entries. The correct count is determined by the real domain, not by an arbitrary numeric target.

A service may therefore have fewer than 100, 100+, 500+, or any other number of real capabilities/options where justified. The platform must NEVER invent options merely to reach a numerical threshold.

## 4. Required layers per service

Each of the 285 services must be modeled across, where applicable:

1. service capabilities;
2. legitimate sub-services;
3. service types and subtypes;
4. option groups;
5. option values;
6. filters;
7. attributes;
8. structured inputs;
9. conditional inputs;
10. qualification rules;
11. location/country requirements;
12. provider capabilities;
13. execution modes;
14. result schema;
15. user actions;
16. related canonical services;
17. journey connections;
18. trust/source/freshness;
19. documents/identity/permissions;
20. payment/transaction requirements;
21. localization;
22. semantic visual assets;
23. fallback behavior;
24. monetization where applicable.

Only layers that are genuinely applicable to a service should be emitted; irrelevant layers must not be fabricated.

## 5. Semantic integrity rule

An option MUST belong to the service in which it is exposed.

Cross-service pollution is forbidden. A relationship such as Flights -> Hotels is a service relationship/journey connection, not automatically an option inside Flights.

Generic labels such as `Travel service` MUST NOT be used where a service-specific semantic model is available.

## 6. Provider/runtime rule

An option may be represented in the catalog even when a provider is not yet connected, but its operational state MUST distinguish:

- catalog availability;
- experience availability;
- provider capability;
- live execution availability;
- transaction/payment availability.

The UI/API MUST NOT advertise an unavailable transaction as executable.

Provider-specific options require provider capability validation before being presented as executable/live.

## 7. Dynamic option rule

The UI must support service-specific dynamic option sets. It MUST NOT assume that every service has the same number or shape of option groups.

The renderer must iterate the service's actual option universe and support conditional/dynamic expansion.

## 8. Validator rule

Validators must check:

- exactly 285 canonical service IDs;
- zero unknown/new service IDs;
- zero duplicate option keys inside a service;
- zero empty option groups;
- service-option semantic relevance;
- structured-input alignment;
- provider-capability alignment;
- execution/action alignment;
- transaction/payment gating;
- relationship separation;
- no generic cross-service pollution.

Validators MUST NOT fail a service merely because it has more than 10 groups/options.

`maxGroups=10`, `maxOptions=10`, or equivalent artificial ceilings are prohibited as product constraints.

## 9. Research rule

Service-option expansion must use authoritative domain/provider sources where available. Relevant standards and provider documentation are evidence, not permission to invent capabilities.

Current architectural evidence includes:
- TM Forum TMF633 Service Catalog Management API v4.0 for service catalog lifecycle;
- IATA NDC / Modern Airline Retailing for airline offer/order capabilities;
- Google Places place types for multi-type place classification and filtering;
- Geoapify Places for hierarchical categories, conditions, spatial filters and place attributes.

## 10. Primary engineering requirement

The target architecture is:

`285 Canonical Services -> Service Option Universe -> Structured Inputs -> Provider Capability -> Runtime Mapping -> Execution/Discovery -> Result -> Next Action`

The option universe is a first-class platform asset and must be treated as part of the service contract, not as decorative UI data.

## 11. Termux/deployment rule

Generated artifacts are not considered applied to the user's Termux project merely because they were downloaded.

An artifact is considered **APPLIED** only after its apply script has run against the intended project directory (normally `$HOME/one-world`), created its recovery snapshot, passed structural/runtime checks, and produced an explicit application record.

Until then its state is **GENERATED / NOT APPLIED**.

## 12. Decision

This policy supersedes any earlier option-count ceiling or baseline validator assumption.

From this point forward, work on ONE WORLD MATRIX must follow this policy unless the user explicitly changes it.
