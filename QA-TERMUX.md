# ONE WORLD MATRIX — Playwright QA

Run from the repository root on a Playwright-supported Linux/macOS/Windows environment:

```bash
npm install
npx playwright install chromium
npm run qa:e2e
```

For an already deployed preview:

```bash
PLAYWRIGHT_BASE_URL=https://YOUR-VERCEL-PREVIEW-URL npm run qa:e2e
```

The suite covers core routes, agent workforce visibility, account/auth surface, AI request validation, and Booking.com partner handoff. It is a release gate, not proof of 100% correctness; external providers, real credentials, and successful booking/payment flows require separate live integration scenarios.
