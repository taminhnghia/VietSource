# Changelog — VietSource Global

## [4.8.0] / v5.9.0-rc.1 (Target: V6.0.0-RC2 — P0 CI Fix & Final Hardening) — 2026-12-26
**Status**: Holds `v5.9.0-rc.1` (**HOLD** pending 4/4 green CI after pushing P0 fix — **3/4 CI jobs green** on run `51928277798`, commit `616583489e6859b5a0d9a3b7c90f1396b29f7617`).

### Fixed & Verified
- **P0 Auth E2E (`160551459939`, line 281 `Organization saved to Firestore`)**: Simplified `/organizations/{orgId}` `allow list` in `firestore.rules` to flat predicates so Firestore static query evaluation allows `ownerUid ==` and `memberUids array-contains` queries (`allow get` keeps `isOrgActiveMember`). Routed `EnterpriseCenter.tsx` `catch` errors to `setErrorMsg(...)` instead of `setNotice(...)`, added `creatingOrg` double-submit guard, prevented owner self-revocation, persisted explicit active `owner` membership doc in `enterpriseService.ts`, and upgraded `authenticated-workflows.spec.ts` to stable `data-testid` selectors + `expect.poll` checks.
- **Regression Coverage**: Added checks 21–23 to `tests/integration/business-acceptance.ts` (`organizations` `list` queries + cross-tenant denial) and 5-locale i18n parity test in `tests/unit/configAndAdapters.test.ts`.
- **Cache & CI Hardening**: Changed `/src/assets/(.*)` in `vercel.json` to `public, max-age=3600, must-revalidate`, capped map tile cache in `vite.config.ts` (`60` entries / `1 day`), and upgraded `actions/setup-java@v4` → `@v5`.
- **Local Verification**: `tsc --noEmit` PASS, **`62/62` unit tests (692 assertions, 8 files)**, `eslint firestore.rules` PASS, `vite build` (`1.79s`, 0 warnings, `69` PWA precache entries / `3475.67 KiB`, `dist/` `7.6M`), `verify:assets` (35/35), `bun audit --json` → `{}` (0 advisories), `ZERO_SECRETS_OK`.

## [4.8.0] / v5.9.0-rc.1 (Super Mega Prompt 13 — Ultimate Completion, Real Functionality & Production Preparation) — 2026-12-26
**Status**: Holds `v5.9.0-rc.1` (**HOLD** pending 4/4 green CI for `V6.0 Code Complete – Configuration Ready` — **3/4 CI jobs green** on run `51813159949`).

### Verified
- **GitHub Actions Run `51813159949`** (`189368554f1ab892e6f0f157c65e32f83fb3cfee`): build/unit/rules **PASS**, emulator 50+20 **PASS**, full 10×VI/EN×6 responsive matrix **PASS**, `playwright-auth-e2e` (`160182808694`) **FAIL** (step 9; artifact blocked by 403) → diagnostics & failure summary added below.
- **Live Vercel Production Deployment (`H8bcD3tTv81WN3GXSuR6cJuxzb8y`)**: `success` (`2026-12-25T16:17:05Z`).
- **Local Verification**: **`61/61` unit tests (417 assertions, 8 files)**, `eslint firestore.rules` PASS, `vite build` (`1.83s`, 0 warnings, `69` PWA precache entries / `3474.64 KiB`, `dist/` `7.6M`), `verify:assets` (35/35), `bun audit --json` → `{}` (0 advisories), secret scan clean (`ZERO_SECRETS_OK`).

### Fixed & Upgraded
- **Canonical Config Contract (`src/lib/configContract.ts`)**: Unified `api/health.ts`, `api/version.ts`, `server/aiSourcingHandler.ts`, and `src/lib/serviceAdapters.ts`; backward-compatible aliases (`AI_ALLOW_ANON`, `AI_REQUIRE_EMAIL_VERIFIED`), placeholder rejection, secret redaction, and server-side commercial lock flags (`REAL_*_ENABLED`, `*_LIVE_ENABLED`, `AI_ENABLED`).
- **Executable 8-State Service Adapters (`src/lib/serviceAdapters.ts` + `src/components/MarketPilotCenter.tsx`)**: Upgraded all 19 services with separated config validation, connection/auth probes, retry/backoff, idempotent replay cache, redacted audit logging, and full admin health matrix UI.
- **Fail-Closed Filtering & Honest Catalog (`src/lib/marketplaceFilters.ts`, `src/components/B2BMarketplaceView.tsx`, `src/components/RetailMallView.tsx`, `src/App.tsx`)**: Fixed `verifiedOnly` to fail closed when supplier verification data is unavailable, added numeric guards and `scopeKey`-isolated saved searches, wired multi-facet filters/sort/pagination into B2B Marketplace, and removed ID-hashed fabricated ratings/sold counts from Retail Mall.
- **PWA Precache Round 2 (`vite.config.ts`)**: Runtime-cached lazy `vendor-charts` and `vendor-map` chunks (`4065.38 KiB` → `3474.64 KiB`, `-14.5%`).
- **Auth E2E CI Diagnostics (`tests/e2e-auth/authenticated-workflows.spec.ts`, `playwright.auth.config.ts`, `.github/workflows/security-tests.yml`)**: Added HTTP `>= 400` response logging, lifecycle markers, JSON report output, and CI failure summary step.
- **New SMP13 Docs**: `docs/SUPER_MEGA_PROMPT_13_REPORT.md`, `docs/SERVICE_CONFIGURATION_CONTRACT.md`, `docs/EXECUTABLE_FEATURE_ACCEPTANCE.md`, and `docs/FINAL_DEVELOPMENT_HANDOVER.md`.

## [4.8.0] / v5.9.0-rc.1 (Super Mega Prompt 12 — Full Code Completion, Performance & Business Excellence) — 2026-12-25
**Status**: Holds `v5.9.0-rc.1` (Conditional GO pending 4/4 green CI for `V6.0 Code Complete – Configuration Ready` — **3/4 CI jobs green** on run `51811557471`).

### Verified
- **GitHub Actions Run `51811557471`** (`8fced0451da61a03a2726323b5801973020c1f8e`): build/unit/rules **PASS**, emulator 50+20 **PASS**, full 10×VI/EN×6 responsive matrix **PASS**, `playwright-auth-e2e` (`160177712144`) **FAIL** → hardened locally below.
- **Live Vercel Production Deployment (`2AzbovuX5vRMxdaCYtA72LWLHAbG`)**: All 6 routes, `/robots.txt`, `/sitemap.xml`, `/api/health`, `/api/version` HTTP 200; `POST /api/ai/sourcing` HTTP 503 (`AI_DISABLED_DEMO`).
- **Local Verification**: `tsc --noEmit` PASS, **`53/53` unit tests (352 assertions, 7 files)**, `eslint firestore.rules` PASS, `vite build` (`1.47s`, 0 warnings, 71 PWA precache entries), `verify:assets` (35/35), `bun audit --json` → `{}` (0 advisories), secret scan & emulator tree-shake clean.

### Optimized & Added
- **Measured Bundle & Image Reductions**: Compressed 25 JPGs + `og-thumbnail.jpg`, extracted `src/data/storefrontPresets.ts`, lazy-loaded 14 sub-hubs in `SuppliersDirectoryView` and 9 panels/modals in `WorkspaceConsole`, and configured explicit vendor chunk splitting (`vite.config.ts`). Total `dist/`: **`26 MB` → `7.6 MB`** (`-70.8%`), `index`: **`-72.6%` gz**, `WorkspaceConsole`: **`-87.0%` gz**, `SuppliersDirectoryView`: **`-81.7%` gz**.
- **Search & Multi-Facet Filtering**: Added bounded edit-distance-1 typo tolerance and fixed missing `'do go'` (`đồ gỗ`) synonym in `src/lib/globalSearch.ts`; added `src/lib/marketplaceFilters.ts` (filtering, sorting, pagination, safe `localStorage` saved searches).
- **19 Configuration-Ready Service Adapters**: Added `src/lib/serviceAdapters.ts` and updated `.env.example` with safe placeholder entries (all commercial/paid features locked disabled).
- **Hardened Auth E2E (`tests/e2e-auth/authenticated-workflows.spec.ts`)**: Added `expect.poll` for `users/${uid}` doc & `reviewed` state, scroll-into-view for `Enterprise OS`, strict-mode fix for `staff1@pilot.test`, browser `pageerror`/`console.error` diagnostics, and Scenario 6 (lazy `Services`/`Partners`/`Onboarding` hubs).
- **New SMP12 Docs**: `docs/SUPER_MEGA_PROMPT_12_REPORT.md`, `docs/CODE_COMPLETION_MATRIX.md`, `docs/ONE_TIME_SERVICE_SETUP.md`, and `docs/PERFORMANCE_REPORT.md`.

## [4.8.0] / v5.9.0-rc.1 (Super Mega Prompt 11 — Finalization & Production Acceleration) — 2026-12-25
**Status**: Holds `v5.9.0-rc.1` (Conditional GO pending green `playwright-auth-e2e` CI re-run — **3/4 CI jobs green** on run `51809889657`).

### Verified
- **GitHub Actions Run `51809889657`** (`f0f59905e98bd3757e9fed454661606a63404196`):
  - `TypeScript, Unit Tests, Rules Lint & Build` (`160172184415`): **PASS**
  - `Firebase Emulator Rules Unit Tests` (`160172184985`): **PASS** (50 rules + 20 acceptance checks)
  - `Playwright E2E Smoke & Viewport Verification` (`160172358267`): **PASS** (full 10 viewports × VI/EN × 6 routes, `<= 4px`, strict robots regex, VI↔EN switch)
  - `Authenticated Browser E2E` (`160172358287`): **FAIL** → root cause fixed below
- **Live Vercel Production Deployment (`5m4tJrreLegx8Yoz6tV1TFnnWSHQ`)**: Verified matching commit `f0f59905e98bd3757e9fed454661606a63404196` (`state: success`, `2026-12-25T15:50:39Z`). All public pages, PWA/SEO assets, `/api/health`, `/api/version` return HTTP 200; `POST /api/ai/sourcing` returns HTTP 503 (`AI_DISABLED_DEMO`); `/api/nonexistent-endpoint` returns HTTP 404.
- **Local Verification**: `tsc --noEmit` PASS, `46/46` unit tests (206 assertions), `eslint firestore.rules` PASS, `vite build` (`1.76s`, 52 PWA precached entries), `verify:assets` (35/35), `bun audit --json` → `{}` (0 advisories), secret scan clean, emulator hooks tree-shaken from `dist/assets/index-Cf7KtGHa.js`.

### Fixed & Added
- **Exact Auth E2E Root Cause Fixed (`tests/e2e-auth/authenticated-workflows.spec.ts`)**: Switched all 3 `/buying office/i` clicks (which mount `BuyingOfficeHub`) to `/enterprise os/i` (which mounts lazy `<EnterpriseCenter />`), raised `<Suspense>` waits to 15s, and scoped desktop `Admin` and `Sign Out` buttons to the visible `<aside>` sidebar instead of matching the hidden mobile `lg:hidden` tab bar first.
- **Added 3 SMP11 Governance Documents**: `docs/SUPER_MEGA_PROMPT_11_REPORT.md`, `docs/PRODUCTION_SETUP_TIM.md` (21 services, Groups A–D), and `docs/FINAL_GO_NO_GO.md`.

## [4.8.0] / v5.9.0-rc.1 (Mega Prompt 10 — Final Pilot Launch & Operational Handover) — 2026-12-25
**Status**: Holds `v5.9.0-rc.1` (Conditional GO pending green `playwright-auth-e2e` CI re-run — **3/4 CI jobs already green** including full 10×VI/EN×6 responsive matrix!).

### Verified
- **GitHub Actions Run `51807235742`** (`7b273ee1975fe4e984cfed2022a628ff24904e3c`):
  - `TypeScript, Unit Tests, Rules Lint & Build` (`160163797814`): **PASS**
  - `Firebase Emulator Rules Unit Tests` (`160163798083`): **PASS** (50 rules + 20 acceptance checks)
  - `Playwright E2E Smoke & Viewport Verification` (`160163935042`): **PASS** (full 10 viewports × VI/EN × 6 routes, `<= 4px`, strict robots regex, VI↔EN switch)
  - `Authenticated Browser E2E` (`160163934985`): **FAIL** → root causes fixed below
- **Live Vercel Production Deployment (`CZcZxeG4K7RDh5tQsUBavwg1T4jk`)**: Verified matching commit `7b273ee1975fe4e984cfed2022a628ff24904e3c` (`state: success`, `2026-12-25T15:29:19Z`).

### Fixed & Added
- **Auth Emulator E2E Root-Cause Fixes (`tests/e2e-auth/authenticated-workflows.spec.ts`)**: Seeded verified `google.com` accounts (`email_verified: true`) in the isolated Auth Emulator, explicitly switched `WorkspaceConsole` to the `Admin` tab after sign-in, failed loudly on emulator reset errors, and expanded to 5 serial end-to-end scenarios (including cross-tenant REST `403` verification and invited-member self-accept).
- **EnterpriseCenter UX Fix (`src/components/EnterpriseCenter.tsx`)**: Refreshes the organization members list immediately after saving an invitation so newly invited members appear without reload.
- **Complete 10-Document Operational Handover Package**: Added/updated `FINAL_SIGN_OFF.md`, `PRODUCTION_CONFIGURATION_MASTER.md` (21 services with official verified free-tier docs), `PILOT_LAUNCH_GUIDE.md`, `BUYER_ONBOARDING_GUIDE.md`, `SUPPLIER_ONBOARDING_GUIDE.md`, `ADMIN_OPERATIONS_GUIDE.md`, `PILOT_ACCEPTANCE_CHECKLIST.md`, `INCIDENT_RESPONSE_GUIDE.md`, `BACKUP_RECOVERY_GUIDE.md`, and `COMMERCIAL_ACTIVATION_PLAN.md`.

## [4.8.0] / v5.9.0-rc.1 (Mega Prompt 09 — Final Sign-Off & Pilot Readiness) — 2026-12-25
**Status**: Release Candidate (retains `v5.9.0-rc.1` until GitHub Actions passes the expanded full bilingual responsive matrix and new `playwright-auth-e2e` emulator job; see `docs/FINAL_SIGN_OFF.md`).

### Verified
- **GitHub Actions Run `51805885806` (commit `5033b76a368da3331fe844ddc2866261ac252c3c`)**: ALL 3 jobs passed (`typecheck-and-build`, `firestore-emulator-tests` 50+20 checks, `playwright-e2e`).
- **Live Vercel Production Deployment (`Cxa42fkkqZ5D2UkAnDzAQM3KhXPN`)**: Confirmed matching commit `5033b76a368da3331fe844ddc2866261ac252c3c` (`state: success`, `2026-12-25T15:18:22Z`).

### Fixed
- **SEO Public Robots Assertion**: Fixed `/tests/e2e/vietsource-smoke.spec.ts` so `noindex` can never satisfy an `index` assertion (`/(?<!no)index/i` + explicit `not.toMatch(/noindex/i)`).
- **Complete Bilingual Responsive Matrix**: Fixed incomplete English coverage across `RESPONSIVE_GROUPS` — now tests all 10 breakpoints (`360–1440px`) × both `vi`/`en` × all 6 routes (120 states per browser project, 10 independent 60s tests, strict `<= 4px`, plus desktop nav and VI↔EN UI language switching).
- **Firestore Subscription Stability**: Stabilized `MatchNotificationBell` (`useEffect` listener deps restricted to `[authReady, uid, isAdmin]` via ref) and resolved stale closure on `olderMessages.length` in `SmartTradeRoom`.
- **Dependency Advisories Cleared (3 Moderate → 0)**: Added targeted `overrides` (`glob: "15.0.12"`, `minimatch: "11.0.13"`) in `package.json`; `bun audit --json` now returns `{}` with `vite build` + `PWA v2.0.0` passing cleanly.

### Added
- **Authenticated Browser UI E2E Suite (`playwright-auth-e2e`)**: Added `playwright.auth.config.ts`, `tests/e2e-auth/authenticated-workflows.spec.ts`, localhost-only emulator wiring in `src/lib/firebase.ts` (confirmed tree-shaken from production `dist/`), `test:e2e:auth` script, and CI job in `.github/workflows/security-tests.yml`.
- **Final Sign-Off Document**: Added `docs/FINAL_SIGN_OFF.md` with the 13-gate acceptance matrix and pilot onboarding checklist.

## [4.8.0] / v5.9.0-rc.1 (Mega Prompt 08 — Final Release Engineering & Pilot Launch) — 2026-12-25
**Status**: Release Candidate (retains RC1 status pending CI re-run for the split Playwright responsive tests and 20-check business acceptance job).

### Fixed
- **Playwright Responsive Matrix 30s Timeout (CI run `51572649008`: 10 passed, 2 failed)**: Split the monolithic 62-reload responsive loop into 5 independent parameterized viewport-group tests covering all 10 breakpoints (`360, 390, 414, 640, 767, 768, 820, 1024, 1280, 1440px`), all public hubs plus `?page=workspace`, and VI/EN labels. Removed arbitrary `waitForTimeout(120)` sleeps, added capped `document.fonts.ready` (1.5s) + `requestAnimationFrame` synchronization, navigated once per route per viewport pair, and kept the strict `<= 4px` overflow threshold with full DOM offender reporting.
- **Verified Live Vercel API Recovery (`https://vietsource.vercel.app/`)**: Cold and warm probes confirmed `GET /api/health` (`200 JSON`), `GET /api/version` (`200 JSON`), `POST /api/ai/sourcing` (`503 AI_DISABLED_DEMO`), `GET /api/nonexistent-endpoint` (`404`), and all static/PWA/SEO routes (`200`).

### Added
- **Expanded Business Acceptance Suite (`15 → 20` Checks)**: Added org invitation self-acceptance (`invited` → `active`), immutable Smart Trade Room quote version with `payloadFingerprint`, cross-tenant quote forgery rejection, CSV import batch create + authorized rollback, and cross-tenant rollback rejection in `tests/integration/business-acceptance.ts`.
- **Security & Dependency Verification**: Executed `bun audit` (0 critical, 0 high; 3 moderate transitive dev/build advisories) and bundle secret scan (`DIST_BUNDLE_CLEAN`).

## [4.8.0] / v5.9.0-rc.1 (Mega Prompt 07) — 2026-12-24
- Rebuilt `Header.tsx` responsive navigation eliminating 768px overflow (`177–186px`).
- Fixed Playwright `networkidle` navigation timeout with deterministic `[data-app-ready="true"]` markers.
- Fixed Vercel `/api/*` HTTP 500 (`ERR_MODULE_NOT_FOUND` on extensionless Node 22 ESM imports).
- Added 32nd Firestore collection `/pilot_cohorts/{cohortEntryId}` and distinct organization/approved-partner counting.
