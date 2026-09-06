# L5-E — Account & Personal Workspace

Functional account layer inside the frozen V11 UI.

## Scope
- Sign in / create account
- Persist `accessToken` returned by the backend
- Personal workspace: profile, saved services, history, notifications, requests, orders
- Logout
- Uses existing protected API endpoints; no UI redesign

## Non-scope
- 2FA, wallet, payments, subscriptions, and document vault remain later capabilities because the current backend does not yet expose production endpoints for them.
