# Release Notes — VietSource Global `v4.8.0` / `v5.9.0-rc.1` (Mega Prompt 09)

- **Release Decision**: **Retains `v5.9.0-rc.1` (Release Candidate)** until GitHub Actions passes the completed 10-viewport × VI/EN × 6-route Playwright matrix and the new `playwright-auth-e2e` Chromium emulator suite.
- **Technical Semver**: `4.8.0` (aligned across `package.json`, `src/lib/appVersion.ts`, `server/aiSourcingHandler.ts`, `/api/health.ts`, `/api/version.ts`, footer, and docs).
- **Date**: `2026-12-25`
- **Baseline Commit Verified**: `5033b76a368da3331fe844ddc2866261ac252c3c` (CI run `51805885806`: **ALL 3 jobs PASS**; live Vercel deployment `Cxa42fkkqZ5D2UkAnDzAQM3KhXPN`: **VERIFIED MATCH**).

## Completed in Mega Prompt 09
1. **Verified CI `51805885806` & Live Vercel `Cxa42fkkqZ5D2UkAnDzAQM3KhXPN`**: All 3 prior CI jobs (TypeScript/Unit/Build/Assets, JDK 25 Firestore 50+20 checks, Playwright E2E) passed green on `5033b76a368da3331fe844ddc2866261ac252c3c`.
2. **Complete Bilingual Responsive Matrix**: Fixed incomplete EN coverage (`414/640px` + `retail`, `rfq`, `wiki`, `workspace`). Now validates all 10 breakpoints × VI & EN × all 6 routes (120 states per browser project, `<= 4px`, no global `overflow-x: hidden`).
3. **Strict SEO Robots Check**: Fixed public robots regex so `noindex` can never pass an `index` assertion, and confirmed private `?page=workspace` enforces `noindex, nofollow`.
4. **Authenticated Browser E2E Suite (`playwright-auth-e2e`)**: Added isolated Auth + Firestore emulator support (strictly localhost-gated and tree-shaken out of production `dist/`) and real Google Sign-In popup Chromium workflow tests plus a new CI job.
5. **Subscription Stability & Zero Advisories**: Fixed `MatchNotificationBell` listener re-attachment thrashing and `SmartTradeRoom` stale closure. Cleared all 3 moderate transitive dependency advisories (`bun audit --json` → `{}`).
6. **Invitation-Only Pilot Readiness**: See `docs/FINAL_SIGN_OFF.md` for the full 13-gate acceptance table, sandbox adapter locks, and optional ROAR Coffee onboarding template.
