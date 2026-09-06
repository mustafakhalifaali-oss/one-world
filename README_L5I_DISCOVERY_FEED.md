# L5-I.1 — Discovery Feed Data Plane

This patch adds the backend discovery-feed data plane without changing the V11 visual shell.

- `GET /api/discovery/feed`
- personalized ordering when an authenticated user has saved services
- live capability entries are labelled `LIVE`
- official entries are labelled `OFFICIAL`
- catalog entries remain `DISCOVERY`
- no synthetic engagement metrics
- deduplicated feed items
- optional `limit`, `domain`, and `q` filters

The patch does **not** add new CSS/HTML and does not redesign V11.
