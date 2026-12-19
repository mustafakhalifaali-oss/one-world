# OWM Architecture Principles

## System Shape
A modular monolith with explicit domain boundaries and shared infrastructure.
Modules may be extracted into independent services only when justified by
scaling, ownership, reliability or deployment requirements.

## Data Ownership
PostgreSQL remains the authoritative source for transactional platform data.
Existing schemas and records must be mapped before migration.
Legacy versions must be reconciled, not blindly overwritten.

## Catalog Domain
Service: canonical definition of a capability.
Category: classification and navigation.
Provider: entity offering a capability.
Offer/Listing: provider-specific commercial offer with price, availability,
location, terms and status.

## Financial Domain
Use immutable, auditable ledger entries and explicit transaction states.
Wallet balances must be derived from verified ledger activity.
Loyalty points must remain separate from cash balances.

## Security
Server-side authorization, least privilege, auditability, secure sessions,
secret management, rate limits and privacy by design.

## Integration Status
Every integration must distinguish configured, sandbox, active, degraded
and unavailable states. Configuration alone does not prove operational success.

## Compatibility
Prefer additive changes, versioned APIs, reversible migrations and adapters
around existing working functionality.
