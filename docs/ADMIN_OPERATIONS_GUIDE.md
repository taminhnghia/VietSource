# VietSource Global — Admin Operations Guide (V5.9 RC1)

## Authorization Boundary

- Bootstrapped Super Admin (`roarcoffee.vn@gmail.com`, verified email required) or documents inside `/admins/{uid}`.
- All sensitive approvals (supplier verification, service listing verification, partner approval, commission ledger entries, requisition approval overrides) are enforced by `firestore.rules`.
- Use **Market Pilot Control Center** (`Workspace Console -> Admin Control Center`) to review the 19-stage lifecycle gates, pilot KPI targets, safety flags, ecosystem adapter health, and sanitized pilot feedback exports.

## Commercial Production Guardrails (Must Stay Disabled Until Authorized)

- Live payment processing & escrow custody (`paymentsMode: sandbox_disabled`).
- Real commission payouts (`payoutMode: sandbox_disabled`; `/commission_ledger` deletion blocked even for admins).
- Paid AI calls (`AI_ENABLED=false` by default).
- Live external syncs across ecosystem adapters (`liveSyncEnabled: false`).

## Release Verification Checklist

1. `bun run typecheck` (`tsc --noEmit`)
2. `bun run lint:rules` (`eslint firestore.rules` — 30 collections)
3. `bun run test:unit` (36 unit tests across 4 files, 161 assertions)
4. `bun run build` (`vite build`)
5. CI Emulator Job: `firebase emulators:exec --project demo-vietsource-test --only firestore "bunx tsx firestore.rules.test.ts --execute"` (JDK 25, Node 22, `firebase-tools@16.0.1`, 43 scenarios)
6. CI Playwright Job: `bun run test:e2e` (6 routes, `robots` meta check, 5 responsive viewports: 360px, 390px, 768px, 1024px, 1440px)
7. Live Vercel smoke check (`/api/health`, `/api/version`, `/api/ai/sourcing`, `/api/nonexistent`, `/robots.txt`, `/sitemap.xml`).
