# Release Notes — VietSource Global `v4.8.0` / `v5.9.0-rc.1`

- **Release Designation**: **`v5.9.0-rc.1` (Release Candidate)**
- **Technical Semver**: `4.8.0` (matches `package.json`, `src/lib/appVersion.ts`, `server/aiSourcingHandler.ts`, `/api/version.ts`, and footer)
- **Date**: 2026-12-24
- **Baseline Commit Cited**: `7c818301c317b4032e98948a02f612f179284ce8` (local container has no `.git` repo; final SHA will be recorded on GitHub sync)

## Key Mega Prompt 07 Fixes
1. **Responsive App Shell Rebuilt** — eliminated confirmed `177px–186px` overflow at `768px` across all 5 public routes using mobile drawer + bottom tabs, tablet 3 compact links + `More` overflow menu, compact desktop short labels, and full expanded desktop nav.
2. **Playwright Navigation Timeout Fixed** — replaced `waitUntil: 'networkidle'` (which hung on Firestore long-polling) with deterministic `[data-app-ready="true"]` readiness markers and expanded coverage to 10 breakpoints (`360–1440px`) in VI & EN.
3. **Vercel Serverless `/api/*` HTTP 500 Fixed** — diagnosed live `FUNCTION_INVOCATION_FAILED` (`ERR_MODULE_NOT_FOUND` on Node 22 ESM extensionless imports) across `/api/health`, `/api/version`, and `POST /api/ai/sourcing`; rebuilt handlers to be standalone ESM-safe with zero-crash fallbacks.
4. **Explicit Pilot Cohort Governance** — added 32nd Firestore collection `/pilot_cohorts/{cohortEntryId}` (deployed live), removed prefix-based `id.startsWith('pilot_')` filtering, and upgraded KPI queries to count distinct service-provider organizations and distinct approved sourcing partners.
5. **Security & Acceptance Suites Expanded** — 50 executable Firestore rules scenarios (`firestore.rules.test.ts`), 15 Auth+Firestore business acceptance checks (`tests/integration/business-acceptance.ts`), and 46 passing unit tests (`tests/unit/`).
6. **PWA Stale-Chunk Recovery** — added once-per-session guarded `vite:preloadError` reload handler in `src/main.tsx`.

## Promotion Criteria to `V5.9 Pilot Ready`
This release retains **Release Candidate (`v5.9.0-rc.1`)** status until:
- GitHub Actions passes all 3 jobs (Build/Unit/Assets, JDK 25 Emulator 50+15 checks, Playwright Chromium 10-breakpoint VI/EN).
- Vercel redeploy passes live `/api/health` (`200`), `/api/version` (`200`), and `POST /api/ai/sourcing` (`503`) probes.
