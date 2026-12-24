# Changelog — VietSource Global

## [4.8.0] (`v5.9.0-rc.1`) — 2026-12-24 (Mega Prompt 06: Final Stabilization & Pilot Readiness)

### Fixed & Hardened
- **Responsive Overflow (`98px` desktop / `99px` mobile):** Enabled `flex-wrap` and `min-w-0` across the utility toolbar (`src/App.tsx`), `GlobalSearchBar.tsx`, `B2BMarketplaceView.tsx` (hero CTAs, category strip, product card buttons), `SuppliersDirectoryView.tsx`, `RetailMallView.tsx`, `WikiGuideView.tsx`; collapsed `PWAInstallButton.tsx` to icon-only on `<sm`; made `MatchNotificationBell.tsx` popover viewport-bounded on mobile. Zero global `overflow-x: hidden`.
- **Static Assets & HTTP 404 Elimination:** Disabled external `google.com/s2/favicons` lookups in `src/lib/companyLogos.ts` (zero-network local corporate monograms); added valid `public/favicon.ico` (verified HTTP `200 image/x-icon`); updated `vercel.json` rewrite exclusions (`src/assets/`, `favicon.ico`, `registerSW.js`, `workbox-*.js`); added `scripts/verify-assets.mjs` (`bun run verify:assets`, **35/35** source + `dist/` verified) and CI step.
- **Market Pilot Data Integrity & Persisted Feedback:** Removed hardcoded `serviceProvidersCount: 0` / `sourcingPartnersCount: 0` and always-true `isLiveSource`; wired live Firestore `getCountFromServer` aggregates with explicit `Unavailable` status, source tags, UTC freshness timestamp, and **Pilot Cohort Only** toggle. Added **`/pilot_feedback/{feedbackId}`** (31st secured Firestore collection, deployed live) with full lifecycle (`submitted → reviewed → assigned → in_progress → resolved → closed`), HTTPS-only attachment URLs, reporter/admin isolation, bounded `auditHistory`, and `allow delete: if false`.
- **ROAR Coffee Pilot & CSV Rollback Safety:** Hardened `ROAR_COFFEE_PILOT_TEMPLATE` to block unverified farm/factory/cert assumptions; added `canSafelyRollbackBatch()` in `src/lib/csvImporter.ts` and `CsvImportTool.tsx` to prevent double rollback or silent overwrite of subsequently edited SKUs.
- **Tests & CI:** Added `tests/unit/megaPrompt06.test.ts` (**41/41 unit tests passing, 196 assertions**), expanded `firestore.rules.test.ts` to **46 scenarios** (#44–#46 for `/pilot_feedback`), and instrumented `tests/e2e/vietsource-smoke.spec.ts` to report offending DOM elements, bounding rects, and exact HTTP `>=400` URLs; always upload Playwright artifacts in CI.
- **Docs:** Added `docs/RESPONSIVE_AUDIT.md`, `docs/PILOT_DATA_GOVERNANCE.md`, `docs/KNOWN_ISSUES.md`, and `docs/RELEASE_ACCEPTANCE_CHECKLIST.md`; synced `README.md`, `docs/TEST_RESULTS.md`, `docs/SECURITY_TEST_MATRIX.md`, `docs/PRODUCTION_READINESS.md`, and `docs/FEATURE_MATRIX.md`.

## [4.8.0] (`v5.9.0-rc.1`) — 2026-12-23 (Mega Prompt 05: V5.8–V5.9)
### Added
- **Business Acceptance & Market Pilot Mode:** Added `src/lib/pilotGovernance.ts` (19-stage `BUSINESS_LIFECYCLE_GATES`, `PILOT_TARGET_GOALS` separated from live Firestore counts, `ROAR_COFFEE_PILOT_TEMPLATE`, sanitized `validatePilotFeedback`) and `src/components/MarketPilotCenter.tsx` wired into `WorkspaceConsole.tsx` Admin Control Center.
- **Master Data Governance Expansion:** Added Vietnam export provinces/ports, HS code reference dictionary, business entity types, and `computeListingDataQualityScore()` (0–100, Grade A/B/C) to `src/data/vietnamMasterData.ts`. Upgraded `src/lib/csvImporter.ts` and `src/components/CsvImportTool.tsx` with template download, HS/industry validation, batch history, cross-tenant rollback guard, and optional Firestore `import_batches` audit persistence.
- **Deliverables:** Added `docs/BUSINESS_ACCEPTANCE_REPORT.md`, `docs/MARKET_PILOT_PLAN.md`, `docs/SUPPLIER_ONBOARDING_GUIDE.md`, and `docs/RELEASE_V5.9.md`.
- **Tests:** Added `tests/unit/megaPrompt05.test.ts` (**36/36 unit tests passing, 161 assertions**), expanded `firestore.rules.test.ts` to **43 scenarios** (#42 cross-org requisition injection denied, #43 cross-tenant `import_batches` creation denied), and expanded Playwright E2E to test 6 routes + 5 responsive viewports (`360px`–`1440px`).

### Fixed & Hardened
- **Firestore Security Rules (30 collections, deployed live):** Tightened `procurement_requisitions` `create` to require active org membership (`isOrgActiveMember`); added tenant-isolated `/import_batches/{batchId}` with rollback-only updates (`allow delete: if false`).
- **Consolidated Ecosystem Adapters:** Eliminated duplicate adapter implementation by making `src/lib/ecosystemAdapters.ts` the single canonical source (health checks, retry policies, idempotent replay cache, event audit history, ROAR Coffee pilot flag) and converting `src/integrations/ecosystemAdapters.ts` into a thin compatibility facade.
- **Version Alignment:** Updated `APP_RELEASE_CANDIDATE`, `/api/version`, unit tests, and E2E specs to `v5.9.0-rc.1` (matching `package.json` semver `4.8.0`).

## [4.8.0] (`v5.7.0-rc.1`) — 2026-12-23 (Mega Prompt 04: V5.5–V5.7)
### Added
- **Master Data & Safe CSV Import (`V5.5`–`V5.6`):** Added `src/data/vietnamMasterData.ts` (18 Vietnam export industries `IND-01`..`IND-18`, units, Incoterms, export markets, packaging, OEM requirements, certifications, 19 trade service categories), `src/lib/csvImporter.ts` (RFC-4180 parser, formula-injection neutralization, deduplication, dry-run preview, rollback snapshot stack), and `src/components/CsvImportTool.tsx`.
- **Ecosystem Adapters (`V5.7`):** Added `src/lib/ecosystemAdapters.ts` with 6 modular `sandbox_disabled` adapters (`liveSyncEnabled: false`) for NEXO ERP, NEXO ONE, VinaOffice, SOCIVI, BIZBOX, and ROAR Coffee wired into `EnterpriseCenter.tsx`.
- **Playwright E2E CI & Config:** Added `@playwright/test` devDependency, `playwright.config.ts` (desktop Chrome + Pixel 7 mobile), expanded `tests/e2e/vietsource-smoke.spec.ts`, and added a `playwright-e2e` job to `.github/workflows/security-tests.yml` (preserving JDK 25 / Node 22 / pinned `firebase-tools@16.0.1`).
- **Docs:** Added `docs/MASTER_DATA_ARCHITECTURE.md`, `docs/USER_GUIDE.md`, `docs/ADMIN_OPERATIONS_GUIDE.md`, and `docs/RELEASE_V5.7.md`.
- **Tests:** Expanded `firestore.rules.test.ts` to **41 scenarios** (#39 active org member read, #40 non-member denied, #41 stale Trade Room `revisionNumber` denied) and added `tests/unit/megaPrompt04.test.ts` (**30/30 unit tests passing, 121 assertions**).

### Fixed & Hardened
- **Smart Trade Room Optimistic Concurrency & Idempotency:** Added monotonic `revisionNumber` and `payloadFingerprint` across `firestore.rules` and `src/services/tradeRoomService.ts`; upgraded `updateTradeRoomMeta()` and `addTradeRoomQuoteRevision()` to `runTransaction` with conflict detection (`TradeRoomConflictError`, `IDEMPOTENCY_PAYLOAD_CONFLICT`) and idempotent replay.
- **Enterprise Org Membership & 17-Stage Procurement:** Added `memberUids`, `approvalThresholdUsd`, `budgetTotalUsd`, active org member read access, verified-email invite self-acceptance (`invited -> active`), 17-stage `lifecycleStage` allowlist, budget approval policy, and revoked-member controls across `firestore.rules`, `src/services/enterpriseService.ts`, and `src/components/EnterpriseCenter.tsx`.
- **Accessibility, SEO & Cleanup:** Removed generated `dev-dist/`, updated `.gitignore`, aligned version constants across `package.json`, `src/lib/appVersion.ts`, and `server/aiSourcingHandler.ts`, improved `EntryJourneysStrip.tsx` ARIA/focus-visible, updated `seoManager.ts` (`noindex, nofollow` on `workspace`), `public/robots.txt`, and `public/sitemap.xml`.
- **Dev Server Stability:** Eliminated Vite 8 WebSocket auto-connect error and `SendBeforeConnectError` from leftover `dev-sw` workers without affecting production PWA.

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
