# Global Compliance Controls Matrix V1

| Control | Global baseline | Representative law/regime | Product implementation |
|---|---|---|---|
| Notice / transparency | Required | GDPR, UK GDPR, LGPD, APPs, CCPA | Versioned privacy notice + purpose map |
| Access | Enabled | GDPR/UK GDPR/LGPD/CCPA etc. | DSAR workflow |
| Correction | Enabled | GDPR/UK GDPR/LGPD/CCPA etc. | Profile correction workflow |
| Deletion | Enabled with exceptions | GDPR/UK GDPR/LGPD/CCPA; Apple/Google store requirements | Distributed deletion workflow |
| Portability/export | Where applicable | GDPR/LGPD etc. | Export job |
| Opt-out / sensitive data | Where applicable | CCPA/CPRA-style regimes | Preference signals + consent ledger |
| Consent | Purpose-specific | Cookie/privacy regimes | Append-only consent records |
| International transfer | Jurisdiction-aware | GDPR/SCC etc. | Transfer mechanism policy |
| Security | Risk-based | GDPR Art. 32-style controls, ISO 27001 | IAM, encryption, KMS, logging |
| Payment card security | Provider-led | PCI DSS | Tokenized/provider refs |
| MFA | Strongly recommended | Security best practice | TOTP + passkeys |
| Account deletion | User-accessible | Apple + Google store policies | In-app + web deletion request |
| Provider/KYC | Risk-based | Financial/regulated partner rules | KYC adapter + provider onboarding |
