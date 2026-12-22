# Changelog — VietSource Global

## [4.8.0] (V4.9.0 Release Candidate) — 2026-12-22
### Added
- **V4.5 Vercel Serverless API & Hardening:** Shared `server/aiSourcingHandler.ts` + Vercel handlers (`api/health.ts`, `api/version.ts`, `api/ai/sourcing.ts`) with runtime JSON schema validation, 18s timeout, rate limit + daily quota, optional Firebase Bearer token auth check, and JSON 404 isolation for unknown `/api/*` routes.
- **V4.5 Executable Security Suite & CI:** Upgraded `firestore.rules.test.ts` to `@firebase/rules-unit-testing` (30 scenarios including cross-trade-room, immutable audit log, live financial spoof, fake service verification, and positive authorization cases) + `.github/workflows/security-tests.yml` (Java 17 + Firebase Emulator).
- **V4.6 Persistent Smart Trade Room:** Room-scoped Firestore service (`tradeRoomService.ts`) + isolated 12-stage workspace (`SmartTradeRoom.tsx`) with immutable messages, quote revision history, split-order/partial-shipment scheduling, and immutable audit trail.
- **V4.7 Onboarding, Buying Office & Factory Passport:** Guided Supplier (8 types) & Buyer (7 types) Onboarding Wizard (`OnboardingWizardHub.tsx`), Global Buying Office (`BuyingOfficeHub.tsx`), and 3-tier Vietnam Factory Passport verification breakdown (`DigitalPassportHub.tsx`).
- **V4.8 Trade Services Marketplace:** All 16 export service categories, Firestore provider listing flow (`/service_listings`), pricing models (`fixed_price`, `rfq`, `recurring`, `bundle`), and transparent 2.5% Sandbox fee estimator (`TradeServicesMarketplace.tsx`).
- **V4.9 Export Collections, AI Sourcing 2.0, OEM & Expo:** 15 Vietnam Export Collections (`ExportCollectionsHub.tsx`), AI Sourcing 2.0 with multilingual rules (`VI/EN/ZH/JA/KO`) + 6-factor breakdown + missing criteria + provenance (`aiSourcingMatcher.ts`, `AiSourcingHub.tsx`), 10-stage OEM workflow (`OemMockupStudio.tsx`), Virtual Expo overview (`TradeExpoHub.tsx`), dynamic SEO manager (`seoManager.ts`), `hreflang` + updated `sitemap.xml`, and 6 Ecosystem adapters (`NEXO ERP`, `NEXO ONE`, `VinaOffice`, `Socivi`, `BizBox`, `ROAR Coffee`).
- **Docs:** Added `VERCEL_DEPLOYMENT.md`, `TRADE_ROOM_ARCHITECTURE.md`, `SUPPLIER_ONBOARDING.md`, `SERVICE_MARKETPLACE.md`, `DATA_MODEL.md`, `RELEASE_V4.9.md`.

### Security
- Deployed 23 hardened Firestore collections (`firestore.rules` ESLint exit 0).
- All payment/escrow/billing flows locked strictly to `sandbox_disabled` / Demo mode.

## [4.4.0] — 2026-12-21
- Global Trade Ecosystem baseline: `env.ts`, `urlRouter.ts`, `useSourcingBoard.ts`, 8 supplier types, initial Smart Trade Room, AI Sourcing v1, Growth entitlements, and initial audit/feature docs.
