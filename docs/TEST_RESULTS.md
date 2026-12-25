# Test Results — VietSource Global (`v4.8.0` / `v5.9.0-rc.1`)

## 1. Local Container Verification (Super Mega Prompt 12 — 2026-12-25)
| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Check | `bun run typecheck` (`tsc --noEmit`) | **PASS** | 0 errors |
| Firestore Rules Lint | `bun run lint:rules` (`eslint firestore.rules`) | **PASS** | 0 errors across 32 secured collections |
| Unit Tests | `bun run test:unit` | **PASS** | **53 pass, 0 fail, 352 `expect()` calls** (7 files, 477ms) |
| Production Build + PWA | `bun run build` (`vite build`) | **PASS** | Built in `1.47s`, **0 warnings** (71 PWA precache entries, `4065.38 KiB`) |
| Static & Built Asset Check | `bun run verify:assets` | **PASS** | `35/35` referenced asset(s) verified in source + `dist/` |
| Emulator Code Tree-Shake | `grep` on `dist/assets/*.js` | **PASS** | `EMULATOR_BLOCK_TREESHAKEN_CLEAN` |
| Source Secret Scan | `grep` on `src/`, `api/`, `server/` | **PASS** | `SECRET_SCAN_CLEAN` |
| Dependency Audit | `bun audit --json` | **PASS** | `{}` (**0 advisories** across all severities) |

## 2. Verified GitHub Actions CI Run `51811557471` (Commit `8fced0451da61a03a2726323b5801973020c1f8e`)
| Job | Job ID | Conclusion | Details |
| :--- | :--- | :--- | :--- |
| TypeScript, Unit Tests, Rules Lint & Build | `160177524801` | **PASS** | `typecheck`, `lint:rules`, `test:unit`, `build`, `verify:assets` all green |
| Firebase Emulator Rules Unit Tests (JDK 25 / Node 22) | `160177525012` | **PASS** | 50 Firestore rules scenarios + 20 business acceptance checks |
| Playwright E2E Smoke & Viewport Verification | `160177712142` | **PASS** | Full 10 viewports × VI/EN × 6 routes, `<= 4px`, strict robots regex, VI↔EN switch |
| Authenticated Browser E2E (Auth + Firestore Emulators) | `160177712144` | **FAIL (Hardened Locally)** | Hardened `expect.poll` profile persistence, scroll-into-view, strict-mode match, `reviewed` poll, browser error diagnostics, and Scenario 6 |

## 3. Live Vercel Production Verification (`https://vietsource.vercel.app/` — 2026-12-25)
- **Deployment ID**: `2AzbovuX5vRMxdaCYtA72LWLHAbG` (`state: success`, `2026-12-25T16:04:20Z`, matching commit `8fced0451da61a03a2726323b5801973020c1f8e`)
- `GET /`, `/?page=suppliers`, `/?page=rfq`, `/?page=retail`, `/?page=wiki`, `/?page=workspace` → **HTTP 200**
- `GET /robots.txt`, `/sitemap.xml`, `/api/health`, `/api/version` → **HTTP 200**
- `/api/health` JSON: `version: "4.8.0"`, `environment: "production"`, `aiEnabledFlag: false`, `aiAuthRequired: true`, `paymentsMode: "sandbox_disabled"`
- `POST /api/ai/sourcing` → **HTTP 503 JSON** (`AI_DISABLED_DEMO`, `fallbackRecommended: true`)

## 4. Measured Bundle Sizes (`dist/assets/`)
See full before/after table in [`docs/PERFORMANCE_REPORT.md`](PERFORMANCE_REPORT.md). Total `dist/`: **`26 MB` → `7.6 MB`** (`-70.8%`). Largest app chunks: `index` (`475.63 kB` / `117.88 kB` gz), `WorkspaceConsole` (`140.13 kB` / `26.37 kB` gz), `SuppliersDirectoryView` (`106.67 kB` / `23.37 kB` gz). Zero Lighthouse numbers fabricated (Chromium absent in container).

## 5. Pending CI Re-Run After SMP12 Sync
- Push workspace changes to `main` and confirm **4/4** CI jobs pass (`playwright-auth-e2e` includes `[E2E pageerror]` / `[E2E console.error]` diagnostics if any issue remains).

