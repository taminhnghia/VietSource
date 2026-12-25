# Known Issues & Open Release Blockers (`v4.8.0` / `v5.9.0-rc.1`)

## Resolved (Verified in CI `51809889657` & Live `5m4tJrreLegx8Yoz6tV1TFnnWSHQ`)
1. **Vercel Live `/api/*` HTTP 500** — **RESOLVED & VERIFIED LIVE** (Deployment `5m4tJrreLegx8Yoz6tV1TFnnWSHQ`, commit `f0f59905e98bd3757e9fed454661606a63404196`).
2. **768px Tablet Horizontal Overflow & Playwright Responsive Timeout** — **RESOLVED & VERIFIED IN CI `51809889657`**.
3. **Full 10-Viewport × VI/EN × 6-Route Responsive Matrix & Strict Robots Regex** — **RESOLVED & VERIFIED IN CI `51809889657`** (Job `160172358267`).
4. **3 Moderate Transitive Dependency Advisories (`glob`, `minimatch`)** — **RESOLVED**: `bun audit --json` returns `{}` (0 advisories across all severities).
5. **Firestore Subscription Stability (`MatchNotificationBell` & `SmartTradeRoom`) & `EnterpriseCenter` Member List Refresh** — **RESOLVED**.

## Fixed Locally — Pending CI Confirmation
- **`playwright-auth-e2e` (CI `51809889657`, Job `160172358287`)**: Test clicked `Buying Office` (`BuyingOfficeHub`) instead of `Enterprise OS` (`EnterpriseCenter`), causing `Organization name...` never to mount. Also scoped desktop `Admin` and `Sign Out` buttons to `<aside>` so hidden mobile `lg:hidden` buttons are never targeted first. Fixed in `tests/e2e-auth/authenticated-workflows.spec.ts`.

## Low / Non-Blocking Technical Follow-Ups
- **Chunk Splitting Warning**: `index` (`1,507 kB`), `WorkspaceConsole` (`798 kB`), and `SuppliersDirectoryView` (`545 kB`) exceed Vite's 500 kB warning threshold (post-pilot optimization).
- **Vite Config Deprecation Warning**: `vite.config.ts:110` uses `__dirname` instead of `import.meta.dirname`.
- **Vercel `/api/nonexistent-endpoint` Content-Type**: Returns Vercel edge plain-text `404 NOT_FOUND` (real API routes all return JSON).
- **Real-Device & Accessibility QA**: iOS Safari, Android Chrome, and manual keyboard/screen-reader pass required before external pilot launch (see `docs/PRODUCTION_SETUP_TIM.md`).

## Locked Commercial Capabilities (By Design)
- Real payments, escrow custody, invoice factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), live external sync (`liveSyncEnabled: false`), and automated legal approvals remain disabled until licensed partners and TIM's Group C sign-off are complete.
