# Test Results Report (Honest Execution Log)

Date: 2026-12-22

| Check | Command | Environment | Status | Details |
|---|---|---|---|---|
| Unit Tests | `bun test tests/unit` | AI Studio Container | **PASS** | 12 passed, 0 failed, 38 assertions (534ms) |
| Firestore Rules ESLint | `./node_modules/.bin/eslint firestore.rules` | AI Studio Container | **PASS** | Exit 0, 0 errors across all 29 collections |
| Firestore Rules Deploy | `deploy_firebase` | Firebase Project `gen-lang-client-0350972550` | **PASS** | All 29 collections deployed |
| TypeScript Check | `tsc --noEmit` (`lint_applet`) | AI Studio Container | **PASS** | 0 errors |
| Vite Production Build | `vite build` (`compile_applet`) | AI Studio Container | **PASS** | Build succeeded |
| Firestore Emulator Suite (38 scenarios) | `firebase emulators:exec --project demo-vietsource-test --only firestore "bunx tsx firestore.rules.test.ts --execute"` | Local Container | **NOT RUN** | Java JDK 25 is not installed in this container; CI fixed to run on GitHub Actions (`temurin 25`, Node 22, `firebase-tools@16.0.1`, `firebase.json`) |
| Playwright E2E Smoke | `bunx playwright test` | Local Container | **NOT RUN** | Spec created at `tests/e2e/vietsource-smoke.spec.ts`; requires browser binaries in CI/local host |
| Vercel Production Probe | `GET /api/health`, `POST /api/ai/sourcing` | Live Vercel URL | **NOT RUN** | Verify manually after pushing to GitHub & deploying to Vercel |
