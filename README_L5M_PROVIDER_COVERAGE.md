# One World Matrix — L5-M Provider Coverage Layer

Purpose: expand truthful provider-family routing without changing the V11 UI.

- 285 catalog services remain intact.
- 110 operational services retain their existing capability registry.
- 175 expansion services receive a provider-family classification where appropriate.
- No service is relabeled LIVE merely because a family route exists.
- `/api/providers/coverage` exposes provider-family, provider candidates, and current configuration state.
- `provider-family-router.js` routes eligible services through existing provider families.
