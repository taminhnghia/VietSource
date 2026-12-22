# VietSource Global — Release Status (V4.9 RC2 · V5.0–V5.4 Modules Ready)

- **Declared Package Version**: `v4.8.0` (`v4.9.0-rc.2`)
- **Why not bumped to `v5.4.0` yet**: Full live verification of (1) GitHub Actions JDK 25 Firestore Emulator run across all 38 rules assertions, (2) Playwright E2E in headless Chromium, and (3) live Vercel endpoint smoke probe has not yet executed outside this container.

## Completed in This Upgrade Cycle
- **CI Repair (Phase 0)**: Added `firebase.json`, upgraded `.github/workflows/security-tests.yml` to Temurin JDK 25 + Node 22 LTS + pinned `firebase-tools@16.0.1` + `workflow_dispatch` + isolated `--project demo-vietsource-test`, added reproducible `package.json` scripts, expanded `firestore.rules.test.ts` to execute all **38** live assertions.
- **V4.9 Stability & Security (Phase 1)**:
  - `tradeRoomService.ts` + `SmartTradeRoom.tsx`: transactional create-if-absent `ensureTradeRoom()`, atomic `writeBatch` quote/stage/audit updates, idempotency keys, latest-50 descending message query + cursor pagination, unread count, failed-send retry queue, authoritative role derivation.
  - `firestore.rules`: `senderRole` anti-impersonation & `affectedKeys().hasOnly(...)` on `trade_rooms`, plus zero-trust rules for collections #24–#29.
  - `server/aiSourcingHandler.ts`: paid AI disabled by default (`AI_ENABLED=false`), env-configurable allowlisted model, `authenticated` vs `emailVerified` distinction, strict runtime schema validation (rejects coerced booleans/bad enums/ranges), pluggable `QuotaStore` interface.
- **V5.0–V5.4 Modules (Phases 2–7)**: `EnterpriseCenter.tsx`, `PartnerCenterHub.tsx`, upgraded 19-category / 8-model / 9-stage `TradeServicesMarketplace.tsx`, `TradeIntelligenceHub.tsx`, `AiTradeCopilot.tsx`, and 6-journey `EntryJourneysStrip.tsx` (lazy-loaded).
- **Tests (Phase 8)**: 12 passing Bun unit tests (38 assertions) + Playwright E2E smoke spec.

## Deferred Commercial Integrations (Intentionally Disabled)
- Live payment gateways, escrow custody, factoring advances, credit underwriting, real commission payouts, paid AI calls without opt-in `AI_ENABLED=true`, and external ERP/partner OAuth credentials.
