# OWM Catalog Experience Foundation

## Discovery surface

1. **Global search** — one search entry for services, businesses, offers and opportunities, with type-aware results.
2. **Domain landing** — bilingual category title, child categories, popular services and active listings in the selected market.
3. **Service detail** — canonical description, eligibility, required inputs, supported fulfilment modes and provider offers.
4. **Offer detail** — provider identity, localized listing, price transparency, availability, service coverage, terms and trust signals.
5. **Provider workspace** — draft service/offer management, listing publication request, prices, time windows and performance.

## UI rules

- Separate platform service definitions from provider offers. A provider does not create a duplicate global service definition for every listing.
- Show prices only with explicit currency and pricing semantics (`fixed`, `from`, `quote`, `free`).
- Show availability in local time with timezone context.
- Distinguish identity verification, business verification, content moderation and transaction protection; never collapse them into one generic badge.
- Use Arabic/English localization and logical CSS properties so RTL does not require a second layout implementation.
- Keep empty, loading, unavailable, draft and suspended states distinct.
- Do not display fake ratings, invented coverage, payment guarantees or unsupported partner logos.
