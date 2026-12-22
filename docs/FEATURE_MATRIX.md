# VietSource Global — Feature Matrix (V4.4.0)

Status legend:
- **FULL**: Implemented end-to-end with UI + real Firestore persistence or deterministic logic.
- **DEMO/SANDBOX**: Implemented with interactive UI & clearly labeled sample/sandbox data (no real financial movement or external API contract yet).
- **SERVER-API**: Uses Express server-side endpoint (`server.ts`) with validation & rate limiting.
- **ADAPTER**: Typed integration contract + feature-flagged sandbox mock awaiting external API credentials.
- **PARTIAL**: Works with client state/Firestore rules; production hardening noted in `docs/PRODUCTION_READINESS.md`.

| Domain | Feature / Module | Status | Data Source / Persistence | Notes |
|---|---|---|---|---|
| **Foundation** | Environment detection & feature flags (`src/lib/env.ts`) | FULL | Runtime env (`VITE_APP_ENV`, flags) | Separates `demo`, `staging`, `live`; keeps payments sandboxed |
| **Foundation** | Health & version endpoints (`/api/health`, `/api/version`) | SERVER-API | Express `server.ts` | Returns version `v4.4.0`, release date, feature flags, AI config boolean (no secrets) |
| **Foundation** | Deep-link SPA router (`src/lib/urlRouter.ts`, `vercel.json`) | FULL | Browser URL query params | Supports `?page=`, `?product=`, `?supplier=`, `?category=`, `?rfq=` |
| **Foundation** | PWA offline shell & Workbox hardening | FULL | `vite-plugin-pwa` | `NetworkOnly` for `/api/*`, Firestore, Firebase Auth |
| **Security** | 20-collection Firestore Rules (`firestore.rules`) | FULL | Firestore Security Rules | Fixed missing `isValidIncoterm()`, tightened order/blanket/bonded guards |
| **Security** | Dirty Dozen + Extended Adversarial Test Suite | PARTIAL | `firestore.rules.test.ts` | Expanded to 21 scenarios; requires JRE to run Firebase Emulator |
| **Marketplace** | B2B Wholesale Catalog (50 VN enterprises, 134 SKUs) | FULL | Firestore + labeled demo fallback | Tiered pricing, MOQ, HS codes, certifications, real local images |
| **Marketplace** | VietExpress Direct Retail Mall | FULL | Firestore + demo catalog | 1-unit ordering, cart drawer, cross-link to wholesale |
| **Marketplace** | Group Buy MOQ Pooling | FULL | Firestore `group_buys` | Shared MOQ progress & joining |
| **Marketplace** | Dropship Sync Listings | FULL | Firestore `dropship_listings` | Private reseller markup & CSV export |
| **Marketplace** | Overseas Bonded Warehouse 48h | DEMO/SANDBOX | Firestore `bonded_inventory` | Demo hubs: Rotterdam, LA, Osaka, Busan |
| **Marketplace** | 8 Supplier Types & Verification Status Filtering | FULL | `src/types.ts`, `SuppliersDirectoryView` | Direct Manufacturer, OEM/ODM, Cooperative, Brand Owner, Trading, Distributor, Exporter, Sourcing Agent |
| **Supplier Tools** | Quick Storefront Studio (themes, layouts, plans) | FULL | Firestore `suppliers` | Live customization & membership plan metadata |
| **Supplier Tools** | Supplier Pro Suite (8 ops/CRM/marketing tools) | FULL | Client + CSV/Print + Firestore | Quote templates, bulk price CSV, capacity, lookbook PDF/QR, mini CRM, FAQ, funnel |
| **Supplier Tools** | Multi-Role Sub-Account RBAC (`suppliers/{id}/staff`) | FULL | Firestore subcollection | `sales_export`, `finance_escrow`, `warehouse_ops`, `store_manager` |
| **AI Sourcing** | Natural-Language AI Sourcing Engine (`AiSourcingHub.tsx`) | SERVER-API | `POST /api/ai/sourcing` (`gemini-helium`) | Structured extraction + explainable match scores strictly vs. catalog; explicit rule-based fallback button (non-AI) if key missing |
| **RFQ & Sourcing** | Global RFQ Marketplace & Quote Matrix | FULL | Firestore `rfqs`, `rfqs/{id}/quotes` | Auto-matching + quote comparison |
| **RFQ & Sourcing** | Live Reverse Auctions | FULL | Firestore `reverse_auctions` | Descending FOB bidding |
| **Trade Room** | Smart Trade Room (12-stage workspace) | PARTIAL | Local workflow state + Firestore orders/inquiries | Unifies RFQ → Review with chat, quote versions, docs, milestones, QC, tracking, disputes, audit log; sandbox financial status |
| **Logistics & Map** | Vietnam Factory Map & Manufacturing Directory | FULL | Leaflet + Esri/CARTO + SVG fallback | Filters: province, region, cluster, category, verified-only, OEM/ODM, port/hub type |
| **Intelligence** | Market Pulse, HS Tariff Radar, Landed Cost | DEMO/SANDBOX | Local reference datasets | Marked with provenance badges (`Ước tính` / `Dữ liệu mẫu`), sources & update dates |
| **Intelligence** | Digital Product Passport (QR / CBAM / EUDR) | FULL | Firestore `product_passports` | Trace steps, carbon kg/unit, QR output |
| **Intelligence** | Container 3D Optimizer & LCL Pooling | FULL | Firestore `lcl_pools` + client calculator | Shared container slot reservations |
| **Intelligence** | Export Docs Generator & Order Docs Vault | FULL | Print/PDF + Firestore order metadata | C/O, Invoice, Packing List templates |
| **Finance** | Escrow Vault, 30/70 Split, Net-30/60 Credit, Factoring | DEMO/SANDBOX | Firestore state machine | Explicitly labeled Sandbox; **NO real money movement** |
| **Growth** | Plans (Starter/Verified/Pro/Enterprise) & Entitlements | FULL | `src/lib/entitlements.ts` | Payment-provider-independent gating, referrals, invites, commercial dashboard |
| **Ecosystem** | NEXO ERP, NEXO ONE, VinaOffice, SocialFlow, BIZBOX | ADAPTER | `src/integrations/ecosystemAdapters.ts` | Feature-flagged mock/contract adapters + `docs/ECOSYSTEM_INTEGRATION.md` |
| **i18n & SEO** | VI/EN complete, ZH/JA/KO core, FR/DE/ES registry | FULL | `src/i18n/translations.ts`, `src/i18n/locales.ts` | Plus canonical URL, OG/Twitter, JSON-LD, `sitemap.xml`, `robots.txt` |
