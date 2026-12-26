# VietSource Global — Super Mega Prompt 13 Execution Report

**Standard**: TIM TECH DEVELOPMENT STANDARD V1.0 (*CODE FIRST · SERVICES LAST · ONE-TIME SETUP · GO LIVE AFTER TIM APPROVAL*)
**Baseline Commit**: `616583489e6859b5a0d9a3b7c90f1396b29f7617` (`main`)
**Current Release Constants**: `v4.8.0` / `v5.9.0-rc.1` (intentionally held aligned with unit/smoke assertions until 4/4 CI green; **Target Release: `V6.0.0-RC2`**)
**Live Preview Deployment**: `https://vietsource.vercel.app/`
**Observed Latest CI Run**: `51928277798` (`3/4` green, `1/4` failing)
**Release Decision**: **HOLD** — Do NOT claim `V6.0.0-RC2`, `V6.0 Code Complete – Configuration Ready`, `Pilot Ready`, `Production Ready`, or `Commercial Live` until all `4/4` GitHub Actions jobs pass on `main`.

---

## 1. CI Run `51928277798` Snapshot & P0 Root-Cause Resolution

| Job | Status | Notes |
| --- | --- | --- |
| TypeScript, Unit Tests, Rules Lint & Build (`160551221674`) | PASS | Typecheck, rules lint, unit tests, production build & assets green |
| Firebase Emulator Rules Unit Tests (`160551221857`) | PASS | 50 security rules + 20 business acceptance checks (extended locally to **23** with org `list` query checks) |
| Playwright E2E Smoke & Viewport Verification (`160551459735`) | PASS | 10 viewports × VI/EN × 6 routes (`<= 4px` overflow) |
| Authenticated Browser E2E (`160551459939`) | **FAIL → FIXED LOCALLY** | Failed step 9 at `tests/e2e-auth/authenticated-workflows.spec.ts:281` (`Organization saved to Firestore`) |

### Confirmed P0 Root Cause (`160551459939`, Line 281)
1. **Firestore `allow list` static query evaluation**: `firestore.rules` wrapped `/organizations/{orgId}` `allow list` inside helper `isOrgActiveMember(resource.data)` (which checks `('memberUids' in orgData) && orgData.memberUids is list && request.auth.uid in orgData.memberUids || isAdmin()`). Immediately after `createEnterpriseOrg()` saved the org doc, `fetchMyOrganizations()` executed `where('ownerUid', '==', uid)` and `where('memberUids', 'array-contains', uid)` — neither of which was covered by `firestore.rules.test.ts` or `business-acceptance.ts` (they only called `getDoc`).
2. **Error masking in UI**: `EnterpriseCenter.tsx` routed `catch` errors into `setNotice(...)` (blue status box) instead of `setErrorMsg(...)` (red alert box), hiding the underlying failure while Playwright waited on transient toast text `/Organization saved to Firestore/i`.
3. **Owner membership persistence**: `createEnterpriseOrg()` did not persist an explicit active `owner` doc in `/organizations/{id}/members/{ownerUid}`.

### P0 Fixes Applied Locally (Pending Push + CI Re-Run)
- **`firestore.rules`**: Simplified `/organizations/{orgId}` `allow list` to flat, statically verifiable predicates: `resource.data.ownerUid == request.auth.uid || request.auth.uid in resource.data.memberUids || isAdmin()` (kept `isOrgActiveMember` on `allow get`).
- **`src/services/enterpriseService.ts`**: Added optional `ownerEmail` to `createEnterpriseOrg()` to persist an explicit active `owner` membership doc in `/organizations/{id}/members/{ownerUid}`.
- **`src/components/EnterpriseCenter.tsx`**: Added `creatingOrg` double-submit guard, cleared stale `errorMsg`/`notice` before actions, routed all `catch` errors to `setErrorMsg(...)`, passed `ownerEmail`, hid `Revoke` on the owner row (`m.role !== 'owner' && m.memberUid !== activeOrg.ownerUid`), and added stable `data-testid` selectors.
- **`tests/e2e-auth/authenticated-workflows.spec.ts`**: Replaced transient toast assertions with stable `data-testid` selectors, fail-fast on visible `enterprise-error`, `expect.poll` persistence verification for org docs + owner membership + `staff1@pilot.test` revocation + requisition + reload persistence, and explicit `buyerOrgId` precondition guard in Test 3.
- **`tests/integration/business-acceptance.ts`**: Added checks **21–23** testing `organizations` `list` queries (`ownerUid ==`, `memberUids array-contains`, and cross-tenant `list` denial).
- **Diagnostics**: JSON reporter (`playwright-auth-report/results.json`), HTTP `>= 400` response logging, `[E2E start/pass/fail]` markers, and CI failure summary step.

---

## 2. Executable Code Changes Completed (CODE FIRST)

1. **Canonical Configuration Contract (`src/lib/configContract.ts`)** — unified env names across `api/health.ts`, `api/version.ts`, `server/aiSourcingHandler.ts`, `src/lib/serviceAdapters.ts`, placeholder rejection, secret redaction, and server-side commercial locks (`AI_ENABLED`, `REAL_*_ENABLED`, `*_LIVE_ENABLED`).
2. **Executable 8-State Service Adapters (`src/lib/serviceAdapters.ts`) + 19-Service Health Matrix (`src/components/MarketPilotCenter.tsx`)** — separated config validation, probes, retry/backoff, idempotent replay, and redacted audit logs for all **19 registered services**.
3. **Fail-Closed Marketplace Filtering & Honest Retail Catalog (`src/lib/marketplaceFilters.ts`, `src/components/B2BMarketplaceView.tsx`, `src/components/RetailMallView.tsx`, `src/App.tsx`)** — fail-closed `verifiedOnly`, numeric guards, `scopeKey`-isolated saved searches, and removed ID-hashed ratings/sold counts.
4. **i18n Parity Regression Test (`tests/unit/configAndAdapters.test.ts`)** — verifies every key in `TRANSLATIONS` and `CATEGORY_LABELS` is present and non-empty across all 5 locales (`vi`, `en`, `zh`, `ja`, `ko`).
5. **Cache Headers, Map Tile Cap & CI Maintenance (`vercel.json`, `vite.config.ts`, `.github/workflows/security-tests.yml`)**:
   - Changed unbundled `/src/assets/(.*)` cache header from 1-year `immutable` to `public, max-age=3600, must-revalidate` (hashed `/assets/(.*)` remains immutable).
   - Reduced `free-map-tiles-cache` from `maxEntries: 220` / `14 days` to `maxEntries: 60` / `1 day`.
   - Excluded lazy `vendor-charts` and `vendor-map` chunks from eager PWA precaching (`4065.38 KiB` → `3475.67 KiB`, `69` entries).
   - Upgraded `actions/setup-java@v4` → `actions/setup-java@v5` in both emulator CI jobs.

---

## 3. Measured Verification Results (Local Container)

- **TypeScript (`tsc --noEmit` / `lint_applet`)**: PASS (`0` errors).
- **Unit Tests (`bun run test:unit`)**: **`62 pass / 0 fail`** (`692` assertions across `8` test files, `551ms`).
- **Firestore Rules Lint (`bun run lint:rules`)**: PASS (`0` errors).
- **Production Build (`bun run build`)**: PASS (`1.79s`, `dist/` total `7.6M`).
  - `index`: `489.32 kB` (`120.87 kB` gzip)
  - `vendor-firebase`: `588.01 kB` (`175.95 kB` gzip)
  - `vendor-charts`: `492.74 kB` (`139.97 kB` gzip, runtime cached)
  - `vendor-react`: `394.51 kB` (`120.27 kB` gzip)
  - `vendor-map`: `148.28 kB` (`43.13 kB` gzip, runtime cached)
  - `vendor-icons`: `36.44 kB` (`11.83 kB` gzip)
  - PWA precache: `69` entries (`3475.67 KiB`)
- **Static & Built Asset Check (`bun run verify:assets`)**: PASS (`35/35` assets).
- **Dependency Audit (`bun audit --json`)**: `{}` (zero reported vulnerabilities).
- **Source & Docs Secret Scan**: PASS (`ZERO_SECRETS_OK`).
- **Not Executed Locally**: Java/Firestore Emulator, Chromium Playwright E2E, and Lighthouse cannot run in this container (`java` and `chromium` are absent). Verify via GitHub Actions after pushing to `main`.

## 4. Rollback Instructions

If the pushed CI run or deployment reveals an issue, revert the commit on `main` (`git revert <commit-sha> && git push origin main`) to restore baseline `616583489e6859b5a0d9a3b7c90f1396b29f7617`, and re-deploy the prior Vercel deployment and Firestore rules if rules were deployed.
