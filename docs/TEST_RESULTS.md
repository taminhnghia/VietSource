# Test Results — VietSource Global (Ultra Prompt 15)

## 1. Local Container Verification (2026-12-28)
| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Check | `bun run typecheck` (`tsc --noEmit`) | **PASS** | 0 errors |
| Firestore Rules Lint | `bun run lint:rules` (`eslint firestore.rules`) | **PASS** | 0 errors |
| Unit Tests | `bun run test:unit` | **PASS** | **74 pass, 0 fail, 904 `expect()` calls** (10 files, `795.00ms`) |
| Production Build + PWA | `bun run build` (`vite build`) | **PASS** | Built in `1.73s`, `69` PWA precache entries (`3498.19 KiB`) |
| Static & Built Asset Check | `bun run verify:assets` | **PASS** | `35/35` referenced asset(s) verified in source + `dist/` |
| Source & Docs Secret Scan | `grep` on `src/`, `server.ts`, `api/`, `scripts/`, `tests/`, `.env.example` | **PASS** | `ZERO_SECRETS_OK` |
| Dependency Audit | `bun audit --json` | **PASS** | `{}` (**0 advisories**) |

*Note: Java/Firestore Emulator (`test:security`, `test:acceptance`), Chromium Playwright (`test:e2e`, `test:e2e:auth`), and Lighthouse cannot run inside this container (`java` and `chromium` are not installed).*

## 2. Observed GitHub Actions CI Run `51940830289` (Commit `99eb3d1055c6b25c1a45b2cc863ebb9806c58870`)
| Job | Job ID | Conclusion | Details |
| :--- | :--- | :--- | :--- |
| TypeScript, Unit Tests, Rules Lint & Build | `160590764140` | **PASS** | All checks green |
| Firebase Emulator Rules Unit Tests (JDK 25 / Node 22) | `160590763916` | **PASS** | 50 Firestore rules scenarios + **27** business acceptance checks |
| Playwright E2E Smoke & Viewport Verification | `160590902468` | **PASS** | Full 10 viewports × VI/EN × 6 routes |
| Authenticated Browser E2E (Auth + Firestore Emulators) | `160590902367` | **FAIL** | Tests 1–3 passed; Test 4 hit `RangeError: Invalid time value` in `QuickStorefrontStudio.tsx` on legacy supplier doc lacking `membershipDurationMonths`. Fixed locally via `src/lib/membershipDuration.ts`, separated `playwright-auth-json/results.json`, and isolated test fixtures. |

## 3. Pending Verification After Push
- Push Ultra Prompt 15 changes to `main` and confirm **4/4** GitHub Actions jobs pass (including **6/6** isolated tests in `playwright-auth-e2e` and uploaded `playwright-auth-json/results.json`).
- Run mobile Lighthouse against `https://vietsource.vercel.app/` and record real LCP/CLS/TBT metrics.
