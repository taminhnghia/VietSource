# VietSource Global — Final GO / NO-GO Decision

**Decision Date:** 2026-12-25  
**Evaluated Release:** `v4.8.0` / `v5.9.0-rc.1`  
**Evaluated Commit:** `8fced0451da61a03a2726323b5801973020c1f8e`  
**Evaluated CI Run:** `51811557471`  
**Live Deployment:** `https://vietsource.vercel.app/` (Vercel Deployment ID: `2AzbovuX5vRMxdaCYtA72LWLHAbG`)

---

## Formal Decision Summary

| Release Gate | Decision | Rationale |
|--------------|----------|-----------|
| **Internal / Controlled Demo (`v4.8.0` / `v5.9.0-rc.1`)** | **GO** | Live Vercel deployment matches `8fced0451da61a03a2726323b5801973020c1f8e`; all public routes, `/api/health`, `/api/version`, security locks, `53/53` unit tests, `50` Firestore rules tests, `20` business acceptance checks, and full 10-viewport VI/EN Playwright matrix pass. |
| **V6.0 Code Complete – Configuration Ready** | **HOLD (Pending 4/4 CI)** | Local code, chunk splitting (`-70.8%` `dist/`), search typo/diacritics, 19 service adapters, and setup guide are complete, but CI job `playwright-auth-e2e` (`160177712144`) must turn green after pushing the hardened E2E spec. |
| **V5.9 Pilot Ready (Invitation-Only External Pilot)** | **HOLD** | Requires 4/4 green CI plus TIM completing pilot items in `docs/ONE_TIME_SERVICE_SETUP.md` (legal pack, backups, monitoring, real-device QA). |
| **V6.0 Production Ready** | **NO-GO (Not Yet Qualified)** | Requires sustained pilot telemetry, mobile Lighthouse audit, real-device & accessibility sign-off, and backup/restore drill evidence. |
| **Commercial Live (Real Money / Custody / Paid AI)** | **NO-GO (Locked Disabled)** | Real payments, escrow custody, factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), live external sync (`liveSyncEnabled: false`), and automated legal approvals remain intentionally disabled. |

---

## Evidence Matrix

| Gate | Status | Proof |
|------|--------|-------|
| TypeScript (`bun run typecheck`) | PASS | Exit 0 (local + CI `160177524801`) |
| Unit Tests (`bun run test:unit`) | PASS | 53 pass, 0 fail, 352 `expect()` calls (7 files, `477ms`) |
| Firestore Rules Lint (`bun run lint:rules`) | PASS | Exit 0 (local + CI `160177524801`) |
| Firestore Security & Business Acceptance (Emulators) | PASS | CI job `160177525012` (50 rules + 20 business checks) |
| Responsive Playwright (10 viewports × VI & EN × 6 routes) | PASS | CI job `160177712142` (`<= 4px`, strict robots regex, VI↔EN switch) |
| Authenticated Browser E2E (`playwright-auth-e2e`) | **HARDENED — RE-RUN PENDING** | CI `160177712144` failed; hardened with `expect.poll`, scroll-into-view, strict-mode fix, browser error diagnostics, and Scenario 6 |
| Production Build & Asset Verification | PASS | `vite build` (`1.47s`, 0 warnings), `dist/` `7.6 MB` (`-70.8%`), `verify:assets` (35/35), PWA precache 71 entries |
| Dependency Audit & Secret Scan | PASS | `bun audit --json` → `{}` (0 advisories); secret scan clean; emulator hooks tree-shaken |
| Live Vercel Production Checks | PASS | Deployment `2AzbovuX5vRMxdaCYtA72LWLHAbG`; all 6 pages & `/api/health` + `/api/version` HTTP 200; `POST /api/ai/sourcing` HTTP 503 (`AI_DISABLED_DEMO`) |

---

## Exact Conditions to Upgrade HOLD → V6.0 Code Complete – Configuration Ready

1. Push the SMP12 workspace changes to GitHub `main`.
2. Confirm **4/4** GitHub Actions jobs succeed on the new commit SHA.
3. Verify Vercel deploys that exact commit SHA and `/api/health` remains healthy.
4. Run mobile Lighthouse audits against `https://vietsource.vercel.app/` and record real LCP/CLS/TBT numbers in `docs/PERFORMANCE_REPORT.md`, then execute TIM's single session in `docs/ONE_TIME_SERVICE_SETUP.md`.

*Do not announce `V6.0 Code Complete – Configuration Ready`, `V5.9 Pilot Ready`, `V6.0 Production Ready`, or `Commercial Live` until the applicable conditions above are independently verified.*

