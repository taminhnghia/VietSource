# VietSource Global — Global Trade Operating Platform (`v4.8.0` / V4.9.0 RC)

Vietnam-to-World B2B Sourcing, Retail (`VietExpress`), Smart Trade Room, Trade Services Marketplace, and Export Intelligence platform.

- **Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Firebase Auth & Firestore (23 secured collections), Vercel Serverless API (`/api/*`), Express dev server (`server.ts`), `@google/genai` (server-side AI), PWA.
- **Target Demo Deployment:** `https://vietsource.vercel.app/`
- **Current Honest Version:** `v4.8.0` (`v4.9.0-rc.1`) — see `docs/RELEASE_V4.9.md` for remaining live CI blockers.

## Key Commands
```bash
bun install --frozen-lockfile
bun run dev          # Local Express + Vite middleware on port 3000
bun run build        # Production Vite SPA build
bunx tsc --noEmit    # TypeScript type check
./node_modules/.bin/eslint firestore.rules
firebase emulators:exec --only firestore "bunx tsx firestore.rules.test.ts --execute"
```

## Documentation Index
- `docs/AUDIT_REPORT.md` — Phase 0 source & security audit
- `docs/FEATURE_MATRIX.md` — Module status matrix
- `docs/VERCEL_DEPLOYMENT.md` — Dual Express/Vercel Serverless setup
- `docs/TRADE_ROOM_ARCHITECTURE.md` — Persistent 12-stage Smart Trade Room
- `docs/SUPPLIER_ONBOARDING.md` — 8 supplier types, 7 buyer types & 3-tier Factory Passport
- `docs/SERVICE_MARKETPLACE.md` — 16 export service categories & Sandbox fee engine
- `docs/DATA_MODEL.md` — All 23 Firestore collections
- `docs/ECOSYSTEM_INTEGRATION.md` — 6 mock adapters (NEXO ERP, NEXO ONE, VinaOffice, Socivi, BizBox, ROAR Coffee)
- `docs/ENV_SETUP.md` — Environment flags & server-side secrets
- `docs/MIGRATION_ROLLBACK.md` — Safe migration & rollback procedures
- `docs/TEST_RESULTS.md` — Exact executed verification results
- `docs/PRODUCTION_READINESS.md` — Commercial activation backlog
- `docs/RELEASE_V4.9.md` — V4.9.0 RC gate status
