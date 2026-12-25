# Release Acceptance Checklist — V5.9 (`v4.8.0` / `v5.9.0-rc.1`)

**Current Designation**: **`v5.9.0-rc.1` (Release Candidate)** — retains RC status until the external CI re-run completes green for the split Playwright matrix and 20-check business acceptance suite.

| # | Mandatory Gate | Status | Evidence / Blocker |
| :--- | :--- | :--- | :--- |
| 1 | TypeScript (`tsc --noEmit`) | **PASS** | 0 errors (2026-12-25) |
| 2 | Firestore Rules Lint (`eslint firestore.rules`) | **PASS** | 0 errors across 32 collections |
| 3 | Unit Tests (`bun run test:unit`) | **PASS** | 46/46 pass (206 assertions, 6 files) |
| 4 | Production Build (`vite build`) | **PASS** | Built cleanly + PWA manifest/SW |
| 5 | Static & Built Asset Check (`verify:assets`) | **PASS** | 35/35 referenced assets verified |
| 6 | Bundle Secret Scan & Dependency Audit | **PASS (0 High/Crit)** | `DIST_BUNDLE_CLEAN`; `bun audit` 0 critical/high (3 moderate dev/build transitive advisories) |
| 7 | Commercial Safety Locks | **PASS** | Real payments, escrow, factoring, credit, payouts, paid AI (`AI_ENABLED=false`), and live ERP syncs locked disabled |
| 8 | Live Vercel API Acceptance (`https://vietsource.vercel.app/`) | **PASS** | Cold + warm verified 2026-12-25: `/api/health` 200 JSON, `/api/version` 200 JSON, `POST /api/ai/sourcing` 503 `AI_DISABLED_DEMO`, `/api/nonexistent-endpoint` 404, assets/PWA/SEO 200 |
| 9 | Pilot Data Governance (`/pilot_cohorts` + distinct KPIs) | **PASS (Code/Rules)** | Explicit cohort registry deployed live; prefix checks removed |
| 10 | Firestore Emulator Security Suite (50 scenarios) | **PENDING CI RE-RUN** | Passed in CI `51572649008`; no Java in container to re-run locally |
| 11 | Auth+Firestore Business Acceptance (20 checks) | **PENDING CI RE-RUN** | Expanded from 15 → 20 checks (`bun run test:acceptance`); wired into CI |
| 12 | Playwright Desktop & Mobile (Split 5-Group 10-Breakpoint Matrix) | **PENDING CI RE-RUN** | CI `51572649008` was 10 pass / 2 fail (monolithic 30s timeout); split into 5 independent tests (45s budget, 0 sleeps); no Chromium in container |
