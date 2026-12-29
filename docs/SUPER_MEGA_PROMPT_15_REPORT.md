# VietSource Global — Ultra Prompt 15 Report

**Release Standard:** TIM Tech Development Standard V1.0 (`CODE FIRST · SERVICES LAST · ONE-TIME SETUP · GO LIVE`)  
**Report Date:** 2026-12-28  
**Baseline Commit:** `99eb3d1055c6b25c1a45b2cc863ebb9806c58870` (`main`)  
**Observed CI Run:** `51940830289` (`3/4` green, `1/4` failing)  
**Target Gate:** `V6.0 Configuration Ready` (Gate B — currently **HOLD** until 4/4 CI jobs pass on `main`)  
**Version Constants Held:** `v4.8.0` / `v5.9.0-rc.1`  
**Live URL:** `https://vietsource.vercel.app/`

---

## 1. Root Cause Analysis — CI Run `51940830289` / Job `160590902367`

### Critical Storefront Crash (`RangeError: Invalid time value`)
- **CI Context**: Jobs `160590764140` (TypeScript, Unit Tests, Rules Lint & Build), `160590763916` (50 Firestore rules + 27 acceptance checks), and `160590902468` (Playwright Smoke & Viewport Matrix) all **PASSED**. Job `160590902367` (`playwright-auth-e2e`) passed Tests 1–3 and failed Test 4 with `RangeError: Invalid time value` inside `QuickStorefrontStudio.tsx`.
- **Exact Defect**: In `QuickStorefrontStudio.tsx`, `manageDuration` was initialized with:
  `[3, 6, 12, 24, 36].includes(selectedSupplier?.membershipDurationMonths || 12) ? selectedSupplier?.membershipDurationMonths : 12`
  When a legacy supplier record (such as `sup_e2e_1` in Test 4) omitted `membershipDurationMonths`, `undefined || 12` evaluated to `12` (which passed `.includes`), causing the ternary to return **`undefined`**. Passing `undefined` to `computePlanTotal()` → `computeExpiryDateIso()` produced `Invalid Date`, and `.toISOString()` threw `RangeError: Invalid time value`.
- **Missing Playwright JSON Report**: `playwright.auth.config.ts` wrote both JSON (`playwright-auth-report/results.json`) and HTML (`outputFolder: 'playwright-auth-report'`) to the same folder; the HTML reporter wiped the folder and deleted `results.json`.

---

## 2. Code Fixes Applied

1. **Centralized Membership Duration & Expiry Normalizer (`src/lib/membershipDuration.ts`)**:
   - Strictly allows only `3`, `6`, `12`, `24`, and `36` months (`DEFAULT_MEMBERSHIP_DURATION = 12`).
   - Added `isAllowedMembershipDuration()`, `inspectMembershipDuration()` (explicitly flags `usedFallback` & reason for legacy/missing/malformed records), `normalizeMembershipDuration()`, `isValidExpiryDateIso()` (strict `YYYY-MM-DD` calendar check), `resolveSafeExpiryDateIso()` (preserves valid existing commercial agreement dates unchanged), `computeExpiryDateIso()` (UTC month-end & leap-year clamping — never throws), and `computeMembershipPricing()`.
2. **Storefront & Service Consistency (`src/components/QuickStorefrontStudio.tsx`, `src/services/tradeService.ts`, `src/components/SuppliersDirectoryView.tsx`)**:
   - Replaced unsafe local `computeExpiryDateIso` and faulty `useState` ternary with centralized helpers.
   - Synced `manageDuration`, `computePlanTotal`, and `activeDurationInfo` (explicitly labels legacy records using fallback duration).
   - Fixed missing import of `normalizeMembershipDuration` and `resolveSafeExpiryDateIso` in `src/services/tradeService.ts`.
   - Normalized `membershipDurationMonths` display inside `src/components/SuppliersDirectoryView.tsx` so announcement bar and profile summary never render malformed or missing durations.
3. **Playwright Reporter Separation (`playwright.auth.config.ts`, `.github/workflows/security-tests.yml`)**:
   - Separated JSON reporter output to `playwright-auth-json/results.json` so HTML report generation never deletes it.
   - Updated failure summary step and `upload-artifact` paths to include `playwright-auth-json/`.
4. **Independent Auth E2E Test Isolation (`tests/e2e-auth/authenticated-workflows.spec.ts`)**:
   - Removed `test.describe.serial` so a failure in one scenario never skips subsequent tests.
   - Seeded isolated org and member fixtures inside Tests 2 (`org_e2e_iso_2`) and 3 (`org_e2e_iso_3`) via the emulator admin REST API.
   - Preserved `sup_e2e_1` **deliberately without `membershipDurationMonths`** in Test 4 to prove the legacy-record crash fix in real Chromium.
5. **Regression Unit Tests (`tests/unit/membershipDuration.test.ts`)**:
   - Added 7 focused test suites covering all valid durations, missing supplier/duration, `NaN`/`Infinity`/malformed strings, unsupported integers, UTC month-end & leap-year clamping (`2026-01-31 + 3m -> 2026-04-30`, `2023-11-30 + 3m -> 2024-02-29`), strict `YYYY-MM-DD` validation, preserving valid existing agreements, and end-to-end pricing/expiry consistency.

---

## 3. Local Container Verification (2026-12-28)

| Check | Result | Details |
| :--- | :--- | :--- |
| TypeScript (`tsc --noEmit`) | **PASS** | 0 errors |
| Firestore Rules Lint (`eslint firestore.rules`) | **PASS** | 0 errors |
| Unit Tests (`bun run test:unit`) | **PASS** | **74 pass, 0 fail, 904 `expect()` calls** across 10 files (`795.00ms`) |
| Production Build + PWA (`bun run build`) | **PASS** | Built in `1.73s`, `69` precache entries (`3498.19 KiB`) |
| Asset Verification (`bun run verify:assets`) | **PASS** | `35/35` referenced assets verified in source + `dist/` |
| Dependency Audit (`bun audit --json`) | **PASS** | `{}` (0 advisories) |
| Secret Scan (`grep`) | **PASS** | `ZERO_SECRETS_OK` |

*Environment note: `java` and `chromium` are not installed in this container, so `test:security`, `test:acceptance`, `test:e2e`, `test:e2e:auth`, and Lighthouse were not executed locally and must run in GitHub Actions / external audit.*

---

## 4. Release Gate Status

| Gate | Status | Notes |
| :--- | :--- | :--- |
| **GATE A: Code Complete** | **PASS (Local)** | Crash fixed, centralized normalizer + regression tests passing (`74/74`), build & rules lint clean. |
| **GATE B: Configuration Ready** | **HOLD** | Push to `main` and confirm **4/4** GitHub Actions jobs pass (especially `6/6` tests in `playwright-auth-e2e` with JSON report uploaded). |
| **GATE C: Services Configured** | **PENDING (TIM)** | One-time external service setup via `docs/PRODUCTION_SETUP_GUIDE.md`. |
| **GATE D: Pilot Ready** | **HOLD** | Pending Gates B–C, mobile Lighthouse audit, real-device QA, backup restore drill, and legal pack. |
| **GATE E: Commercial Live** | **NO-GO (Locked Disabled)** | Real payments, escrow custody, factoring, credit underwriting, paid AI (`AI_ENABLED=false`), and live ecosystem syncs (`*_LIVE_ENABLED=false`) remain disabled server-side. |
