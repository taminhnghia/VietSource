# Changelog

## [4.4.0] — 2026-12-21 (Global Trade Ecosystem Mega Upgrade)
### Security & Data Integrity
- Fixed critical missing `isValidIncoterm()` helper in `firestore.rules` (used by `rfq_matches` and `reverse_auctions`).
- Added `isValidSupplierType()` validation for 8 supplier types and synced `firebase-blueprint.json`.
- Tightened `/orders/{orderId}` deposit/balance bounds against `totalUsd` and enforced incremental-by-1 `releasedShipments` updates in `/blanket_orders`.
- Expanded `firestore.rules.test.ts` from 12 to 21 adversarial scenarios.
- Hardened Workbox PWA `runtimeCaching` with explicit `NetworkOnly` rules for `/api/*`, Firestore, and Firebase Auth.
- Added `vercel.json` with SPA routing rewrites, security headers, and `no-store` API cache policy.

### Added
- Express server entry point (`server.ts`) with `/api/health`, `/api/version`, and rate-limited server-side `/api/ai/sourcing` (`gemini-helium`, `store: false`, zero client key exposure).
- `AiSourcingHub.tsx` + `aiSourcingMatcher.ts` with explainable catalog matching, 1-click RFQ draft prefill, and explicit non-AI keyword rule fallback when `GEMINI_API_KEY` is absent.
- `SmartTradeRoom.tsx` 12-stage unified transaction workspace (RFQ → Review) with sandbox payment indicator, quote version history, docs, audit timeline, and dispute preview.
- `GrowthMonetizationPanel.tsx` + `entitlements.ts` (Starter / Verified / Pro / Enterprise plans independent of payment providers, referrals, buyer invites, admin snapshot).
- `ecosystemAdapters.ts` typed mock/contract adapters for NEXO ERP, NEXO ONE, VinaOffice, SocialFlow, and BIZBOX.
- 8 supplier types classification & filter + verified-only toggle + truthful verification/demo badges in `SuppliersDirectoryView.tsx`.
- `DataProvenanceBadge.tsx` applied to Market Pulse, HS Tariff Radar, Landed Cost Calculator, Vietnam Factory Map, Smart Trade Room, and Growth panels.
- URL deep-link router (`src/lib/urlRouter.ts`), extracted `useSourcingBoard` hook, `src/lib/env.ts` feature flags & Sandbox watermark, domain service facades (`catalogService.ts`, `supplierService.ts`, `rfqService.ts`, `orderService.ts`).
- Scalable i18n locale registry (`src/i18n/locales.ts`) for VI/EN/ZH/JA/KO/FR/DE/ES.
- SEO canonical URL, OpenGraph URL, `public/robots.txt`, and `public/sitemap.xml`.
- Full documentation suite: `docs/AUDIT_REPORT.md`, `docs/FEATURE_MATRIX.md`, `docs/PRODUCTION_READINESS.md`, `docs/ECOSYSTEM_INTEGRATION.md`, `docs/ENV_SETUP.md`, `docs/MIGRATION_ROLLBACK.md`, `docs/TEST_RESULTS.md`.

## [3.5.0] — 2026-12-18
- Expanded catalog to 50 Vietnamese enterprises and 134 products with local imagery and company logo badges.
- Added 6 market intelligence & buyer utility hubs and 8 supplier operations/CRM tools.
- Added version display in footer and Admin CMS.
