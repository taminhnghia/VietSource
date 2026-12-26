# VietSource Global — Final GO / NO-GO Decision

**Decision Date:** 2026-12-26  
**Evaluated Release:** `v4.8.0` / `v5.9.0-rc.1`  
**Evaluated Commit:** `189368554f1ab892e6f0f157c65e32f83fb3cfee`  
**Evaluated CI Run:** `51813159949`  
**Live Deployment:** `https://vietsource.vercel.app/` (Vercel Deployment ID: `H8bcD3tTv81WN3GXSuR6cJuxzb8y`)

---

## Formal Decision Summary

| Release Gate | Decision | Rationale |
|--------------|----------|-----------|
| **Internal / Controlled Demo (`v4.8.0` / `v5.9.0-rc.1`)** | **GO** | Live Vercel deployment matches `189368554f1ab892e6f0f157c65e32f83fb3cfee`; `61/61` unit tests, `50` Firestore rules tests, `20` business acceptance checks, and full 10-viewport VI/EN Playwright matrix pass. |
| **V6.0 Code Complete – Configuration Ready** | **HOLD (Pending 4/4 CI)** | SMP13 canonical config contract, server-side commercial locks, 8-state executable adapters, 19-service health UI, fail-closed filters, honest retail catalog, and PWA precache optimization are complete locally; CI job `playwright-auth-e2e` (`160182808694`) must turn green on `main`. |
| **V5.9 Pilot Ready (Invitation-Only External Pilot)** | **HOLD** | Requires 4/4 green CI plus TIM completing pilot items in `docs/ONE_TIME_SERVICE_SETUP.md` (legal pack, backups, monitoring, real-device QA). |
| **V6.0 Production Ready** | **NO-GO (Not Yet Qualified)** | Requires sustained pilot telemetry, mobile Lighthouse audit, real-device & accessibility sign-off, and backup/restore drill evidence. |
| **Commercial Live (Real Money / Custody / Paid AI)** | **NO-GO (Locked Disabled)** | Real payments, escrow custody, factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), live external sync (`liveSyncEnabled: false`), and automated legal approvals remain intentionally disabled server-side. |

---

## Evidence Matrix

| Gate | Status | Proof |
|------|--------|-------|
| Unit Tests (`bun run test:unit`) | PASS | 61 pass, 0 fail, 417 `expect()` calls (8 files, `521ms`) |
| Firestore Rules Lint (`bun run lint:rules`) | PASS | Exit 0 (local + CI `160182630318`) |
| Firestore Security & Business Acceptance (Emulators) | PASS | CI job `160182629884` (50 rules + 20 business checks) |
| Responsive Playwright (10 viewports × VI & EN × 6 routes) | PASS | CI job `160182808674` (`<= 4px`, strict robots regex, VI↔EN switch) |
| Authenticated Browser E2E (`playwright-auth-e2e`) | **DIAGNOSTICS ADDED — RE-RUN PENDING** | CI `160182808694` failed step 9; SMP13 added HTTP `>=400` logging, JSON reporter, and CI failure summary step |
| Production Build & Asset Verification | PASS | `vite build` (`1.83s`, 0 warnings), `dist/` `7.6M`, `verify:assets` (35/35), PWA precache `69` entries / `3474.64 KiB` |
| Dependency Audit & Secret Scan | PASS | `bun audit --json` → `{}` (0 advisories); `ZERO_SECRETS_OK`; no app emulator calls in prod chunks |
| Live Vercel Production Checks | PASS | Deployment `H8bcD3tTv81WN3GXSuR6cJuxzb8y` (`success`, `2026-12-25T16:17:05Z`) |

---

## Exact Conditions to Upgrade HOLD → V6.0 Code Complete – Configuration Ready

1. Push the SMP13 workspace changes to GitHub `main`.
2. Confirm **4/4** GitHub Actions jobs succeed on the new commit SHA (or diagnose any remaining failure using the new `Summarize authenticated E2E failures` CI step).
3. Verify Vercel deploys that exact commit SHA and `/api/health` remains healthy.
4. Run mobile Lighthouse audits against `https://vietsource.vercel.app/` and record real LCP/CLS/TBT numbers in `docs/PERFORMANCE_REPORT.md`, then execute TIM's single session in `docs/ONE_TIME_SERVICE_SETUP.md`.

*Do not announce `V6.0 Code Complete – Configuration Ready`, `V5.9 Pilot Ready`, `V6.0 Production Ready`, or `Commercial Live` until the applicable conditions above are independently verified.*

