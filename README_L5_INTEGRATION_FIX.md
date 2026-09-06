# One World Matrix — L5 Integration Fix

This patch fixes a real integration error in the previous L5 patch:
- The server serves `app/index.html`, not a root-level `index.html`.
- L5 files are now wired into the actual served app.
- Service-worker cache version is bumped so stale pre-L5 shells are discarded.
- L5 asset query versions are bumped to `v=2`.
- The L5 gate accepts versioned asset URLs instead of hard-coding `v=1`.
- A visible static live banner is included in `app/index.html` and updated from `/api/platform/live`.

This patch does not change the 110-service catalog, API contracts, provider boundaries, or database mode.
