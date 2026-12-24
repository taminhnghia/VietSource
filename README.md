# VietSource Global — Unified Global Trade Operating System (`v4.8.0` / `v5.9.0-rc.1`)

Vietnam-to-World B2B Sourcing, Retail (`VietExpress`), Smart Trade Room, Enterprise Procurement OS, Trade Services OS, Partner & Agent Network, Trade Intelligence, Master Data Governance & Safe CSV Import, Market Pilot Center, and Ecosystem Integration platform.

- **Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Firebase Auth & Firestore (**31 secured collections**), Vercel Serverless API (`/api/*`), Express dev server (`server.ts`), `@google/genai` (server-side AI, disabled by default in demo), PWA.
- **Target Demo Deployment:** `https://vietsource.vercel.app/`
- **Current Honest Version:** `v4.8.0` (`v5.9.0-rc.1`) — release candidate retained until JDK 25 Firebase Emulator CI, Playwright Chromium E2E CI, and live Vercel smoke probe execute.

## Key Commands

```bash
bun install --frozen-lockfile
bun run dev            # Local Express + Vite middleware on port 3000
bun run build          # Production Vite SPA build
bun run verify:assets  # Static & built asset existence check (zero missing 404 paths)
bun run typecheck      # TypeScript type check (tsc --noEmit)
bun run lint:rules     # ESLint Firestore Security Rules
bun run test:unit      # Executable unit, API integration & concurrency tests (41 tests, Bun)
bun run test:security  # Firebase Emulator Rules Suite (46 scenarios; requires JDK 25 + firebase-tools@16.0.1)
bun run test:e2e       # Instrumented Playwright E2E suite (6 routes x 5 viewports; requires Chromium)
```

## Documentation Index

- `docs/RELEASE_ACCEPTANCE_CHECKLIST.md` — 12 mandatory V5.9 Pilot Ready gates (honest PASS/PENDING status)
- `docs/RESPONSIVE_AUDIT.md` — Root causes & fixes for desktop 98px / mobile 99px overflow
- `docs/PILOT_DATA_GOVERNANCE.md` — Honest Unavailable-vs-Zero metrics, cohort toggle & `/pilot_feedback`
- `docs/KNOWN_ISSUES.md` — Resolved Mega Prompt 06 defects & remaining external CI blockers
- `docs/RELEASE_V5.9.md` — Honest V5.9 RC1 release status, gates & commercial safety locks
- `docs/BUSINESS_ACCEPTANCE_REPORT.md` — 19-stage business lifecycle acceptance mapping & audit
- `docs/MARKET_PILOT_PLAN.md` — Pilot cohort targets vs live counts, ROAR Coffee template & feedback
- `docs/SUPPLIER_ONBOARDING_GUIDE.md` — Supplier/factory onboarding, CSV governance & verification
- `docs/RELEASE_V5.7.md` — Prior V5.7 RC1 release record
- `docs/MASTER_DATA_ARCHITECTURE.md` — 18 Vietnam export industries, provinces, HS codes & safe CSV import
- `docs/USER_GUIDE.md` — End-user guide (buyers, suppliers, enterprises, partners)
- `docs/ADMIN_OPERATIONS_GUIDE.md` — Admin verification, security & operations runbook
- `docs/AUDIT_REPORT.md` — Initial source & security audit
- `docs/FEATURE_MATRIX.md` — Completed, partial, sandbox & deferred commercial matrix
- `docs/ENTERPRISE_ARCHITECTURE.md` — Layered architecture across lazy-loaded OS modules
- `docs/PROCUREMENT_WORKFLOW.md` — Multi-line requisitions, 17-stage lifecycle, Split Award (100%), Supplier Scorecard
- `docs/TRADE_SERVICES_WORKFLOW.md` — 19 service categories, 8 pricing models, 9-stage workflow
- `docs/PARTNER_COMMISSION_MODEL.md` — 9 partner types, anti-self-referral, Sandbox commission ledger
- `docs/SECURITY_TEST_MATRIX.md` — All 46 executable Firestore Emulator test scenarios
- `docs/VERCEL_DEPLOYMENT.md` — Dual Express/Vercel Serverless setup & AI safety gates
- `docs/ECOSYSTEM_INTEGRATION.md` — 6 unified Sandbox adapters (NEXO ERP, NEXO ONE, VinaOffice, SOCIVI, BIZBOX, ROAR Coffee)
- `docs/MIGRATION_ROLLBACK.md` — Safe migration & rollback procedures
- `docs/TEST_RESULTS.md` — Exact executed vs unexecuted verification results
- `docs/PRODUCTION_READINESS.md` — Commercial activation requirements & production gates
- `docs/RELEASE_V5.4.md` — Prior V5.4 release record
