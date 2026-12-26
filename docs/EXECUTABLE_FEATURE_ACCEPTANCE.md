# VietSource Global — Executable Feature Acceptance Matrix (SMP13)

| Capability | Status | Evidence |
| --- | --- | --- |
| Canonical config contract & placeholder rejection | Verified (Unit) | `src/lib/configContract.ts`, `tests/unit/configAndAdapters.test.ts` |
| Backward-compatible env aliases (`AI_ALLOW_ANON`, `AI_REQUIRE_EMAIL_VERIFIED`) | Verified (Unit) | `api/health.ts`, `server/aiSourcingHandler.ts`, `tests/unit/configAndAdapters.test.ts` |
| Server-side commercial locks (`REAL_PAYMENTS_ENABLED`, `NEXO_*_LIVE_ENABLED`, `AI_ENABLED`) | Verified (Unit) | `src/lib/configContract.ts`, `src/lib/serviceAdapters.ts` |
| 8-state executable adapter engine (19 services) | Verified (Unit) | `src/lib/serviceAdapters.ts`, `tests/unit/configAndAdapters.test.ts` |
| Admin 19-service health matrix UI (zero secret exposure) | Built & Verified (Static) | `src/components/MarketPilotCenter.tsx` |
| Fail-closed `verifiedOnly` filter & numeric guards | Verified (Unit) | `src/lib/marketplaceFilters.ts`, `tests/unit/configAndAdapters.test.ts` |
| Multi-facet B2B filters, sort, pagination & saved searches | Built & Wired | `src/components/B2BMarketplaceView.tsx`, `src/App.tsx` |
| Removal of fabricated ratings & sold counts in Retail Mall | Built & Verified (Static) | `src/components/RetailMallView.tsx` |
| Scoped saved searches (`scopeKey`) | Verified (Unit) | `src/lib/marketplaceFilters.ts`, `tests/unit/configAndAdapters.test.ts` |
| PWA precache optimization (lazy vendor chunks runtime-cached) | Verified (Build) | `vite.config.ts` (`4065.38 KiB` → `3474.64 KiB`) |
| Firestore security rules (50 scenarios + 20 acceptance checks) | PASS on CI `51813159949` | Job `160182629884` |
| Responsive matrix (10 viewports × VI/EN × 6 routes) | PASS on CI `51813159949` | Job `160182808674` |
| Authenticated Browser E2E (Auth + Firestore Emulators) | **PENDING / FAIL on CI** | Job `160182808694` failed step 9; diagnostics added in SMP13 |
| Real commercial payments, escrow, factoring, credit, live ERP sync | **LOCKED DISABLED** | Requires licensed partners, KYC/KYB & explicit TIM approval |
