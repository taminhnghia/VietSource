# Changelog — VietSource Global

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
