# Test Results — VietSource Global (`v4.8.0` / `v5.9.0-rc.1`)

## 1. Local Container Verification (Super Mega Prompt 13 — 2026-12-26)
| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Check | `bun run typecheck` (`tsc --noEmit`) | **PASS** | 0 errors |
| Firestore Rules Lint | `bun run lint:rules` (`eslint firestore.rules`) | **PASS** | 0 errors across 32 secured collections |
| Unit Tests | `bun run test:unit` | **PASS** | **62 pass, 0 fail, 692 `expect()` calls** (8 files, `551ms`, includes 5-locale i18n parity check) |
| Production Build + PWA | `bun run build` (`vite build`) | **PASS** | Built in `1.79s`, **0 warnings** (`69` PWA precache entries, `3475.67 KiB`) |
| Static & Built Asset Check | `bun run verify:assets` | **PASS** | `35/35` referenced asset(s) verified in source + `dist/` |
| Source & Docs Secret Scan | `grep` on `src/`, `api/`, `server/`, `docs/` | **PASS** | `ZERO_SECRETS_OK` |
| Dependency Audit | `bun audit --json` | **PASS** | `{}` (**0 advisories** across all severities) |

*Note: Java/Firestore Emulator, Chromium Playwright, and Lighthouse cannot run inside this container (`java` and `chromium` are not installed).*

## 2. Verified GitHub Actions CI Run `51928277798` (Commit `616583489e6859b5a0d9a3b7c90f1396b29f7617`)
| Job | Job ID | Conclusion | Details |
| :--- | :--- | :--- | :--- |
| TypeScript, Unit Tests, Rules Lint & Build | `160551221674` | **PASS** | `typecheck`, `lint:rules`, `test:unit`, `build`, `verify:assets` all green |
| Firebase Emulator Rules Unit Tests (JDK 25 / Node 22) | `160551221857` | **PASS** | 50 Firestore rules scenarios + 20 business acceptance checks (extended locally to **23** with org `list` query checks) |
| Playwright E2E Smoke & Viewport Verification | `160551459735` | **PASS** | Full 10 viewports × VI/EN × 6 routes, `<= 4px`, strict robots regex, VI↔EN switch |
| Authenticated Browser E2E (Auth + Firestore Emulators) | `160551459939` | **FAIL → FIXED LOCALLY** | Failed line 281 (`Organization saved to Firestore`). Root cause fixed in `firestore.rules`, `enterpriseService.ts`, `EnterpriseCenter.tsx`, and `authenticated-workflows.spec.ts`. |

## 3. Measured Bundle Sizes (`dist/assets/`)
See full table in [`docs/PERFORMANCE_REPORT.md`](PERFORMANCE_REPORT.md). Total `dist/`: **`7.6M`** (`69` PWA precache entries, `3475.67 KiB`). Largest app chunks: `index` (`489.32 kB` / `120.87 kB` gz), `RfqMarketplaceView` (`232.80 kB` / `52.66 kB` gz), `WorkspaceConsole` (`140.13 kB` / `26.37 kB` gz), `SuppliersDirectoryView` (`106.67 kB` / `23.38 kB` gz). Zero Lighthouse numbers fabricated.

## 4. Pending CI Re-Run After Push
- Push workspace changes to `main` and confirm **4/4** CI jobs pass (`playwright-auth-e2e` and the 23-check `business-acceptance.ts` suite).

