# VietSource Global — Final GO / NO-GO Decision

**Decision Date:** 2026-12-26  
**Evaluated Release:** `v4.8.0` / `v5.9.0-rc.1` (Target: **`V6.0.0-RC2`** after 4/4 CI green)  
**Evaluated Commit:** `616583489e6859b5a0d9a3b7c90f1396b29f7617`  
**Evaluated CI Run:** `51928277798`  
**Live Deployment:** `https://vietsource.vercel.app/`

---

## Formal Decision Summary

| Release Gate | Decision | Rationale |
|--------------|----------|-----------|
| **Internal / Controlled Demo (`v4.8.0` / `v5.9.0-rc.1`)** | **GO** | `62/62` unit tests, `50` Firestore rules tests, `20` business acceptance checks (extended locally to **23**), and full 10-viewport VI/EN Playwright matrix pass on baseline `616583489e6859b5a0d9a3b7c90f1396b29f7617`. |
| **V6.0.0-RC2 / Code Complete – Configuration Ready** | **HOLD (Pending 4/4 CI)** | P0 root cause in CI job `160551459939` (`allow list` static query evaluation on `/organizations`, error masking in `EnterpriseCenter`, missing owner membership persistence, brittle toast assertion) is fixed locally along with cache/CI hardening; push to `main` and confirm 4/4 CI green. |
| **V5.9 Pilot Ready (Invitation-Only External Pilot)** | **HOLD** | Requires 4/4 green CI plus TIM completing pilot items in `docs/ONE_TIME_SERVICE_SETUP.md` (legal pack, backups, monitoring, real-device QA). |
| **V6.0 Production Ready** | **NO-GO (Not Yet Qualified)** | Requires sustained pilot telemetry, mobile Lighthouse audit, real-device & accessibility sign-off, and backup/restore drill evidence. |
| **Commercial Live (Real Money / Custody / Paid AI)** | **NO-GO (Locked Disabled)** | Real payments, escrow custody, factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), live external sync (`liveSyncEnabled: false`), and automated legal approvals remain intentionally disabled server-side. |

---

## Evidence Matrix

| Gate | Status | Proof |
|------|--------|-------|
| TypeScript (`tsc --noEmit`) | PASS | Exit 0 (local) |
| Unit Tests (`bun run test:unit`) | PASS | **62 pass, 0 fail, 692 `expect()` calls** (8 files, `551ms`, includes 5-locale i18n parity check) |
| Firestore Rules Lint (`bun run lint:rules`) | PASS | Exit 0 (local + CI `160551221674`) |
| Firestore Security & Business Acceptance (Emulators) | PASS (23 checks ready) | CI job `160551221857` (50 rules + 20 business checks); steps 21–23 (`organizations` `list` queries) added locally for next CI run |
| Responsive Playwright (10 viewports × VI & EN × 6 routes) | PASS | CI job `160551459735` (`<= 4px`, strict robots regex, VI↔EN switch) |
| Authenticated Browser E2E (`playwright-auth-e2e`) | **FIXED LOCALLY — RE-RUN PENDING** | CI `160551459939` failed line 281 (`Organization saved to Firestore`); fixed in `firestore.rules`, `enterpriseService.ts`, `EnterpriseCenter.tsx`, and `authenticated-workflows.spec.ts` |
| Production Build & Asset Verification | PASS | `vite build` (`1.79s`, 0 warnings), `dist/` `7.6M`, `verify:assets` (35/35), PWA precache `69` entries / `3475.67 KiB` |
| Dependency Audit & Secret Scan | PASS | `bun audit --json` → `{}` (0 advisories); `ZERO_SECRETS_OK` |
| Cache & CI Hardening | PASS | `/src/assets/(.*)` → `max-age=3600, must-revalidate`; map tile cache `60` entries / `1 day`; `actions/setup-java@v5` |

---

## Exact Conditions to Upgrade HOLD → V6.0.0-RC2 / Code Complete

1. Push the workspace changes to GitHub `main`.
2. Confirm **4/4** GitHub Actions jobs succeed on the new commit SHA (especially `playwright-auth-e2e` and the 23-check `business-acceptance.ts` suite).
3. Deploy updated `firestore.rules` to production Firebase if live Firestore rules need syncing with the `/organizations` `allow list` fix.
4. Verify Vercel deploys that exact commit SHA and `/api/health` remains healthy.
5. Run mobile Lighthouse audits against `https://vietsource.vercel.app/` and record real LCP/CLS/TBT numbers in `docs/PERFORMANCE_REPORT.md`, then execute TIM's single session in `docs/ONE_TIME_SERVICE_SETUP.md`.

*Do not announce `V6.0.0-RC2`, `V6.0 Code Complete – Configuration Ready`, `V5.9 Pilot Ready`, `V6.0 Production Ready`, or `Commercial Live` until the applicable conditions above are independently verified.*

