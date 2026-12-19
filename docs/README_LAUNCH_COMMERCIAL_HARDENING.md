# One World Technologies — Launch Commercial Hardening

## Purpose
One idempotent patch for the transition from V11 prototype/runtime breadth to launch-ready commercial execution.

### Runtime fixes
- Preserves V11 UI/HTML/CSS and 285-service catalog.
- Normalizes canonical `platform-v11.css?v=11` and `platform-v11.js?v=11` entry references.
- Repairs known async route dispatch hazards for provider activation impact/connectivity when the stale form is present.
- Does not delete backups or legacy files.

### Commercial payment rail
Adds a Stripe payment route without claiming that production payments are active by default:
- `GET /api/payments/status`
- `POST /api/payments/checkout`
- `POST /api/payments/webhook/stripe`

The checkout path is marketplace-oriented by default and requires a connected account for the seller/business. It creates a Stripe-hosted Checkout Session with a platform application fee and destination transfer when the seller is onboarded.

Production readiness requires:
1. A permitted legal/merchant entity and a Stripe account eligible for the intended markets.
2. Seller/business onboarding and a valid connected account for each transacting provider.
3. `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` configured securely.
4. Public HTTPS webhook endpoint.
5. Successful end-to-end test transaction, webhook receipt, order update, transaction ledger entry, commission recognition, and payout reconciliation.

No credentials are included in this package.

## Verified terminology
`LIVE_SEARCH`, `LIVE_DISCOVERY`, `LIVE_DATA`, and `LIVE_CONTENT` describe runtime capabilities. They do not mean money was collected.

`transactional=true` should be treated as production-verified only after a real provider transaction and webhook have succeeded.

## Usage
From the project root:

```bash
node scripts/apply-launch-hardening.js
node --check backend/server.js
node --check backend/routes/payments.js
```

Then restart the existing server using the project's normal launch script.
