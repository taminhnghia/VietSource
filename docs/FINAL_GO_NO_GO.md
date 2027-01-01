# VietSource Global — Final GO / NO-GO Decision (SMP16)

**Decision Date:** 2026-12-31  
**Target Baseline:** `main@5c55f80af64b70aeb41ff3783790343c1f67c4c6` (PR #3 diverged from baseline — **do NOT merge PR #3 as-is**)  
**CI Run Remediated:** `52890914175` (missing `.env.supabase.vercel.example` due to `.gitignore` `.env*` + stale Super Admin fixtures)  
**Architecture:** GitHub + Vercel + **Supabase Free (`ap-southeast-1` Singapore)** (`VITE_DATA_PROVIDER="supabase"`) + legacy Firebase retained intact for rollback (`VITE_DATA_PROVIDER="firebase"`)  
**Sole Initial Super Admin:** `taminhnghia.com@gmail.com` (verified email only; former email denied without explicit grant)  
**Version Constants Held:** `v4.8.0` / `v5.9.0-rc.1` (`CODE FIRST → SERVICES LAST → ONE-TIME SETUP → GO LIVE`)  
**Live URLs:** `https://vietsource.vercel.app/` · `https://vietsource.asia/`

---

## Independent Release Gates

| Gate | Status | Verified Evidence / Remaining Requirement |
| --- | --- | --- |
| **GATE A: SMP16 Code Hardening & CI Closure** | **READY FOR BRANCH CI** | Verified in container: `eslint firestore.rules` **0 errors**, `bun run test:unit` **83/83 PASS (932 assertions, 11 files)**, `bun run build` **PASS (1.76s, 70 precache entries / 3738.46 KiB)**, `bun run verify:assets` **35/35 PASS**, Native Node API smoke **2/2 PASS**, secret scan **0 real secrets**, `.gitignore` exception `!.env.supabase.vercel.example` added, `firestore.rules.test.ts` (`51` scenarios), `business-acceptance.ts` (`28` checks), and `authenticated-workflows.spec.ts` synced to `taminhnghia.com@gmail.com` with negative denial checks for `roarcoffee.vn@gmail.com`. |
| **GATE B: Remote Emulator, Browser E2E & Live Postgres RLS** | **HOLD (Requires CI / Staging)** | This container has no `.git`, JDK, Chromium, Docker, `psql`, or Supabase CLI. After pushing to a separate hardening branch, confirm **4/4 GitHub Actions jobs** (`security-tests.yml` + `native-api-smoke.yml`) pass and execute `tests/supabase/rls-verification.sql` (wrapped in `ROLLBACK`) against the staging/target Supabase project. |
| **GATE C: One-Time Services Setup** | **PENDING (TIM)** | Complete [`docs/ONE_TIME_SERVICE_SETUP.md`](ONE_TIME_SERVICE_SETUP.md) once: create Supabase Free (`ap-southeast-1`), run schema migration (no demo seed on Production), enable Google OAuth, bulk-import `.env.supabase.vercel.example` into Vercel, keep legacy Firebase intact for rollback (`supabase/rollback/20261229_rollback_to_firebase.md`). |
| **GATE D: Pilot Ready (Customer Zero)** | **HOLD** | Requires Gates A–C plus live `/api/health` (`GET` HTTP `200`, `HEAD` empty body, `"dataProvider": "supabase"`, `"payosEnabled": false`), Google Login verification as `taminhnghia.com@gmail.com`, real-device QA (iOS Safari / Android Chrome), and backup/rollback drill. |
| **GATE E: Commercial Live** | **NO-GO (Locked Disabled)** | `AI_ENABLED`, `PAYOS_ENABLED`, `REAL_PAYMENTS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, `REAL_CREDIT_ENABLED`, and all `*_LIVE_ENABLED` ecosystem flags remain `"false"` server-side. |

*Do not merge to production, run production migrations, delete legacy Firebase data, or activate paid services until TIM explicitly approves and Gates B–D are verified.*
