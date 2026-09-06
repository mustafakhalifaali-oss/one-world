One World Matrix — L4-L Database Status Route Fix

Apply from ~/one-world:

  node scripts/apply-l4l-database-route-fix.js

Then restart the server and run:

  node scripts/phase18-database-status-test.js

The patch is intentionally small and idempotent. It does not change DATABASE_DRIVER.
