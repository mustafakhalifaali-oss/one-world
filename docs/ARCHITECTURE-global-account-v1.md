# One World Matrix — Global Account & Privacy Foundation V1

## Objective

Create one user identity with multiple contexts, global localization, provider-backed payments, risk-based identity verification, security controls, privacy rights, notifications and legal acceptance records.

## Core architecture

- Identity is separate from role/context.
- Personal account and provider/business context share one identity.
- Country policy is configuration-driven; never hard-code one country's assumptions into global account logic.
- Payment data is represented as provider references, not raw card credentials.
- KYC data is represented as provider case references/status; identity documents live in controlled storage or with the KYC vendor.
- Consent is append-only and versioned.
- Privacy requests are first-class workflow objects.
- Deletion is a distributed workflow, not a single SQL DELETE.
- Every sensitive action produces an audit event.

## Recommended provider strategy

1. Auth/IAM: start with a provider adapter. Supabase Auth is a pragmatic first implementation because it provides JWT auth, MFA and Postgres/RLS integration. Clerk remains a valid alternative, particularly for organization-heavy B2B workflows.
2. MFA/passkeys: TOTP + passkeys first; SMS is a recovery/verification channel, not the only high-assurance factor.
3. KYC: provider adapter for Persona / Veriff / Sumsub / Jumio class vendors. KYC is triggered by service risk, payouts, financial regulation or local law; it is not universally required for every booking or every user.
4. Payments: Stripe + Connect/Billing adapter; feature availability must be checked per merchant/connected-account country.
5. Messaging: email + SMS/WhatsApp adapters.
6. Secrets/KMS: cloud KMS + secret manager.
7. Observability: structured audit logs + application telemetry.

## Service-specific policy engine

Account policy must receive context:

`user country + residence + service category + transaction type + provider country + risk score + age + legal regime`

It returns:

`allowed + extra consent + KYC required + payment methods + tax treatment + retention + data transfer mechanism + support language`

This is the layer that makes the platform scalable to 196+ countries without pretending that one universal legal rule exists.
