# VietSource Global — Admin Operations Guide (V5.7 RC1)

## Authorization Boundary

- Bootstrapped Super Admin (`roarcoffee.vn@gmail.com`, verified email required) or documents inside `/admins/{uid}`.
- All sensitive approvals (supplier verification, service listing verification, partner approval, commission ledger entries, requisition approval overrides) are enforced by `firestore.rules`.

## Commercial Production Guardrails (Must Stay Disabled Until Authorized)

- Live payment processing & escrow custody (`paymentsMode: sandbox_disabled`).
- Real commission payouts (`payoutMode: sandbox_disabled`; `/commission_ledger` deletion blocked even for admins).
- Paid AI calls (`AI_ENABLED=false` by default).
- Live external syncs across ecosystem adapters (`liveSyncEnabled: false`).

## Release Verification Checklist

1. `bun run typecheck` (`tsc --noEmit`)
2. `bun run lint:rules` (`eslint firestore.rules`)
3. `bun run test:unit` (30 unit tests across 3 files)
4. `bun run build` (`vite build`)
5. CI Emulator Job: `firebase emulators:exec --project demo-vietsource-test --only firestore "bunx tsx firestore.rules.test.ts --execute"` (JDK 25, Node 22, `firebase-tools@16.0.1`, 41 scenarios)
6. CI Playwright Job: `bun run test:e2e` (Chromium desktop & Pixel 7 mobile viewports)
7. Live Vercel smoke check (`/api/health`, `/api/version`, `/api/ai/sourcing`, `/api/nonexistent`, `/robots.txt`, `/sitemap.xml`).
