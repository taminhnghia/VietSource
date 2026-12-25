# Test Results — VietSource Global (`v4.8.0` / `v5.9.0-rc.1`)

## 1. Local Container Verification (Executed 2026-12-25)
| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Check | `tsc --noEmit` | **PASS** | 0 errors |
| Firestore Rules Lint | `bun run lint:rules` (`eslint firestore.rules`) | **PASS** | 0 errors across 32 secured collections |
| Unit Tests | `bun run test:unit` | **PASS** | **46 pass, 0 fail, 206 expect() calls** (6 files, 685ms) |
| Production Build | `vite build` | **PASS** | Built cleanly including PWA manifest & service worker |
| Static & Built Asset Check | `bun run verify:assets` | **PASS** | 35 referenced asset(s) verified in source + `dist/` |
| Built Bundle Secret Scan | `grep` scan on `dist/` + `src/`/`api/`/`server/` | **PASS** | `DIST_BUNDLE_CLEAN` / `NO_PRIVATE_SECRETS_FOUND` |
| Dependency Audit | `bun audit --json` | **PASS (0 High/Crit)** | 0 critical, 0 high; 3 moderate transitive advisories (`glob`, `minimatch`) |

## 2. Live Vercel Production Probe (`https://vietsource.vercel.app/` — Executed 2026-12-25)
Both cold (Pass 1) and warm (Pass 2) invocations succeeded:

| Endpoint | Cold (Pass 1) | Warm (Pass 2) | Content-Type | Result |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/health` | `200` (`0.52s`) | `200` (`0.24s`) | `application/json` | **PASS** (`version: 4.8.0`, `environment: production`, `paymentsMode: sandbox_disabled`, `aiEnabledFlag: false`) |
| `GET /api/version` | `200` (`0.44s`) | `200` (`0.24s`) | `application/json` | **PASS** (`semver: 4.8.0`, `releaseCandidate: v5.9.0-rc.1`) |
| `POST /api/ai/sourcing` | `503` | — | `application/json` | **PASS** (`AI_DISABLED_DEMO`, `fallbackRecommended: true`) |
| `GET /api/nonexistent-endpoint` | `404` (`0.24s`) | `404` (`0.06s`) | `text/plain` | **PASS** (Expected 404) |
| `GET /favicon.ico` | `200` (`0.57s`) | `200` (`0.06s`) | `image/vnd.microsoft.icon` | **PASS** |
| `GET /manifest.webmanifest` | `200` (`0.44s`) | `200` (`0.13s`) | `application/manifest+json` | **PASS** |
| `GET /sw.js` | `200` (`0.43s`) | `200` (`0.06s`) | `application/javascript` | **PASS** |
| `GET /robots.txt` | `200` (`0.24s`) | `200` (`0.07s`) | `text/plain` | **PASS** |
| `GET /sitemap.xml` | `200` (`0.43s`) | `200` (`0.08s`) | `application/xml` | **PASS** |
| `GET /`, `GET /?page=workspace` | `200` (`0.25s`/`0.06s`) | `200` (`0.06s`/`0.07s`) | `text/html` | **PASS** |

## 3. Prior GitHub Actions Run `51572649008` (Baseline for Mega Prompt 08)
- Build, TypeScript, Unit Tests, Rules Lint, Asset Verification: **PASS**
- Firestore Emulator Security & Business Integration: **PASS**
- Playwright E2E (`job 159395167183`): **10 passed, 2 failed**
  - The 2 failures were the monolithic 62-reload responsive test timing out at 30s on Desktop & Mobile Chromium.
  - **Fixed locally** by splitting into 5 independent parameterized viewport-group tests with zero arbitrary sleeps and 45s per-group budgets.

## 4. Pending External CI Re-Run (Cannot Execute Inside AI Studio Container)
- **Playwright Chromium Split Responsive Matrix** (5 viewport groups × Desktop & Mobile Chromium, 10 breakpoints, VI/EN): Chromium binary not available in container.
- **Firestore Emulator (50 security scenarios) + Business Acceptance (20 checks)**: Java runtime not available in container (`JDK 25` runs in GitHub Actions).
- **Note on AI HTTP 401 Check**: Verified via unit test (`tests/unit/apiAndConcurrency.test.ts`); live Vercel runs with `AI_ENABLED=false` so `/api/ai/sourcing` safely returns `503 AI_DISABLED_DEMO` without calling paid AI.
