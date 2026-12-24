# Release Acceptance Checklist — Target: V5.9 Pilot Ready

Current Designation: **`v4.8.0` / `v5.9.0-rc.1`** (Retains Release Candidate status until ALL 12 mandatory gates are verified PASS).

| # | Gate | Status | Evidence / Notes |
|---|---|---|---|
| 1 | TypeScript PASS | **PASS** | `tsc --noEmit` (`lint_applet`) — 0 errors |
| 2 | Unit Tests PASS | **PASS** | `bun run test:unit` — **41/41 PASS, 196 assertions** (5 files) |
| 3 | Firestore Rules Lint & Deploy | **PASS** | `eslint firestore.rules` exit 0 + `fax.DeployRules` succeeded (31 collections) |
| 4 | Static Asset Verification | **PASS** | `bun run verify:assets` — **35/35** assets verified in source + `dist/` |
| 5 | Local API & SEO Smoke Checks | **PASS** | `/api/health` 200, `/api/version` 200, `/api/ai/sourcing` 503, `/api/nonexistent` 404 JSON, `/favicon.ico` 200, `/robots.txt` 200, `/sitemap.xml` 200 |
| 6 | Commercial Safety Locks | **PASS** | Real payments, escrow, factoring, credit, payouts, paid AI (`AI_ENABLED=false`), and live ecosystem syncs disabled |
| 7 | Persisted Pilot Metrics & Feedback | **PASS (LOCAL)** | `getCountFromServer` + `Unavailable` honesty + `/pilot_feedback` deployed live |
| 8 | Firestore Emulator CI (46 scenarios) | **PENDING CI** | `JAVA_MISSING` locally; execute in GitHub Actions |
| 9 | Playwright Desktop E2E PASS | **PENDING CI** | `BROWSER_MISSING` locally; execute in GitHub Actions |
| 10 | Playwright Mobile E2E PASS | **PENDING CI** | `BROWSER_MISSING` locally; execute in GitHub Actions |
| 11 | Zero Unexpected Asset 404s (Live Browser) | **PENDING CI** | Local `/favicon.ico` + Google favicon removal + `verify:assets` passed; confirm in live Chromium |
| 12 | Live Vercel Deployment Probe | **PENDING DEPLOY** | Verify `https://vietsource.vercel.app/` after GitHub sync + Vercel deploy |
