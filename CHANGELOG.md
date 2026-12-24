# Changelog — VietSource Global

## [4.8.0] / v5.9.0-rc.1 (Mega Prompt 07 — Final Release Engineering) — 2026-12-24
**Status**: Release Candidate (retains RC status pending CI re-run for Playwright & Emulator + Vercel API redeploy verification).

### Fixed
- **768px Header Horizontal Overflow (~177px–186px across all 5 routes)**: Rebuilt `src/components/Header.tsx` with breakpoint-aware navigation: mobile drawer + bottom bar (`<768px`), tablet 3 compact links + `More` overflow menu (`768px–1023px`), compact desktop labels (`1024px–1279px`), and full expanded desktop labels (`>=1280px`). No global `overflow-x: hidden`.
- **Playwright 30s Navigation Timeout (`page.goto: Test timeout of 30000ms exceeded`)**: Removed `waitUntil: 'networkidle'` (blocked indefinitely by Firestore HTTP long-polling) and added deterministic `data-app-ready="true"` / `data-active-page` / `data-auth-ready` readiness markers.
- **Vercel Live `/api/*` HTTP 500 (`FUNCTION_INVOCATION_FAILED`)**: Diagnosed live failure on `https://vietsource.vercel.app/api/health`, `/api/version`, and `POST /api/ai/sourcing` caused by extensionless relative imports under Node 22 ESM (`"type": "module"`). Converted `/api/health.ts` and `/api/version.ts` to standalone zero-dependency Node ESM handlers, hardened `/api/ai/sourcing.ts` with a fast `AI_DISABLED_DEMO` short-circuit and explicit `.js` dynamic import, and removed the redundant `/api/(.*)` self-rewrite in `vercel.json`.
- **PWA Stale-Chunk Update Recovery**: Added guarded once-per-session `vite:preloadError` reload handler in `src/main.tsx`.

### Added
- **32nd Secured Firestore Collection `/pilot_cohorts/{cohortEntryId}`**: Explicit persisted pilot cohort membership registry replacing prefix-based `id.startsWith('pilot_')` checks. Enforces `dataProvenance != 'real_verified' || verificationStatus == 'verified'`, admin-only global read/write, and `allow delete: if false`.
- **Distinct Organization KPI Aggregation**: Upgraded `pilotFeedbackService.ts` to count **distinct service-provider organizations** (from `service_listings`) and **distinct approved sourcing partners** (admin-gated `partners` where `approvalStatus == 'approved'`).
- **Authenticated Business Acceptance CI Suite**: Added `tests/integration/business-acceptance.ts` (`bun run test:acceptance`) and updated `.github/workflows/security-tests.yml` to run Auth + Firestore emulators together with 50 security scenarios + 15 lifecycle checks.
- **10-Breakpoint Responsive Playwright Tests**: Expanded `tests/e2e/vietsource-smoke.spec.ts` to cover `360, 390, 414, 640, 767, 768, 820, 1024, 1280, 1440px` in VI and EN (`?lang=vi` / `?lang=en`), Login button visibility bounds, mobile drawer, and tablet `More` overflow menu.
- **Mega Prompt 07 Unit Tests**: Added `tests/unit/megaPrompt07.test.ts` (46 total unit tests passing).

### Changed
- Footer now displays both technical semver and release candidate designation (`v4.8.0 · v5.9.0-rc.1`).
- Expanded `firestore.rules.test.ts` from 46 to 50 executable scenarios.

## [4.8.0] / v5.9.0-rc.1 (Mega Prompt 06 — Stabilization & Pilot Readiness) — 2026-12-23
- Eliminated third-party Google favicon HTTP 404 lookups, added valid `/favicon.ico`, added `scripts/verify-assets.mjs` (`verify:assets`).
- Added 31st Firestore collection `/pilot_feedback/{feedbackId}` and CSV rollback conflict guard.
- Hardened ROAR Coffee pilot template to block unverified farm/factory/cert assumptions.
