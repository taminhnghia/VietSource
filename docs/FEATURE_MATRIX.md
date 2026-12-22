# VietSource Global — Feature Matrix (V4.8.0 / V4.9 RC)

| Domain | Feature | Status | Persistence / Backend | Notes |
|---|---|---|---|---|
| **V4.5 API** | `GET /api/health`, `GET /api/version`, `POST /api/ai/sourcing` | FULL | Shared `server/aiSourcingHandler.ts` + `api/*.ts` + `server.ts` | Works in both Vercel Serverless & AI Studio dev; JSON 404 for unknown `/api/*` |
| **V4.5 AI Safety** | Runtime schema check, 18s timeout, rate limit, daily quota, Bearer auth check | FULL | Server-side only | Graceful `503 AI_NOT_CONFIGURED` if key missing |
| **V4.5 Security** | 23-collection Firestore Rules (`firestore.rules`) | FULL (DEPLOYED) | Firestore Security Rules | ESLint exit 0; includes `trade_rooms`, `service_listings`, `sourcing_requests` |
| **V4.5 Testing** | Executable `@firebase/rules-unit-testing` suite (30 scenarios) | READY (CI) | `firestore.rules.test.ts` + GitHub Actions | Needs JRE 17+ to execute live assertions |
| **V4.6 Trade Room** | Persistent 12-stage Smart Trade Room | FULL | Firestore `/trade_rooms/{id}` + immutable subcollections | Room-scoped reset prevents cross-order leakage; financial mode locked Sandbox |
| **V4.7 Onboarding** | Supplier (8 types) & Buyer (7 types) Wizard | FULL | `localStorage` draft + Firestore `/sourcing_requests` | Completion score; non-admin locked to `draft`/`submitted` |
| **V4.7 Passport** | 3-Tier Vietnam Factory Passport | FULL | `DigitalPassportHub.tsx` + Firestore `product_passports` | Self-Declared vs Platform-Reviewed vs 3rd-Party Verified |
| **V4.7 Buying Office** | Managed Sourcing Requests (7 services) | FULL | Firestore `/sourcing_requests` | Local draft + authenticated Firestore submission |
| **V4.8 Services** | Trade Services Marketplace (16 categories) | FULL | Firestore `/service_listings` + Demo fallback | Fixed/RFQ/Recurring/Bundle + Sandbox 2.5% fee estimator |
| **V4.9 Collections** | 15 Vietnam Export Industry Landing Views | FULL | Existing catalog + Demo labels | Filter by province, supplier type, cert, MOQ |
| **V4.9 AI 2.0** | Multilingual Sourcing 2.0 (VI/EN/ZH/JA/KO) | FULL | `aiSourcingMatcher.ts` + server AI endpoint | 6-factor score, missing requirements, provenance |
| **V4.9 OEM & Expo** | 10-Stage OEM Workflow & Virtual Expo Overview | FULL | `OemMockupStudio.tsx`, `TradeExpoHub.tsx` | Links into RFQ & Firestore factory tour booking |
| **V4.9 SEO** | Dynamic title/meta/canonical + `hreflang` + `sitemap.xml` | FULL | `src/lib/seoManager.ts`, `index.html` | Updates dynamically per route/lang/product/supplier |
| **Ecosystem** | NEXO ERP, NEXO ONE, VinaOffice, Socivi, BizBox, ROAR Coffee | MOCK ADAPTER | `src/integrations/ecosystemAdapters.ts` | Idempotency keys, retry policy, scopes, sync logs |
| **Finance** | Escrow, Net-30/60, Factoring, Billing | SANDBOX ONLY | Disabled by default | Zero real money movement |
