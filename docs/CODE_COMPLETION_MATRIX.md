# VietSource Global — Code Completion Matrix (SMP12)

**Date:** 2026-12-25  
**Baseline Commit:** `8fced0451da61a03a2726323b5801973020c1f8e`  
**Legend:**
- `Implemented & Tested` — Unit, build, rules, or CI browser verified.
- `Implemented (Re-run Pending)` — Code complete; awaits `playwright-auth-e2e` green CI run.
- `Sandbox Verified` — Runs cleanly with local/emulator/sandbox adapters; no real money or external writes.
- `External Config Required` — Adapter ready; awaits TIM's one-time setup (`docs/ONE_TIME_SERVICE_SETUP.md`).
- `Real-Device QA Required` — Requires physical iOS/Android hardware or manual screen reader.
- `Legal / Operational Approval` — Locked disabled until signed contracts and compliance sign-off.

| Domain / Capability | Status | Verification Evidence |
|---|---|---|
| Public B2B Marketplace & Retail Mall | Implemented & Tested | CI `51811557471` (10 viewports × VI/EN × 6 routes), asset check 35/35 |
| Suppliers Directory & Lazy Sub-Hubs (14 hubs) | Implemented & Tested | Chunk reduced `544.5 → 106.7 kB`; `vite build` & `tsc` PASS |
| Vietnamese/English Search + Typo Tolerance | Implemented & Tested | `tests/unit/searchAndAdapters.test.ts` (diacritics, `'do go'`, edit-distance-1) |
| Multi-Facet Filter, Sort, Pagination & Saved Searches | Implemented & Tested | `src/lib/marketplaceFilters.ts` + unit tests |
| Shared Storefront Presets (`storefrontPresets.ts`) | Implemented & Tested | Decoupled from `QuickStorefrontStudio` |
| RFQ & Reverse Sourcing Workflows | Sandbox Verified | Unit + 20 emulator integration checks; UI auth E2E re-run pending |
| Enterprise Orgs, 10-Role RBAC & 17-Stage Procurement | Implemented (Re-run Pending) | 50 Firestore rules + 20 emulator checks PASS; browser E2E hardened |
| CSV Import Validation & Authorized Rollback | Sandbox Verified | Unit + emulator integration checks PASS |
| Smart Trade Room (12-stage, immutable quotes) | Sandbox Verified | Tenant isolation, atomic writes, `sandbox_disabled` financial lock |
| Trade Services Marketplace (9-stage) | Sandbox Verified | Unit transition guards + lazy hub E2E Scenario 6 |
| Partner Center & Commission Caps (0–25%) | Sandbox Verified | Self-referral & duplicate guards unit-tested; payouts locked |
| Pilot Control Center, Cohorts & Feedback | Implemented (Re-run Pending) | Honest `Unavailable` counts, explicit `/pilot_cohorts`, `/pilot_feedback` |
| Service Adapter Registry (19 services) | Implemented & Tested | `src/lib/serviceAdapters.ts` + `.env.example` + unit tests |
| Bundle & Image Performance Optimization | Implemented & Tested | `dist/` `26 MB → 7.6 MB`; `index` `1,507 → 476 kB` (`118 kB` gz) |
| Transactional Email / Storage / Backup / Sentry | External Config Required | Placeholder vars ready in `.env.example`; gracefully disabled |
| Mobile Real-Device, Screen Reader & Lighthouse | Real-Device QA Required | Automated matrix PASS; Chromium/physical devices needed for LCP/CLS/TBT |
| Paid AI (`AI_ENABLED=false`) | Legal / Operational Approval | Returns HTTP 503 `AI_DISABLED_DEMO` + non-AI fallback |
| Payments, Escrow, Factoring, Credit, Payouts | Legal / Operational Approval | Hard-locked `sandbox_disabled` until licensed partners sign |
| Live Ecosystem Syncs (NEXO ERP/ONE, VinaOffice, SOCIVI, BIZBOX) | Legal / Operational Approval | All `liveSyncEnabled: false` (`*_LIVE="false"`) |
