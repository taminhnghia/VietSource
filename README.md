# VietSource Global — Vietnam Global Sourcing & Trade Operating System

- **Technical Semver (`package.json` / API)**: `4.8.0` (`v4.8.0`)
- **Release Candidate Designation**: **`v5.9.0-rc.1`** (Retains Release Candidate status pending green CI re-run on the split Playwright responsive matrix and 20-check Auth+Firestore business acceptance suite)
- **Live Deployment**: `https://vietsource.vercel.app/` (Live API **PASS** — cold & warm verified 2026-12-25)
- **Repository**: `https://github.com/taminhnghia/VietSource.git`
- **Commercial Safety**: Demo/Sandbox-first. Real payment processing, escrow custody, invoice factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), and live ecosystem syncs (`liveSyncEnabled: false`) remain **disabled**.

## Core Architecture
- **Public Trade Hubs**: B2B Wholesale Marketplace (`/`), VietExpress Retail Mall (`?page=retail`), Vietnamese Factories Directory (`?page=suppliers`), Global RFQ Market (`?page=rfq`), and User Guide Wiki (`?page=wiki`).
- **Authenticated Workspace (`?page=workspace`, `noindex`)**: Enterprise Procurement Center, Smart Trade Room, Trade Services Marketplace, Partner Network, Master Data CSV Import/Rollback, Market Pilot Center, and Admin Operations.
- **Responsive App Shell**: Mobile hamburger drawer + 5-tab bottom bar (`< 768px`), tablet compact nav with `More` overflow menu (`768px–1023px`), compact desktop short labels (`1024px–1279px`), and full expanded desktop nav (`>= 1280px`).
- **Security & Persistence**: 32 Firestore collections protected by strict rules (`firestore.rules`, `firebase-blueprint.json`), 50 executable Firestore Emulator security scenarios (`firestore.rules.test.ts`), and 20 Auth+Firestore business acceptance checks (`tests/integration/business-acceptance.ts`).

## Verification Commands
```bash
bun run typecheck          # TypeScript check (tsc --noEmit)
bun run lint:rules         # ESLint Firestore security rules (32 collections)
bun run test:unit          # Bun unit tests (46 tests, 6 files)
bun run build              # Vite production build + PWA assets
bun run verify:assets      # Static + dist/ asset check (35/35 verified)
bun run test:security      # 50 Firestore Emulator security scenarios (JDK 25 / Node 22)
bun run test:acceptance    # 20 Auth+Firestore business acceptance checks (JDK 25 / Node 22)
bun run test:e2e           # Instrumented Playwright Chromium 10-breakpoint E2E suite (split matrix)
```

## Key Documentation
- [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md)
- [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md)
- [`docs/RESPONSIVE_AUDIT.md`](docs/RESPONSIVE_AUDIT.md)
- [`docs/PILOT_DATA_GOVERNANCE.md`](docs/PILOT_DATA_GOVERNANCE.md)
- [`docs/BUSINESS_ACCEPTANCE_REPORT.md`](docs/BUSINESS_ACCEPTANCE_REPORT.md)
- [`docs/RELEASE_ACCEPTANCE_CHECKLIST.md`](docs/RELEASE_ACCEPTANCE_CHECKLIST.md)
- [`docs/PRODUCTION_READINESS.md`](docs/PRODUCTION_READINESS.md)
- [`docs/VERCEL_DEPLOYMENT.md`](docs/VERCEL_DEPLOYMENT.md)
- [`docs/RELEASE_V5.9.md`](docs/RELEASE_V5.9.md)
