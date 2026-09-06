# One World Matrix — L5-M.2 Real Provider Execution Expansion

V11 + 285 remains the canonical UI baseline. This patch adds only backend provider execution infrastructure.

- Explicit provider-family router for all 285 catalog services.
- `/api/providers/coverage` exposes family and configuration state.
- `/api/providers/execute?service=...` provides a common execution endpoint.
- Internal platform capabilities are never sent to an external provider.
- No service is relabeled LIVE solely because a provider family exists.
- Existing UI files are untouched.
