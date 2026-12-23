# VietSource Global — Enterprise Global Trade Operating System (`v4.8.0` / `v4.9.0-rc.2`)

Vietnam-to-World B2B Sourcing, Retail (`VietExpress`), Smart Trade Room, Enterprise Procurement OS, Trade Services OS, Partner & Agent Network, Trade Intelligence, and Ecosystem Integration platform.

- **Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Firebase Auth & Firestore (**29 secured collections**), Vercel Serverless API (`/api/*`), Express dev server (`server.ts`), `@google/genai` (server-side AI, disabled by default in demo), PWA.
- **Target Demo Deployment:** `https://vietsource.vercel.app/`
- **Current Honest Version:** `v4.8.0` (`v4.9.0-rc.2`) — release candidate retained until JDK 25 Firebase Emulator CI, Playwright E2E, and live Vercel smoke probe execute.

## Key Commands
```bash
bun install --frozen-lockfile
bun run dev            # Local Express + Vite middleware on port 3000
bun run build          # Production Vite SPA build
bun run typecheck      # TypeScript type check (tsc --noEmit)
bun run lint:rules     # ESLint Firestore Security Rules
bun run test:unit      # Executable unit, API integration & concurrency tests (Bun)
bun run test:security  # Firebase Emulator Rules Suite (38 scenarios; requires JDK 25 + firebase-tools@16.0.1)
bun run test:e2e       # Playwright E2E smoke suite (requires Chromium binaries)
```

## Documentation Index
- `docs/AUDIT_REPORT.md` — Initial source & security audit
- `docs/FEATURE_MATRIX.md` — Completed, partial, sandbox & mock matrix (V4.9–V5.4 roadmap)
- `docs/ENTERPRISE_ARCHITECTURE.md` — Layered architecture across lazy-loaded OS modules
- `docs/PROCUREMENT_WORKFLOW.md` — Multi-line requisitions, Split Award (100%), Supplier Scorecard
- `docs/TRADE_SERVICES_WORKFLOW.md` — 19 service categories, 8 pricing models, 9-stage workflow
- `docs/PARTNER_COMMISSION_MODEL.md` — 9 partner types, anti-self-referral, Sandbox commission ledger
- `docs/SECURITY_TEST_MATRIX.md` — All 38 executable Firestore Emulator test scenarios
- `docs/VERCEL_DEPLOYMENT.md` — Dual Express/Vercel Serverless setup & AI safety gates
- `docs/ECOSYSTEM_INTEGRATION.md` — 6 typed mock adapters (NEXO ERP, NEXO ONE, VinaOffice, Socivi, BizBox, ROAR Coffee)
- `docs/MIGRATION_ROLLBACK.md` — Safe migration & rollback procedures
- `docs/TEST_RESULTS.md` — Exact executed vs unexecuted verification results
- `docs/PRODUCTION_READINESS.md` — Commercial activation requirements & production gates
- `docs/RELEASE_V5.4.md` — Honest release status & deferred commercial integrations
