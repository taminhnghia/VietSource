# Known Issues & Open Release Blockers (`v4.8.0` / `v5.9.0-rc.1`)

## Resolved in Mega Prompt 07 & 08
1. **Vercel Live `/api/*` HTTP 500 (`FUNCTION_INVOCATION_FAILED`)** — **RESOLVED & VERIFIED LIVE (2026-12-25)**: Both cold and warm invocations on `https://vietsource.vercel.app/` now return `/api/health` (`200 JSON`), `/api/version` (`200 JSON`), and `POST /api/ai/sourcing` (`503 AI_DISABLED_DEMO`).
2. **768px Tablet Horizontal Overflow (`177–186px`)** — **RESOLVED**: Rebuilt responsive `Header.tsx` (mobile drawer + bottom bar, tablet 3 links + `More` overflow menu, compact desktop labels, full desktop labels). Passed in CI run `51572649008` mobile drawer/tablet overflow/navigation suites.
3. **Playwright 30s Monolithic Responsive Test Timeout (CI run `51572649008`: 10 passed, 2 failed)** — **FIXED LOCALLY (Pending CI Re-Run)**: Split the single 62-reload responsive loop into 5 independent parameterized tests grouped by viewport size (`360/390`, `414/640`, `767/768`, `820/1024`, `1280/1440px`), removed arbitrary `waitForTimeout(120)` sleeps, capped `document.fonts.ready` at 1.5s, and added `45s` per-group budgets.

## Low / Non-Blocking Advisories
- **Transitive Dev/Build Dependencies (`bun audit`)**: 0 critical, 0 high; 3 moderate advisories in transitive tooling packages (`glob`, `minimatch`). Not exposed in the built browser bundle (`DIST_BUNDLE_CLEAN`).

## Remaining Open Gates Blocking `V5.9 Pilot Ready`
- **CI Re-Run Required**: Sync changes to GitHub and confirm green status for:
  - Split Playwright Chromium responsive matrix (5 groups × Desktop & Mobile Chromium, 10 breakpoints, VI & EN, `<= 4px` overflow)
  - 50 Firestore Emulator security scenarios + expanded 20 Auth/Firestore business acceptance checks (JDK 25 / Node 22)
- **Full Browser-Driven Authenticated UI E2E**: `tests/integration/business-acceptance.ts` verifies 20 real persisted Firestore workflows under emulators; interactive Chromium sign-in + click-through across all UI modals/forms remains recommended prior to broad commercial rollout.
- **Commercial Features Intentionally Disabled**: Live payments, escrow custody, factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), and live ERP syncs stay disabled until explicit legal/KYB activation.
