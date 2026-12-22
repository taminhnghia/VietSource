# VietSource Global (`v4.4.0`)

Vietnam-to-global B2B export marketplace & linked VietExpress direct retail storefront connecting Vietnamese manufacturers with international buyers.

> **Environment notice:** The default demonstration deployment (`VITE_APP_ENV=demo`) runs with clearly labeled sample catalog records and **Sandbox financial workflows** (Escrow, Net-30/60 credit, and Invoice Factoring simulate states only — no real money movement).

## Key Capabilities
- **B2B & B2C Dual-Channel Marketplace:** 50 Vietnamese enterprises, 134 products, 8 supplier business types, tiered MOQ pricing, Group Buy MOQ pooling, Dropship sync, and Overseas Bonded Warehouse showcase.
- **Server-Side AI Sourcing Engine:** Natural-language brief extraction via `POST /api/ai/sourcing` (`gemini-helium`) matched deterministically against existing catalog records, plus explicit non-AI keyword fallback when `GEMINI_API_KEY` is not set.
- **Smart Trade Room (12 Stages):** Unified RFQ → Quotation → Negotiation → Sample → Contract → Payment (Sandbox) → Production → QC → Shipping → Delivery → Completion → Review workspace.
- **Vietnam Factory Map & Intelligence:** Leaflet satellite/vector map, Market Pulse, HS Tariff Radar, Landed Cost Calculator, Digital Product Passport (QR/CBAM/EUDR), Container 3D Optimizer, LCL Pooling, and Export Docs Generator — all labeled with data provenance, sources, and update dates.
- **Growth & Ecosystem Readiness:** Starter / Verified / Pro / Enterprise entitlement model (payment-provider-independent), referrals, and typed mock/contract adapters for NEXO ERP, NEXO ONE, VinaOffice, SocialFlow, and BIZBOX.
- **Security & PWA:** Hardened 20-collection `firestore.rules`, 21-scenario adversarial test spec (`firestore.rules.test.ts`), and Workbox `NetworkOnly` exclusions for private API/Firestore/Auth routes.

## Quick Start
```bash
bun install
cp .env.example .env   # add GEMINI_API_KEY for server-side AI sourcing
bun run dev            # starts Express server.ts + Vite middleware on port 3000
```

## Documentation
- [Audit Report](docs/AUDIT_REPORT.md)
- [Feature Matrix](docs/FEATURE_MATRIX.md)
- [Production Readiness Backlog](docs/PRODUCTION_READINESS.md)
- [Environment Setup](docs/ENV_SETUP.md)
- [Ecosystem Integration](docs/ECOSYSTEM_INTEGRATION.md)
- [Migration & Rollback](docs/MIGRATION_ROLLBACK.md)
- [Test Results](docs/TEST_RESULTS.md)
- [Changelog](CHANGELOG.md)
