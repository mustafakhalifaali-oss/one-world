# One World Matrix — final local real-image fix

## Root cause addressed

The last V11 patch changed `serviceImage()` to generate an inline SVG. That bypassed `window.ONE_WORLD_SERVICE_IMAGES`, so even a populated manifest could never supply a real service photo.

This fix restores `serviceImage()` to the manifest-backed implementation and materializes a curated set of real Wikimedia Commons thumbnails as **local files served by 127.0.0.1**. The browser therefore does not hotlink remote images and does not depend on image CORS/hotlink behavior.

## Node target

Node.js 20+.

## Apply

Copy the two `.mjs` files into `~/one-world/scripts/`, then run:

```bash
cd ~/one-world
node scripts/prepare-demo-real-images.mjs
node --test scripts/test-prepare-demo-real-images.test.mjs
```

Then restart the backend if it is running with a cached file watcher:

```bash
pkill -f "node backend/server.js" 2>/dev/null || true
nohup node backend/server.js > backend.log 2>&1 < /dev/null &
```

Open:

```text
http://127.0.0.1:3000/?images=local-real-v1
```

The script only changes the `serviceImage()` function, image assets, image manifest, attribution file, and the V11 script cache version. It does not redesign V11 or remove services.

The real-image set is intentionally limited to the demo services to avoid another 285-request image build and rate-limit cycle.
