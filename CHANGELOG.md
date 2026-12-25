# Changelog — VietSource Global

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
