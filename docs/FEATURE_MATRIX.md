# VietSource Global — Feature Matrix (`v4.8.0` / `v4.9.0-rc.2`)

Status legend: **FULL** (implemented & unit/lint/build verified) · **PARTIAL** (needs live CI/external backend) · **SANDBOX ONLY** (financials locked) · **MOCK ADAPTER** (awaiting partner API credentials).

| Domain | Module / Feature | Status | Persistence / Backend | Notes |
|---|---|---|---|---|
| **CI & Security** | `firebase.json` + JDK 25 / Node 22 / `firebase-tools@16.0.1` workflow + 38 executable assertions | READY (CI) | `.github/workflows/security-tests.yml`, `firestore.rules.test.ts` | Local container lacks Java; run in GitHub Actions |
| **API & AI Safety** | `GET /api/health`, `GET /api/version`, `POST /api/ai/sourcing` | FULL | `server/aiSourcingHandler.ts`, `api/*.ts`, `server.ts` | Verified HTTP 200/503/404 locally; paid AI disabled by default (`AI_ENABLED=false`) |
| **Firestore Rules** | 29-collection Zero-Trust Security Rules | FULL (DEPLOYED) | `firestore.rules`, `firebase-blueprint.json` | ESLint exit 0; deployed to `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` |
| **Smart Trade Room** | 12-stage room, create-if-absent tx, atomic `writeBatch`, pagination, retry queue, role check | FULL | `/trade_rooms/{id}` + immutable subcollections | `financialMode` locked `sandbox_disabled` |
| **Enterprise OS (V5.0)** | 11 org types, 10 roles, workspace switcher, invites, requisitions, Split Award, Scorecard | FULL (SANDBOX) | `/organizations`, `/procurement_requisitions` | Budgets & commitments simulated |
| **Trade Services (V5.1)** | 19 categories, 8 pricing models, 9-stage workflow, inbox, order attachment | FULL (SANDBOX) | `/service_listings`, `/service_orders` | Billing disabled; fee estimator 2.5% preview |
| **Partner Network (V5.2)** | 9 partner types, anti-self-ref, duplicate guard, capped Sandbox commission ledger | FULL (SANDBOX) | `/partners`, `/partner_referrals`, `/commission_ledger` | Ledger delete blocked even for admin; no real payouts |
| **Onboarding & Buying Office** | Supplier (8 types), Buyer (7 types), Managed Sourcing (7 services) | FULL | `localStorage` draft + `/sourcing_requests` | Non-admin locked to `draft`/`submitted` |
| **Factory Passport & OEM** | 3-tier Factory Passport, 10-stage OEM Studio, Compliance Vault | FULL | `DigitalPassportHub.tsx`, `OemMockupStudio.tsx` | Clear Self-Declared vs Verified labels |
| **Collections & Intel (V5.3)** | 15 Vietnam Export Collections + Trade Intelligence Dashboard | FULL | Existing catalog + labeled reference estimates | Live catalog counts separated from est. growth |
| **AI Sourcing & Copilot** | Multilingual rule matcher (VI/EN/ZH/JA/KO), 6-factor score, human-confirmed Copilot | FULL | `aiSourcingMatcher.ts`, `AiTradeCopilot.tsx` | Zero paid AI required in demo mode |
| **Entry Journeys (UX)** | 6 persona journeys (`buy`, `sell`, `services`, `agent`, `factory`, `oem`) + lazy loading | FULL | `EntryJourneysStrip.tsx`, `SuppliersDirectoryView.tsx` | Code-split hubs keep initial bundle lighter |
| **Ecosystem (V5.4)** | NEXO ERP, NEXO ONE, VinaOffice, Socivi, BizBox, ROAR Coffee | MOCK ADAPTER | `src/integrations/ecosystemAdapters.ts` | Idempotency keys, retry policy, scopes |
| **Real Financials** | Live Payments, Escrow, Credit, Factoring, Automated Commission Payouts | DISABLED | Locked by flags & Firestore rules | Activated only after licensed providers & KYC |
| **Browser E2E / Vercel Probe** | Playwright Chromium smoke & live `vietsource.vercel.app` endpoint probe | PARTIAL | `tests/e2e/vietsource-smoke.spec.ts` | Spec ready; run in CI / post-deploy |
