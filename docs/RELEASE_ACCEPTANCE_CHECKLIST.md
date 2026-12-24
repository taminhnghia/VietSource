# Release Acceptance Checklist — V5.9 (`v4.8.0` / `v5.9.0-rc.1`)

**Current Designation**: **`v5.9.0-rc.1` (Release Candidate)** — will NOT promote to `V5.9 Pilot Ready` until every mandatory gate below shows PASS.

| # | Mandatory Gate | Status | Evidence / Blocker |
| :--- | :--- | :--- | :--- |
| 1 | TypeScript (`tsc --noEmit`) | **PASS** | 0 errors (2026-12-24) |
| 2 | Firestore Rules Lint (`eslint firestore.rules`) | **PASS** | 0 errors across 32 collections |
| 3 | Unit Tests (`bun run test:unit`) | **PASS** | 46/46 pass (206 assertions, 6 files) |
| 4 | Production Build (`vite build`) | **PASS** | Built cleanly + PWA manifest/SW |
| 5 | Static & Built Asset Check (`verify:assets`) | **PASS** | 35/35 referenced assets verified |
| 6 | Live Firestore Rules Deploy (`fax.DeployRules`) | **PASS** | Deployed 32 collections to `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` |
| 7 | Commercial Safety Locks | **PASS** | Real payments, escrow, factoring, credit, payouts, paid AI (`AI_ENABLED=false`), and live ERP syncs locked disabled |
| 8 | Firestore Emulator (50 scenarios) | **PENDING CI** | No Java in container; prior CI `51565524374` passed 46/46; 4 new `/pilot_cohorts` scenarios added |
| 9 | Auth+Firestore Business Acceptance (15 checks) | **PENDING CI** | Script ready (`bun run test:acceptance`), wired into `.github/workflows/security-tests.yml` |
| 10 | Playwright Desktop & Mobile (10 breakpoints, VI/EN) | **PENDING CI** | Fixed 768px overflow & `networkidle` timeout; no Chromium in container |
| 11 | Pilot Data Integrity & Explicit Cohort Registry | **PASS (Code/Rules)** | `/pilot_cohorts` replaces `pilot_` prefix checks; distinct provider/partner counting implemented |
| 12 | Live Vercel Acceptance (`https://vietsource.vercel.app/`) | **FAIL (Redeploy Needed)** | Root HTML/assets/SEO 200 OK; `/api/*` returned HTTP 500 pre-push due to extensionless ESM imports — **fixed locally, re-probe after GitHub push + Vercel deploy** |
