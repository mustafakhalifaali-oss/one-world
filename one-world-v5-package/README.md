# One World Matrix — V5 Safe Recovery + Visual Isolation

This package is deliberately **catalog-first and non-destructive**.

It addresses the failure mode where an image patch accidentally changes/deletes the service option catalog. The V5 operation:

1. Snapshots the current service/catalog files before any change.
2. Restores only a missing or strongly truncated `service-options-v2.js` / `service-expansion-175.json` when an explicit backup copy with valid catalog markers exists.
3. Leaves a healthy catalog byte-for-byte unchanged.
4. Moves legacy service-image directories/raster service photos into a timestamped recovery quarantine; it does not `rm -rf` them.
5. Adds a final runtime visual guard without editing `services.js` or `service-options-v2.js`.
6. Uses deterministic SVG service visuals at runtime, so old raster photos cannot return through the old image library.
7. Purges only service-image-related browser CacheStorage entries on localhost/127.0.0.1.
8. Adds a MutationObserver and wraps the global `serviceImage()` function when present, so later renderers cannot reintroduce the old service image.
9. Runs Node syntax checks and unit tests.

The package intentionally does **not** delete logos, PWA icons, favicons, brand assets, or arbitrary images elsewhere in the application.

## Run in Termux

From the downloaded/extracted package directory:

```bash
bash scripts/one-world-v5-recover-and-guard.sh
```

The default project root is `~/one-world`. To override it:

```bash
ONE_WORLD_ROOT="$HOME/one-world" bash scripts/one-world-v5-recover-and-guard.sh
```

After the script finishes, the current backend should be restarted normally so server-side modules are reloaded. Do not run older V1/V3/V4 image patches afterward.

## Safety model

The script does not contain `rm -rf` against the project, `app/data`, `services.js`, or `service-options-v2.js`. Legacy service image trees are moved to a recovery directory so they can be inspected or restored without data loss.

The V5 runtime guard is a visual layer only. It never writes to the service catalog or option catalog.
