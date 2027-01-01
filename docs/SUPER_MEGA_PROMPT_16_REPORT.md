# VietSource Global — Super Mega Prompt 16 Report

**Date:** 2026-12-31  
**Baseline:** `main@5c55f80af64b70aeb41ff3783790343c1f67c4c6` (PR #3 NOT merged as-is)  
**Target CI Failure Closed:** Run `52890914175`  
**Standard:** `CODE FIRST → SERVICES LAST → ONE-TIME SETUP → GO LIVE`  
**Status:** Code-hardened in workspace, awaiting push to a separate hardening branch via GitHub sync + remote CI execution + Owner One-Time Setup.

---

## 1. CI Run `52890914175` — Root Causes & Fixes Applied

| Root Cause | Fix Applied | Files Updated |
| --- | --- | --- |
| `.env.supabase.vercel.example` existed locally but was ignored by `.gitignore` `.env*` rule, breaking unit checks in CI | Added exact negation rule `!.env.supabase.vercel.example` right after `!.env.example` (zero real secrets in file; Vercel bulk-import ready) | `.gitignore`, `tests/unit/supabaseMigration.test.ts` |
| Stale Super Admin fixture (`roarcoffee.vn@gmail.com`) remained in Business Acceptance & Authenticated E2E tests | Synced Super Admin fixtures to **`taminhnghia.com@gmail.com`** (`email_verified: true`) across rules, integration, and authenticated E2E | `tests/integration/business-acceptance.ts`, `tests/e2e-auth/authenticated-workflows.spec.ts` |
| Missing explicit negative regression tests ensuring former bootstrap email is DENIED without an explicit `/admins` grant | Added Scenario **51** to `firestore.rules.test.ts` and Step **28** to `tests/integration/business-acceptance.ts` verifying `roarcoffee.vn@gmail.com` is denied `pilot_cohorts` read and supplier verification write; updated CI workflow step label to `51 scenarios / 28 checks` | `firestore.rules.test.ts`, `tests/integration/business-acceptance.ts`, `.github/workflows/security-tests.yml` |
| Native Node API smoke workflow did not explicitly lock `PAYOS_ENABLED` | Added `PAYOS_ENABLED: 'false'` alongside `AI_ENABLED` and `REAL_*_ENABLED` locks | `.github/workflows/native-api-smoke.yml` |

*Note: `firestore.rules` was already synced to `taminhnghia.com@gmail.com` and deployed to `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` in the immediately preceding turn.*

---

## 2. Supabase Hardening, Tenant Isolation & Rollback

- **Tightened RLS Policies** (`supabase/migrations/20261229000001_vietsource_schema_and_rls.sql`):
  - `rfqs_select`: restricted from `USING (true)` to `USING (status = 'open' OR buyer_uid = public.current_uid_text() OR public.is_admin())`.
  - `group_buys_select`: restricted from `USING (true)` to `USING (status IN ('open', 'moq_reached') OR creator_uid = public.current_uid_text() OR public.is_admin())`.
  - `org_members_update`: added strict `WITH CHECK` preventing an invited member from self-promoting to `role = 'owner'` or altering `member_uid` when accepting an invite.
  - `storage.objects`: added owner-folder-or-admin `DELETE` policies for private buckets `trade-documents` and `compliance-vault`.
- **Expanded Executable RLS Verification Harness** (`tests/supabase/rls-verification.sql`):
  - Wrapped in `BEGIN; ... ROLLBACK;` (zero data pollution).
  - Covers anon denials (`orders`, `organizations`, `pilot_feedback`, `users`, `partners`, `commission_ledger`), former bootstrap email denial, `users` `INSERT`/`UPDATE` role self-escalation blocking, cross-tenant org isolation, verified Super Admin recognition, unverified email spoof rejection, revoked member isolation, supplier self-verification trigger blocking, Buyer/Supplier/outsider isolation on `orders`/closed `rfqs`/`rfq_quotes`, partner self-referral & `commission_ledger` write denial, invited member owner self-promotion blocking, atomic RPC checks (`place_reverse_auction_bid`, `book_lcl_slot`), and `demo` vs `production` environment separation.
- **Rollback & Backup Readiness** (`supabase/rollback/20261229_rollback_to_firebase.md`):
  - Added mandatory pre-rollback `pg_dump` export and non-destructive `gcloud firestore export` commands, UTC delta-timestamp tracking, and a zero-data-loss checklist. Legacy Firebase remains untouched.

---

## 3. Operational Docs Synced
- `README.md`
- `docs/ONE_TIME_SERVICE_SETUP.md`
- `docs/PRODUCTION_SETUP_TIM.md`
- `docs/PRODUCTION_ENV_MASTER.md`
- `docs/FINAL_GO_NO_GO.md`
- `docs/ADMIN_OPERATIONS_GUIDE.md`
- `docs/PILOT_LAUNCH_GUIDE.md`
- `docs/SUPER_MEGA_PROMPT_16_REPORT.md` (this report)

Historical reports (`docs/SUPER_MEGA_PROMPT_11_REPORT.md`, `docs/SUPER_MEGA_PROMPT_12_REPORT.md`) were intentionally preserved untouched.

---

## 4. Verification Results (Exact Container Outputs)

| Suite | Result | Details |
| --- | --- | --- |
| `bun run lint:rules` | **PASS** | `eslint firestore.rules` exited 0 |
| `bun run test:unit` | **PASS** | **83 pass, 0 fail**, 932 `expect()` calls across 11 files (`925ms`) |
| `bun run build` | **PASS** | Vite production build in `1.76s`; PWA `70` precache entries (`3738.46 KiB`) |
| `bun run verify:assets` | **PASS** | `35` referenced assets verified in source + `dist/` |
| Native Node API smoke | **PASS** | `tests/native-api/health-version.test.mjs`: **2/2 pass** (`530.48ms`) |
| Secret scan | **PASS** | `0` real secrets found (only browser-key guard `startsWith('sb_secret_')` in `src/lib/supabaseClientConfig.ts:68`) |
| `bun audit --json` | **INFO (Transitive Findings)** | Reported transitive advisories in `@isaacs/nonrecursive-glob-match` (moderate), `glob` (low), `minimatch` (moderate), and `ws` (high). Review dependency bumps in a dedicated PR after CI closure. |
| `tsc --noEmit` / `lint_applet` & `compile_applet` | See final turn check | Executed cleanly at end of build |
| Commit / GitHub Actions Run ID | **NOT AVAILABLE IN CONTAINER** | Container has no `.git` repository; push via AI Studio GitHub sync to a **separate hardening branch** to obtain a commit SHA and CI run ID |
| Firestore Emulator (`51`+`28`), Playwright E2E, Auth E2E, Live Postgres `rls-verification.sql` | **NOT RUN IN CONTAINER** | Container lacks JDK, Chromium, Docker, `psql`, and Supabase CLI. Run in GitHub Actions and Supabase SQL Editor |

---

## 5. Commercial Safety Locks (ALL Kept OFF)
`AI_ENABLED="false"`, `PAYOS_ENABLED="false"`, `REAL_PAYMENTS_ENABLED="false"`, `REAL_ESCROW_ENABLED="false"`, `REAL_FACTORING_ENABLED="false"`, `REAL_CREDIT_ENABLED="false"`, and all `*_LIVE_ENABLED` ecosystem flags remain strictly `"false"`.

---

## 6. Consolidated One-Time Setup Checklist for TIM
1. **Sync & Review on Separate Hardening Branch**: Push workspace changes via the GitHub action to a new branch (do NOT merge PR #3 or directly to `main`), wait for **all GitHub Actions jobs** (`security-tests.yml` + `native-api-smoke.yml`) to pass.
2. **Create Supabase Free Project (`ap-southeast-1` Singapore)**: Enable Google OAuth (add `vietsource.vercel.app` & custom domain callback URLs).
3. **Run Schema Migration (Clean Production DB)**: Execute `supabase/migrations/20261229000001_vietsource_schema_and_rls.sql`. Do **NOT** execute `20261229000002_seed_demo_only.sql` on Production.
4. **Verify Live RLS**: Execute `tests/supabase/rls-verification.sql` in Supabase SQL Editor (`ROLLBACK` leaves DB clean) and confirm all `PASS` notices.
5. **Bulk-Import Env Vars into Vercel**: Import `.env.supabase.vercel.example`, fill only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `APP_URL`, and `PRIMARY_DOMAIN`; keep all commercial flags `"false"` and leave `SUPABASE_SERVICE_ROLE_KEY` blank until server admin scripts are needed.
6. **Verify Live Endpoints & Customer Zero Flow**: Confirm `GET /api/health` returns HTTP `200` (`HEAD` empty body, `"dataProvider": "supabase"`, `"payosEnabled": false`), sign in with Google as **`taminhnghia.com@gmail.com`**, and test Admin CMS, Supplier onboarding, Buyer onboarding, Marketplace, RFQ, Procurement, and Smart Trade Room on desktop and mobile.
7. **Keep Legacy Firebase Untouched**: Retain `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` strictly for rollback (`VITE_DATA_PROVIDER="firebase"`).
