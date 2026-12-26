# Test Results — VietSource Global (SMP14)

## 1. Local Container Verification (2026-12-26)
| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Check | `bun run typecheck` (`tsc --noEmit`) | **PASS** | 0 errors |
| Firestore Rules Lint | `bun run lint:rules` (`eslint firestore.rules`) | **PASS** | 0 errors across 32 secured collections |
| Unit Tests | `bun run test:unit` | **PASS** | **67 pass, 0 fail, 737 `expect()` calls** (9 files, `630ms`) |
| Production Build + PWA | `bun run build` (`vite build`) | **PASS** | Built in `1.63s`, **0 warnings** (`69` PWA precache entries, `3496.58 KiB`) |
| Static & Built Asset Check | `bun run verify:assets` | **PASS** | `35/35` referenced asset(s) verified in source + `dist/` |
| Source & Docs Secret Scan | `grep` on `src/`, `api/`, `server/`, `docs/` | **PASS** | `ZERO_SECRETS_OK` |
| Dependency Audit | `bun audit --json` | **PASS** | `{}` (**0 advisories** across all severities) |

*Note: Java/Firestore Emulator (`test:security`, `test:acceptance`), Chromium Playwright (`test:e2e`, `test:e2e:auth`), and Lighthouse cannot run inside this container (`java` and `chromium` are not installed).*

## 2. Observed GitHub Actions CI Run `51938701435` (Commit `861eb58a49a66d8adcf9e3287a02e82110500f9c`)
| Job | Job ID | Conclusion | Details |
| :--- | :--- | :--- | :--- |
| TypeScript, Unit Tests, Rules Lint & Build | `160584060464` | **PASS** | All checks green |
| Firebase Emulator Rules Unit Tests (JDK 25 / Node 22) | `160584060844` | **PASS** | 50 Firestore rules scenarios + 23 business acceptance checks (extended locally to **27**) |
| Playwright E2E Smoke & Viewport Verification | `160584220575` | **PASS** | Full 10 viewports × VI/EN × 6 routes (`<= 4px`) |
| Authenticated Browser E2E (Auth + Firestore Emulators) | `160584220591` | **FAIL** | Step 9 failed; GitHub logs/artifacts return HTTP 403 unauthenticated. SMP14 added atomic `writeBatch` + `getAfter()`, `GITHUB_STEP_SUMMARY` failure output (20 lines), and `afterEach` error/notice dump. |

## 3. Pending Verification After Push
- Push SMP14 commit to `main` and confirm **4/4** GitHub Actions jobs pass (including all **27** checks in `business-acceptance.ts` and `playwright-auth-e2e`).
- Run mobile Lighthouse against `https://vietsource.vercel.app/` and record real LCP/CLS/TBT metrics in `docs/PERFORMANCE_REPORT.md`.
