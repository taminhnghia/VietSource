# Changelog — VietSource Global

## [4.8.0] (`v4.9.0-rc.2`) — 2026-12-23 (Mega Upgrade 03 & 03B)
### Added
- **CI Repair & Security Suite:** Added `firebase.json`, upgraded `.github/workflows/security-tests.yml` to Eclipse Temurin **JDK 25**, **Node.js 22 LTS**, pinned **`firebase-tools@16.0.1`**, `workflow_dispatch`, isolated `--project demo-vietsource-test`, reproducible `package.json` scripts, and expanded `firestore.rules.test.ts` to execute all **38** live assertions.
- **Enterprise & Global Procurement OS (`V5.0`):** `enterpriseService.ts` + `EnterpriseCenter.tsx` (11 org types, 10 RBAC roles, workspace switcher, member invites, multi-line requisitions, 100% Split Award validation, deterministic supplier scorecards).
- **Trade Services Execution (`V5.1`):** Upgraded `platformOpsService.ts` + `TradeServicesMarketplace.tsx` to **19 categories**, **8 transaction models**, **9-stage execution workflow**, order attachment, and unified request inbox.
- **Partner & Agent Network (`V5.2`):** `partnerService.ts` + `PartnerCenterHub.tsx` (9 partner types, anti-self-referral enforcement, duplicate lead detection, capped 0–25% Sandbox commission ledger, NEXO One readiness).
- **Intelligence, Copilot & Entry Journeys (`V5.3`–`V5.4`):** `TradeIntelligenceHub.tsx` (catalog counts vs estimated demand), `AiTradeCopilot.tsx` (rule-first, human confirmation required), and 6-journey `EntryJourneysStrip.tsx`.
- **Unit, API Integration & Concurrency Tests:** `tests/unit/enterpriseCore.test.ts` + `tests/unit/apiAndConcurrency.test.ts` (**23/23 passing, 69 assertions**) and Playwright spec `tests/e2e/vietsource-smoke.spec.ts`.

### Fixed & Hardened
- **Smart Trade Room Integrity:** `ensureTradeRoom()` converted to transactional create-if-absent (never resets stage, quotes, disputes, split-shipping, participants, or `createdAt`); atomic `writeBatch` for quote revisions, stage transitions, and audit events; latest-50 descending message query with cursor pagination; unread counter; idempotent failed-send retry queue; authoritative role derivation.
- **Server AI Safety Gates:** `server/aiSourcingHandler.ts` disables paid AI by default (`AI_ENABLED=false`), enforces strict runtime schema rejection (no silent coercion), separates `authenticated` vs `emailVerified`, allowlists `AI_MODEL`, exposes pluggable `QuotaStore`, and surfaces a one-click non-AI fallback button in `AiSourcingHub.tsx`.
- **Firestore Security Rules (29 collections):** Enforced `senderRole` anti-impersonation and `affectedKeys().hasOnly(...)` on `trade_rooms`; added zero-trust rules for `organizations`, `procurement_requisitions`, `service_orders`, `partners`, `partner_referrals`, and append-only `commission_ledger` (`allow delete: if false`).

### Prior Baseline
- **V4.8.0 (`v4.9.0-rc.1`) — 2026-12-22:** Vercel Serverless handlers (`/api/health`, `/api/version`, `/api/ai/sourcing`), 23 Firestore collections, initial Smart Trade Room, Onboarding Wizard, Buying Office, 3-tier Factory Passport, 15 Export Collections, AI Sourcing 2.0, OEM Studio, Virtual Expo, dynamic SEO, and 6 mock ecosystem adapters.
- **V4.4.0 — 2026-12-21:** Global Trade Ecosystem baseline.
