# Test Results Report (Honest Execution Log)

Date: 2026-12-24 (Release Candidate: **`v4.8.0` / `v5.9.0-rc.1`**)

| Check | Command / Target | Environment | Status | Details |
|---|---|---|---|---|
| Unit, API & Concurrency Tests | `bun run test:unit` | AI Studio Container | **PASS** | **41 passed, 0 failed, 196 assertions** (5 files, 1.84s) |
| Firestore Rules ESLint | `bun run lint:rules` (`eslint firestore.rules`) | AI Studio Container | **PASS** | Exit 0, 0 errors across all 31 collections |
| Firestore Rules Deploy | `fax.DeployRules` | DB `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` | **PASS** | Updated 31-collection rules (incl. `/pilot_feedback`) deployed cleanly |
| Static & Built Asset Verification | `bun run verify:assets` | AI Studio Container | **PASS** | **35/35** referenced assets verified in source + `dist/` (incl. `manifest.webmanifest`, `sw.js`, `favicon.ico`) |
| Local Express API Smoke | `GET /api/health` | `127.0.0.1:3000` | **PASS** | HTTP 200 JSON (`version: "4.8.0"`, `paymentsMode: "sandbox_disabled"`) |
| Local Express API Smoke | `GET /api/version` | `127.0.0.1:3000` | **PASS** | HTTP 200 JSON (`semver: "4.8.0"`, `releaseCandidate: "v5.9.0-rc.1"`) |
| Local Express API Smoke | `POST /api/ai/sourcing` | `127.0.0.1:3000` | **PASS** | HTTP 503 JSON (`AI_DISABLED_DEMO`, `fallbackRecommended: true`) |
| Local Express API Isolation | `GET /api/nonexistent` | `127.0.0.1:3000` | **PASS** | HTTP 404 JSON (`API_NOT_FOUND`, not HTML fallback) |
| Favicon Endpoint | `GET /favicon.ico` | `127.0.0.1:3000` | **PASS** | HTTP 200 `image/x-icon` |
| SEO Endpoints | `GET /robots.txt` & `GET /sitemap.xml` | `127.0.0.1:3000` | **PASS** | HTTP 200; disallows `/api/` and `/?page=workspace` |
| TypeScript Check | `tsc --noEmit` (`lint_applet`) | AI Studio Container | **PASS** | 0 errors |
| Vite Production Build | `vite build` (`compile_applet`) | AI Studio Container | **PASS** | Build succeeded |
| Firestore Emulator Suite (46 scenarios) | `firebase emulators:exec --project demo-vietsource-test --only firestore "bunx tsx firestore.rules.test.ts --execute"` | Local Container | **NOT RUN** | `JAVA_MISSING` in container; CI configured for Temurin JDK 25 + Node 22 + `firebase-tools@16.0.1` |
| Playwright Browser E2E (6 routes, 5 viewports) | `bun run test:e2e` | Local Container | **NOT RUN** | `BROWSER_MISSING` in container; instrumented to report offending DOM elements & exact HTTP >=400 URLs |
| Live Vercel Deployment Probe | `https://vietsource.vercel.app/api/health` | Remote Vercel | **NOT RUN** | Requires GitHub sync + Vercel redeploy |
