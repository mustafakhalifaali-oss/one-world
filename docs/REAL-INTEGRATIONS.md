# One World Matrix — Real integration layer

## Enabled without credentials

- **Wikimedia Commons**: server-side image search through the MediaWiki Action API. The integration requests `imageinfo` and `extmetadata`, filters images unless both license name and license URL are present, caches results, applies per-IP rate limits, and displays author/source/license credits. Commons documents `imageinfo` and notes that `extmetadata` is expensive, so OWM requests a small result set. https://www.mediawiki.org/wiki/API:Imageinfo
- **Frankfurter**: reference FX rates through `/v2/rates` and a currency catalogue through `/v2/currencies`. No API key is required. Rates are reference rates published once or a few times per day, not cash, card, bank, payment, or guaranteed transaction quotes. https://frankfurter.dev/

## Optional credentials

- **Unsplash API**: set `UNSPLASH_ACCESS_KEY` after registering an application. The integration uses API-returned `photo.urls` unchanged, keeps the key on the server, and displays Unsplash and photographer attribution with referral links. Follow https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines
- **Amadeus Flight Offers Search**: set `AMADEUS_CLIENT_ID`, `AMADEUS_CLIENT_SECRET`, and optionally `AMADEUS_API_ENV=test` (default) or `production`. The adapter uses OAuth2 Client Credentials and `/v2/shopping/flight-offers` for flight-offer search. It does not issue tickets, create bookings, confirm final prices, or process payments. Production ticket issuance can require an airline consolidator and local market/legal requirements. https://amadeus4dev.github.io/developer-guides/API-Keys/authorization/ and https://admin.developers.amadeus.com/self-service/apis-docs/guides/developer-guides/faq/
- **MapTiler** remains planned until `MAPTILER_API_KEY` and domain restrictions are configured; maps/geocoding APIs require a key. https://docs.maptiler.com/cloud/api/maps/
- **Payments** remain unconfigured until a licensed provider account is approved, country coverage/compliance are reviewed, and webhook processing is implemented.

## Scope and data truth

The extended catalogue contains **40 domains and 487 curated service types** in Arabic and English. These are taxonomy/discovery options, not real-time listings, verified providers, live jobs, property inventory, confirmed flight bookings, or commercial offers. Only records published by participants through existing workflows count as live offers. This expansion does not change PostgreSQL schema, old catalogue tables, legacy routes, or SnapDeploy deployment.
