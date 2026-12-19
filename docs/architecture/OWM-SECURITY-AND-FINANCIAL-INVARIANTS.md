# OWM Security and Financial Invariants

## Authorization
- Enforce authorization on the server for every resource operation.
- Scope business/provider data to the authenticated principal and authorized organization membership.
- Deny by default; never trust client-supplied owner IDs or role claims.
- Audit privileged actions and sensitive state changes.

## Sessions and secrets
- Store secrets outside source control and client bundles.
- Use secure, revocable sessions with explicit expiry and rotation policy.
- Apply rate limits to authentication, recovery, search and high-cost APIs.

## Financial records
- Treat provider payment responses as untrusted until signature and state verification.
- Use idempotency keys for transaction-creating operations.
- Record immutable ledger postings; correct errors with compensating entries, not edits to history.
- Separate payment intents, provider events, settlement, refunds, disputes and ledger postings.
- Keep loyalty points separate from currency balances.
- Never show a cash balance unless it is derived from reconciled, verified ledger entries.
- Clearly label sandbox and simulated transactions.

## Regulated services
Display provider credentials, verification scope, jurisdiction, issuer and expiry only when supported by evidence. Do not imply that OWM itself licenses a doctor, lawyer, financial provider or insurance intermediary.

## Digital vault
A browser-side encryption algorithm label is not a complete security assurance. Threat modelling must cover key derivation, nonce handling, recovery, device compromise, metadata, backups and loss of recovery secrets before the vault is described as secure.
