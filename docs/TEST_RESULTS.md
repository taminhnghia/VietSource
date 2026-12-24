# Test Results — VietSource Global (`v4.8.0` / `v5.9.0-rc.1`)

## 1. Local Container Verification (Executed 2026-12-24)
| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Check | `tsc --noEmit` | **PASS** | 0 errors |
| Firestore Rules Lint | `bun run lint:rules` (`eslint firestore.rules`) | **PASS** | 0 errors across 32 secured collections |
| Unit Tests | `bun run test:unit` | **PASS** | **46 pass, 0 fail, 206 expect() calls** (6 files, 520ms) |
| Production Build | `vite build` | **PASS** | Built cleanly including PWA manifest & service worker |
| Static & Built Asset Check | `bun run verify:assets` | **PASS** | 35 referenced asset(s) verified in source + `dist/` |
| Firestore Rules Deploy | `fax.DeployRules` | **PASS** | Deployed 32-collection rules to `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` |
| Standalone Vercel API Smoke | Direct handler invocation (Bun/Node ESM) | **PASS** | `/api/health` → 200, `/api/version` → 200, `/api/ai/sourcing` → 503 (`AI_DISABLED_DEMO`) |
| Local Dev Server API Smoke | `http://127.0.0.1:3000` | **PASS** | `/api/health` 200, `/api/version` 200, `/api/ai/sourcing` 503, `/api/nonexistent` 404 JSON |

## 2. Prior GitHub Actions Run `51565524374` (Confirmed Baseline)
- Firestore Emulator: **PASS** (46 scenarios before Mega Prompt 07 expansion to 50)
- TypeScript: **PASS**
- Unit Tests: **PASS**
- Production Build: **PASS**
- Static Asset Verification: **PASS**
- Playwright E2E Job (`159371363202`): **6 passed, 4 failed**
  - Failure 1: 768px horizontal overflow (`177px–186px` across 5 routes) → **Fixed in `src/components/Header.tsx`**.
  - Failure 2: `page.goto: Test timeout of 30000ms exceeded` on desktop & mobile public navigation → **Fixed in `tests/e2e/vietsource-smoke.spec.ts` (removed `networkidle`, added `data-app-ready` markers)**.

## 3. Live Vercel Probe (`https://vietsource.vercel.app/` — Pre-Push 2026-12-24)
| Endpoint | Status | Result |
| :--- | :--- | :--- |
| `/`, `/?page=b2b`, `suppliers`, `rfq`, `retail`, `wiki`, `workspace` | `200 text/html` | **PASS** |
| `/favicon.ico`, `/manifest.webmanifest`, `/sw.js`, `/robots.txt`, `/sitemap.xml` | `200` | **PASS** |
| `/api/health` | **`500 text/plain`** (`FUNCTION_INVOCATION_FAILED`) | **FAIL (Root cause fixed locally; redeploy required)** |
| `/api/version` | **`500 text/plain`** (`FUNCTION_INVOCATION_FAILED`) | **FAIL (Root cause fixed locally; redeploy required)** |
| `POST /api/ai/sourcing` | **`500 text/plain`** (`FUNCTION_INVOCATION_FAILED`) | **FAIL (Root cause fixed locally; redeploy required)** |
| `/api/nonexistent-endpoint` | `404 text/plain` | **Expected 404** |

## 4. Pending External Checks (Cannot Execute Inside AI Studio Container)
- **50 Firestore Security Scenarios + 15 Business Acceptance Checks** (`bun run test:security && bun run test:acceptance`): Java runtime is not installed locally (`JDK 25` runs in GitHub Actions).
- **Playwright Chromium 10-Breakpoint Desktop & Mobile E2E**: Chromium browser binary is not installed locally (runs in GitHub Actions).
- **Post-Deploy Vercel API Re-Probe**: Confirm `/api/health` 200, `/api/version` 200, and `POST /api/ai/sourcing` 503 after syncing to GitHub and redeploying Vercel.
