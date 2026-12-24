# Known Issues & Open Release Blockers (`v4.8.0` / `v5.9.0-rc.1`)

## Resolved in Mega Prompt 07 (Pending CI / Redeploy Verification)
1. **768px Tablet Horizontal Overflow (177px–186px)**
   - **Root cause**: `src/components/Header.tsx` activated `hidden md:flex items-center gap-7` at 768px with 5 single-line Vietnamese labels (`Chợ sỉ xuất khẩu`, `Mua lẻ trực tiếp`, `Nhà máy Việt Nam`, `Yêu cầu báo giá`, `Quản trị`), totaling ~1,050px inside 768px.
   - **Fix**: Rebuilt responsive header with mobile drawer + bottom tabs (`<768px`), tablet 3 compact links + `More` overflow menu (`768px–1023px`), compact desktop short labels (`1024px–1279px`), and full expanded labels (`>=1280px`).
2. **Playwright 30s Public Navigation Timeout (`networkidle`)**
   - **Root cause**: `tests/e2e/vietsource-smoke.spec.ts` called `page.goto(..., { waitUntil: 'networkidle' })`, which never resolves reliably when Firestore `experimentalForceLongPolling: true` keeps background polling requests open.
   - **Fix**: Replaced with `waitUntil: 'domcontentloaded'` + deterministic `[data-app-ready="true"]` and `data-active-page` assertions.
3. **Vercel Live `/api/*` HTTP 500 (`FUNCTION_INVOCATION_FAILED`)**
   - **Root cause**: `package.json` uses `"type": "module"`; `api/health.ts`, `api/version.ts`, and `api/ai/sourcing.ts` used extensionless relative imports (`../server/aiSourcingHandler`), causing `ERR_MODULE_NOT_FOUND` on Node 22 ESM cold start on Vercel. Confirmed live on `https://vietsource.vercel.app/` and reproduced locally in Node `v22.24.0`.
   - **Fix**: Standalone zero-dependency ESM handlers for `/api/health.ts` and `/api/version.ts`; fast `AI_DISABLED_DEMO` short-circuit + explicit `.js` dynamic import in `/api/ai/sourcing.ts`; removed redundant `/api/(.*)` self-rewrite in `vercel.json`.
4. **Prefix-Based Pilot Cohort Filtering (`id.startsWith('pilot_')`)**
   - **Fix**: Replaced with explicit persisted `/pilot_cohorts/{cohortEntryId}` Firestore records and distinct org/approved-partner counting.

## Remaining Open Gates Blocking `V5.9 Pilot Ready`
- **CI Re-Run Required**: Sync changes to GitHub and verify green status for:
  - 50 Firestore Emulator scenarios + 15 Auth/Firestore Business Acceptance checks (JDK 25 / Node 22)
  - Playwright Chromium Desktop & Mobile across 10 breakpoints (`360px–1440px`) in VI & EN
- **Live Vercel API Redeploy Verification**: Re-probe `/api/health` (200), `/api/version` (200), and `POST /api/ai/sourcing` (503) after Vercel redeploys from GitHub `main`.
- **Browser-Driven Authenticated UI E2E**: `tests/integration/business-acceptance.ts` verifies persisted Firestore workflows under emulators; full Chromium UI sign-in + click-through across all 20 workflows remains recommended prior to broad commercial rollout.
- **Commercial Features Intentionally Disabled**: Live payments, escrow custody, factoring, credit underwriting, commission payouts, paid AI, and live ERP syncs stay locked off until legal/KYB activation.
