# One World Matrix — L5-V7 Served UI / Cache Integrity

This patch fixes the situation where L5 patches were present on disk but the browser still served an older UI.

Key changes:
- `app/index.html` is the served V7 entry.
- V7 CSS/JS are explicitly versioned.
- localhost development unregisters legacy Service Workers and clears caches once.
- server emits `X-One-World-Build: L5-V7`.
- added a served-UI regression test against the live server.
- no L4 backend registries or service catalog is removed.

Development localhost deliberately does not register a Service Worker; the server sends Clear-Site-Data on the root response to prevent stale UI from surviving iterative development.
