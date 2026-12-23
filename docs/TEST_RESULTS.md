# Test Results Report (Honest Execution Log)

Date: 2026-12-23

| Check | Command / Target | Environment | Status | Details |
|---|---|---|---|---|
| Dependency Install | `install_applet_dependencies` | AI Studio Container | **PASS** | Dependencies installed cleanly |
| Unit, API & Concurrency Tests | `bun test tests/unit` | AI Studio Container | **PASS** | **23 passed, 0 failed, 69 assertions** (`enterpriseCore.test.ts` + `apiAndConcurrency.test.ts`, 559ms) |
| Firestore Rules ESLint | `./node_modules/.bin/eslint firestore.rules` | AI Studio Container | **PASS** | Exit 0, 0 errors across all 29 collections |
| Firestore Rules Deploy | `deploy_firebase` | Firebase Project `gen-lang-client-0350972550` | **PASS** | All 29 collections deployed |
| Local Express API Smoke | `GET /api/health` | `127.0.0.1:3000` | **PASS** | HTTP 200 JSON (`status: "ok"`, `aiEnabledFlag: false`, `paymentsMode: "sandbox_disabled"`) |
| Local Express API Smoke | `GET /api/version` | `127.0.0.1:3000` | **PASS** | HTTP 200 JSON (`version: "v4.8.0"`, `releaseCandidate: "v4.9.0-rc.2"`) |
| Local Express API Smoke | `POST /api/ai/sourcing` | `127.0.0.1:3000` | **PASS** | HTTP 503 JSON (`AI_DISABLED_DEMO`, `fallbackRecommended: true`) |
| Local Express API Isolation | `GET /api/nonexistent` | `127.0.0.1:3000` | **PASS** | HTTP 404 JSON (`API_NOT_FOUND`, not HTML fallback) |
| TypeScript Check | `tsc --noEmit` (`lint_applet`) | AI Studio Container | **PASS** | 0 errors |
| Vite Production Build | `vite build` (`compile_applet`) | AI Studio Container | **PASS** | Build succeeded |
| Firestore Emulator Suite (38 scenarios) | `firebase emulators:exec --project demo-vietsource-test --only firestore "bunx tsx firestore.rules.test.ts --execute"` | Local Container | **NOT RUN** | `JAVA_MISSING` in container; CI configured for Temurin JDK 25 + Node 22 + `firebase-tools@16.0.1` |
| Playwright Browser E2E & Mobile Viewport | `bunx playwright test` | Local Container | **NOT RUN** | `BROWSER_MISSING` in container; spec ready at `tests/e2e/vietsource-smoke.spec.ts` |
| Live Vercel Deployment Probe | `https://vietsource.vercel.app/api/health` | Remote Vercel | **NOT RUN** | Requires pushing changes to GitHub & redeploying on Vercel |
