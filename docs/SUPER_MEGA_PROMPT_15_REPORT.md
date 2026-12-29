# VietSource Global — SMP15 Final Synchronization & Runtime Closure Report

**Release Standard:** TIM Tech Development Standard V1.0 (`FINAL CODE FREEZE → ONE-TIME SETUP → GO LIVE`)  
**Report Date:** 2026-12-28  
**GitHub `main`:** `17b922b302c614721d7250361b5ce9a02d4d0752` (PR #1 code merged at `675fd851c6a891077596d011b1c6044baa3a7c22`)  
**CI on `main`:** `52446031006` (**4/4 PASS**) · prior `675fd851c6` run `52432318728` (**4/4 PASS**)  
**Open PR #2:** `https://github.com/taminhnghia/VietSource/pull/2` (head `190d2bc863a25ed743954c4582070abe8fcccb3d`, CI `52350666263` **2/2 Native Node 22/24 PASS**)  
**Target Gate:** `Gate B — HOLD` (awaiting authenticated PR #2 preview check, TIM approval to merge PR #2, and live `/api/health` & `/api/version` HTTP 200 verification)

---

## 1. PR #1 Merged State Preserved on `main`
Merged in PR #1 (`dot/fix-storefront-membership-20261229`, head `c137fbc908e89ac4fb1d14d80a71d14ac9e4fa14` → merge commit `675fd851c6a891077596d011b1c6044baa3a7c22`):
- `src/lib/membershipDuration.ts` — `MembershipDuration` (`3 | 6 | 12 | 24 | 36`), `DEFAULT_MEMBERSHIP_DURATION = 12`, `isMembershipDuration()`, `normalizeMembershipDuration()`, UTC month-end clamping `computeExpiryDateIso()`.
- `src/components/QuickStorefrontStudio.tsx` — uses centralized membership duration normalization and safe expiry computation.
- `playwright.auth.config.ts` — prevents Playwright HTML reporter from overwriting JSON results.
- `tests/unit/membershipDuration.test.ts` — 3 focused regression tests covering missing/invalid legacy terms, valid terms, and end-of-month/leap-day clamping.
- `tests/e2e-auth/authenticated-workflows.spec.ts` — verified passing inside CI `52432318728` and `52446031006`.

*Documentation correction:* Commit `17b922b3` had previously carried over stale pre-PR1 draft docs referencing CI `51940830289` and `74/74` unit tests. This report, `docs/FINAL_GO_NO_GO.md`, and `docs/TEST_RESULTS.md` are now synchronized strictly to the verified `main` code and CI `52446031006`.

---

## 2. PR #2 Status & Mergeability Analysis
- **URL:** `https://github.com/taminhnghia/VietSource/pull/2`
- **Live GitHub API State:** `state=open`, `draft=true`, `merged=false`, **`mergeable=true`**, **`mergeable_state=clean`**, `rebaseable=true`.
- **Root Cause of Diverged / Earlier Stale Mergeable Status:**
  - PR #2's branch (`dot/verify-native-api-entrypoints-20261229`, commits `27dd352692` & `190d2bc863`) was originally stacked on PR #1 (`c137fbc908`), while PR #1 landed on `main` via merge commit `675fd851c6` and docs updated at `17b922b3`.
  - GitHub compare `17b922b3...190d2bc8` reports `diverged` (`2 ahead / 2 behind`, `merge_base=c137fbc908`), **with ZERO file overlap**:
    - `17b922b3` touched only 3 `docs/*.md` files.
    - PR #2 touches only `.github/workflows/native-api-smoke.yml`, `api/health.ts` (`+1/-1`), `api/version.ts` (`+1/-1`), and `tests/native-api/health-version.test.mjs`.
- **Native Runtime Confirmation:** Running `node --experimental-strip-types` (`v22.24.0`) against `main`'s current `api/health.ts` and `api/version.ts` reproduces `ERR_MODULE_NOT_FOUND` on extensionless `../src/lib/configContract`, confirming PR #2's `.ts` import fix is required.
- **No Duplicate PR / No Force Push:** PR #2 remains untouched; to run the full `security-tests.yml` against latest `main`, Mr. Dot can merge `origin/main` into PR #2 (no force push) and mark the draft Ready for Review once TIM approves.

---

## 3. Verification Summary (2026-12-28)
- **GitHub Actions `52446031006` (`main@17b922b3`):** **4/4 PASS** (Rules/Emulator, TypeScript/Unit/Lint/Build, Auth Browser E2E, Playwright Smoke/Viewport).
- **GitHub Actions `52350666263` (PR #2 `@190d2bc8`):** **2/2 PASS** (Native Node 22 & 24 HTTP smoke) + Vercel Preview Comments PASS.
- **Local Container (`main@17b922b3`):** `tsc --noEmit` PASS · `eslint firestore.rules` PASS · `bun run test:unit` **70/70 (797 assertions, 10 files)** · `vite build` PASS (`1.82s`, 69 precache entries / `3497.34 KiB`) · `verify:assets` **35/35** · `bun audit --json` `{}` · `ZERO_SECRETS_OK`.
- **Live HTTP Probes:**
  - PR #2 Vercel Preview (`vietsource-git-dot-verify-native-7d3070-tims-projects-e911dbce.vercel.app`): **HTTP 302** (`Protected by Vercel Authentication` — requires authenticated Vercel session to verify GET JSON 200 & HEAD empty body).
  - Production `vietsource.vercel.app` & `vietsource.asia`: **HTTP 500 `FUNCTION_INVOCATION_FAILED`** (GET & HEAD) until PR #2 is merged & deployed.

---

## 4. Setup Wizard (10 Steps) & 23-Service One-Time Setup Readiness
Reusing existing/free infrastructure (`src/components/ProductionSetupWizard.tsx`, `src/lib/serviceAdapters.ts`):
- **Ready / Free-Tier Reuse (6 services):** `cdn` (Vercel Edge), `vercel_deployment` (existing project), `maps` (Leaflet free tiles, bounded 60/day cache), `search` (built-in VI/EN), `notifications` (in-app ready; optional `FCM_VAPID_PUBLIC_KEY`), `webhooks` (adapter ready; `WEBHOOK_SIGNING_SECRET` only when enabling integrations).
- **One-Time Setup Required (8 services):** `auth` + `database` (existing DB `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`, deploy `firestore.rules`, Authorized Domains, `VITE_FIREBASE_*`), `domain_dns` (`APP_URL`, `PRIMARY_DOMAIN`, `APP_RUNTIME_MODE=production` on Prod only), `file_storage` (`STORAGE_BUCKET`), `backup` (`BACKUP_GCS_BUCKET` + export schedule), `transactional_email` (free tier e.g. Resend + SPF/DKIM/DMARC), `error_monitoring` (`SENTRY_DSN` free tier), `analytics` (optional `VITE_ANALYTICS_ID`).
- **Locked Disabled Server-Side (9 services — remain `false`):** `ai` (`AI_ENABLED`), `payments` (`REAL_PAYMENTS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, `REAL_CREDIT_ENABLED`), and 7 TIM ecosystem adapters (`NEXO_ERP_LIVE_ENABLED`, `NEXO_ONE_LIVE_ENABLED`, `VINAOFFICE_LIVE_ENABLED`, `SOCIVI_LIVE_ENABLED`, `BIZBOX_LIVE_ENABLED`, `ROAR_COFFEE_LIVE_ENABLED`, `TIM_TECH_HUB_LIVE_ENABLED`).
