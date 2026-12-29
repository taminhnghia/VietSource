# VietSource Global — Final GO / NO-GO Decision (SMP15)

**Decision Date:** 2026-12-28  
**GitHub `main` Baseline:** `17b922b302c614721d7250361b5ce9a02d4d0752` (code baseline `675fd851c6a891077596d011b1c6044baa3a7c22`, PR #1 merged from `c137fbc908e89ac4fb1d14d80a71d14ac9e4fa14`)  
**Observed CI on `main`:** `52446031006` (**4/4 PASS**) · prior `675fd851c6` run `52432318728` (**4/4 PASS**)  
**Open PR #2 (Mr. Dot):** `https://github.com/taminhnghia/VietSource/pull/2` — head `190d2bc863a25ed743954c4582070abe8fcccb3d`, `draft=true`, `mergeable=true` (`mergeable_state=clean`, `base.sha=675fd851c6`, diverged 2 ahead / 2 behind `17b922b3` with zero overlapping files), Native Node 22/24 CI `52350666263` (**2/2 PASS**)  
**Version Constants Held:** `v4.8.0` / `v5.9.0-rc.1` (target: `Final Code Freeze → One-Time Setup → Go Live`)  
**Live URLs:** `https://vietsource.vercel.app/` · `https://vietsource.asia/`

---

## Independent Release Gates

| Gate | Status | Verified Evidence / Remaining Requirement |
| --- | --- | --- |
| **GATE A: Code Complete (PR #1 on `main`)** | **PASS** | `main@17b922b3` passes **4/4** CI jobs (`52446031006`). Local container verification matches `main`: `70/70` unit tests (797 assertions across 10 files), `tsc --noEmit` 0 errors, `eslint firestore.rules` 0 errors, `vite build` (`1.82s`, 69 precache entries / `3497.34 KiB`), `verify:assets` `35/35`, `bun audit --json` `{}`, `ZERO_SECRETS_OK`. |
| **GATE B: Runtime API Closure (PR #2)** | **HOLD (Awaiting TIM Approval + Live Check)** | Native Node `v22.24.0` on `main` reproduces `ERR_MODULE_NOT_FOUND` for extensionless imports in `api/health.ts` and `api/version.ts`. Live `vietsource.vercel.app` and `vietsource.asia` return **HTTP 500 `FUNCTION_INVOCATION_FAILED`**. PR #2 fixes both imports with `.ts` (`52350666263` PASS). PR #2 Vercel Preview currently returns **HTTP 302** (`Protected by Vercel Authentication`) to unauthenticated probes — must verify `GET` JSON HTTP 200 and `HEAD` empty body with authenticated Vercel access, mark PR #2 ready from draft, run full `security-tests.yml` on PR #2 if required, and obtain TIM approval to merge. |
| **GATE C: One-Time Services Setup** | **PENDING (TIM)** | Complete `docs/PRODUCTION_SETUP_GUIDE.md` & `docs/PRODUCTION_ENV_MASTER.md` using existing/free-tier services first (Firebase DB `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`, deploy `firestore.rules`, Authorized Domains, `APP_URL`/`PRIMARY_DOMAIN`/`APP_RUNTIME_MODE=production`, `STORAGE_BUCKET`, `BACKUP_GCS_BUCKET`, transactional email + SPF/DKIM/DMARC, optional `SENTRY_DSN`/`FCM_VAPID_PUBLIC_KEY`/`VITE_ANALYTICS_ID`). |
| **GATE D: Pilot Ready** | **HOLD** | Requires Gates A–C plus post-merge live `/api/health` & `/api/version` HTTP 200 verification, mobile Lighthouse audit, real-device QA (iOS Safari / Android Chrome), and backup restore drill. |
| **GATE E: Commercial Live** | **NO-GO (Locked Disabled)** | `AI_ENABLED`, `REAL_PAYMENTS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, `REAL_CREDIT_ENABLED`, and all `*_LIVE_ENABLED` ecosystem flags remain `false` server-side. |

*Do not merge PR #2, deploy production, or announce Go Live until TIM explicitly approves and the remaining Gate B–D evidence is verified.*
