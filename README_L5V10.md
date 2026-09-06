# One World Matrix — L5-V10 Global Platform Shell

This patch is built from the current `one-world-current.tar.gz` baseline.

## Purpose
Replace the competing/duplicated V4-V9 frontend shells with one coherent product shell while preserving the existing backend, 110-service catalog, business plans, capability APIs, localization catalogs and provider layer.

## Product rules implemented
- One World Matrix identity is primary; travel is one domain, not the homepage identity.
- Account / Business / Language / Currency are visible in one utility group.
- 13 domain sections are represented with service counts.
- 110 services are shown as actual service cards, not only a number.
- Live section uses real service IDs and `/api/service-action` when opened.
- Service workspace opens in-page instead of hash-jumping to the top/bottom.
- Existing legacy frontend scripts are not loaded by the new entrypoint.
- Development localhost does not register a service worker, reducing stale UI risk.
- 110 is the truthful core service count; the UI does not claim 145 services.

## Apply
```bash
cd ~/one-world
tar -xzf /sdcard/Download/one-world-l5-v10-global-platform-shell.tar.gz
pkill -f "node backend/server.js" 2>/dev/null || true
nohup node backend/server.js > backend.log 2>&1 < /dev/null &
sleep 3
node scripts/phase32-v10-platform-shell-test.js
```

Open the development site:
`http://127.0.0.1:3000`

Do not change `DATABASE_DRIVER`.
Do not reapply earlier L5 patches.
