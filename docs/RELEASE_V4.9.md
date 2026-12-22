# Release Evaluation: V4.8.0 (V4.9.0 Release Candidate)

**Declared Release Version:** `v4.8.0` (retaining `< 4.9.0` per honest release gate)  
**Target Milestone:** VietSource Global V4.9.0 — Global Trade Operating Platform  
**Date:** 2026-12-22

## Completed in Code & Deployed Rules
- **V4.5 Stability & Security:** Shared server handler (`server/aiSourcingHandler.ts`), Vercel Serverless endpoints (`/api/health`, `/api/version`, `/api/ai/sourcing`), runtime schema validator, timeout, sliding-window rate limit + daily quota, optional Firebase Bearer token auth check, JSON 404 isolation, `.env.example` isolation, executable `@firebase/rules-unit-testing` suite (30 scenarios), GitHub Actions CI workflow (`.github/workflows/security-tests.yml`).
- **V4.6 Smart Trade Room:** Persistent Firestore room repository (`tradeRoomService.ts`) + isolated 12-stage workspace (`SmartTradeRoom.tsx`) with immutable messages, quote revision history, split-order/partial-shipment scheduling, and immutable audit trail.
- **V4.7 Growth & Trust:** Guided Supplier (8 types) & Buyer (7 types) Onboarding Wizard (`OnboardingWizardHub.tsx`), Global Buying Office (`BuyingOfficeHub.tsx`), and 3-tier Vietnam Factory Passport (`DigitalPassportHub.tsx`).
- **V4.8 Trade Services Marketplace:** 16 export service categories, Firestore provider listing flow, pricing models (`fixed_price`, `rfq`, `recurring`, `bundle`), and Sandbox 2.5% commission estimator (`TradeServicesMarketplace.tsx`).
- **V4.9 Global Experience (implemented):** 15 Vietnam Export Collections (`ExportCollectionsHub.tsx`), AI Sourcing 2.0 (`aiSourcingMatcher.ts`, `AiSourcingHub.tsx`), 10-stage OEM workflow (`OemMockupStudio.tsx`), Virtual Expo overview (`TradeExpoHub.tsx`), dynamic SEO manager (`seoManager.ts`), `hreflang` + updated `sitemap.xml`, and 6 Ecosystem mock adapters (`NEXO ERP`, `NEXO ONE`, `VinaOffice`, `Socivi`, `BizBox`, `ROAR Coffee`).

## Remaining Release Blockers Before Promoting to `v4.9.0`
1. **Live Firebase Emulator Execution:** Requires Java JRE 17+ (not installed in this sandbox container). Run via GitHub Actions workflow `.github/workflows/security-tests.yml` or local `firebase emulators:exec --only firestore "bunx tsx firestore.rules.test.ts --execute"`.
2. **Automated Browser E2E Suite (Playwright):** Buyer, Supplier, Service Provider, Admin, Mobile Responsive, and PWA update flows have not yet been executed via Playwright in this container.
3. **Live Vercel Preview Smoke Verification:** Confirm `/api/health`, `/api/version`, and `/api/ai/sourcing` JSON headers on the live Vercel deployment after pushing.
