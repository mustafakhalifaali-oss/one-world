# L5-G — Wallet / Currency / Billing

This patch extends the V11+285 product without changing its visual shell.

## Includes
- Authenticated wallet endpoint with zero-balance bootstrap.
- Live exchange endpoint using the existing Frankfurter provider.
- Authenticated payment-method records with explicit `configured_pending_provider` state.
- Authenticated invoice/transaction/credit surfaces.
- Currency modal now exposes wallet/payment/invoice actions.

## Transaction honesty
No real funds are moved by this patch. Paid transaction processing remains disabled until a production billing/payment provider is connected and verified.
