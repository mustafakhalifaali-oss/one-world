# L5-V9 — Global Platform Experience

Rebuilds the actual served `app/index.html` as a professional platform shell instead of a document-like page. Preserves the backend and service catalog while adding compact company identity, universal search, live capabilities, domain navigation, business, finance, account, and in-page service workspace.

## Termux
Put the patch in `/sdcard/Download/one-world-l5-v9-global-platform-experience-patch.tar.gz`, then run:

```bash
cd ~/one-world
tar -xzf /sdcard/Download/one-world-l5-v9-global-platform-experience-patch.tar.gz
pkill -f "node backend/server.js" 2>/dev/null || true
nohup node backend/server.js > backend.log 2>&1 < /dev/null &
sleep 3
node scripts/phase31-l5-v9-ux-runtime-test.js
```
