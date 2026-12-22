# VietSource Global — Actual Test & Verification Results (V4.8.0 / V4.9 RC)

**Release:** `v4.8.0` (`v4.9.0-rc.1`)  
**Verified Date:** 2026-12-22  
**Target Firebase Database:** `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`  
**Demo Deployment Target:** `https://vietsource.vercel.app/`

Only checks actually executed in this container are marked **PASS**. Unexecuted checks are strictly labeled **NOT RUN** with exact reasons.

| Check | Command / Tool | Status | Actual Output / Notes |
| --- | --- | --- | --- |
| TypeScript check | `lint_applet` (`tsc --noEmit`) | **PASS** | Exit code `0`, 0 errors. |
| Production build | `compile_applet` (`vite build`) | **PASS** | `Build succeeded - the applet is compiled`. |
| Firestore Rules ESLint | `./node_modules/.bin/eslint firestore.rules` | **PASS** | Exit code `0` (`RULES_ESLINT=OK`), 23 collections validated. |
| Firestore Rules deploy | `deploy_firebase` | **PASS** | `Firestore rules deploy completed`. |
| Security suite loader | `bunx tsx firestore.rules.test.ts` | **PASS** | Loaded **30 scenarios** (12 Dirty Dozen + 14 Extended V4.4–V4.8 + 4 Positive). |
| Server API unit smoke test | `bunx tsx` on `server/aiSourcingHandler.ts` | **PASS** | `/api/health` -> `v4.8.0`, `sandbox_disabled`; `/api/version` -> `v4.9.0-rc.1`; runtime schema validator -> `true`; short prompt validation -> HTTP `400`. |
| Firebase Emulator live assertions | `firebase emulators:exec --only firestore` | **NOT RUN** | `JAVA_MISSING` (JRE 17+ unavailable in container). Configured in `.github/workflows/security-tests.yml`. |
| Live Vercel Serverless HTTP probe | `curl https://vietsource.vercel.app/api/health` | **NOT RUN** | Run after pushing to GitHub/Vercel. |
| Playwright E2E (Buyer/Supplier/Service/Admin/Mobile/PWA) | `playwright test` | **NOT RUN** | Playwright browser runtime not installed in container. |

## Note on Release Version Decision
Per the V4.5–V4.9 release criteria, the application declares **`v4.8.0` (`v4.9.0-rc.1`)** instead of `v4.9.0` until live Firebase Emulator tests (via GitHub Actions), Playwright E2E checks, and live Vercel serverless endpoint verification succeed.
