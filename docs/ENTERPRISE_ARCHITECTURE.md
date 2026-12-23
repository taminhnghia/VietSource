# VietSource Global — Enterprise Architecture (V4.9–V5.9 Roadmap)

## Version Honesty Notice
- Current runtime package version: **`v4.8.0` (`v5.9.0-rc.1`)**.
- Release candidate status is retained until live Firebase Emulator CI (JDK 25 / Node 22 / `firebase-tools@16.0.1`), Playwright browser E2E, and Vercel live probe checks pass in CI/production.

## Architectural Layers
1. **Presentation & Lazy-Loaded Hubs**
   - `SuppliersDirectoryView.tsx` routes 6 persona entry journeys (`EntryJourneysStrip.tsx`) to lazy-loaded modules:
     - `EnterpriseCenter.tsx` (11 org types, 10 roles, workspace switcher, requisitions, split awards, supplier scorecard, CSV import with batch history)
     - `MarketPilotCenter.tsx` (Admin Control Center: Pilot KPIs, 19-stage lifecycle gates, safety flags, ecosystem health, sanitized pilot feedback)
     - `PartnerCenterHub.tsx` (9 partner types, referral anti-self-ref & duplicate guards, Sandbox commission ledger)
     - `TradeServicesMarketplace.tsx` (19 service categories, 8 pricing models, 9-stage service workflow)
     - `TradeIntelligenceHub.tsx` (catalog counts vs reference/estimated demand data)
     - `AiTradeCopilot.tsx` (deterministic rule-first assistant requiring human confirmation)
     - `SmartTradeRoom.tsx` (12-stage transaction room with atomic writes, pagination, retry queue)
2. **Domain Services (`/src/services/`)**
   - `tradeRoomService.ts` (transactional create-if-absent, atomic `writeBatch`, idempotency keys, latest-50 descending query + cursor pagination)
   - `enterpriseService.ts` (`organizations`, `procurement_requisitions`, `validateSplitAwards`, `computeSupplierScorecard`)
   - `platformOpsService.ts` (`service_listings`, `service_orders`, `sourcing_requests`, `canTransitionServiceStage`)
   - `partnerService.ts` (`partners`, `partner_referrals`, `commission_ledger` sandbox contracts)
3. **Server-Side Boundary (`/server/aiSourcingHandler.ts` & `/api/*`)**
   - Paid AI disabled by default in public demo (`AI_ENABLED=false`).
   - Env-configurable allowlisted model (`AI_MODEL`).
   - Distinguishes `authenticated` vs `emailVerified`.
   - Strict runtime schema validation rejecting malformed booleans, numbers, arrays, and enums.
   - Pluggable `QuotaStore` interface for distributed Redis/Upstash/Firestore rate limiting.
4. **Data & Zero-Trust Rules (`/firestore.rules` — 30 collections)**
   - Sandbox financial locks (`financialMode == 'sandbox_disabled'`, `payoutMode == 'sandbox_disabled'`).
   - Immutable audit trails (`messages`, `quotes`, `audit_events`, `commission_ledger` disallow delete).
   - Role-verified Trade Room messaging (`senderRole` must match participant UID).
