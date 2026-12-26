# Known Issues & Open Release Blockers (`v4.8.0` / `v5.9.0-rc.1`)

## Resolved (Verified in CI `51809889657` & Live `5m4tJrreLegx8Yoz6tV1TFnnWSHQ`)
1. **Vercel Live `/api/*` HTTP 500** — **RESOLVED & VERIFIED LIVE** (Deployment `5m4tJrreLegx8Yoz6tV1TFnnWSHQ`, commit `f0f59905e98bd3757e9fed454661606a63404196`).
2. **768px Tablet Horizontal Overflow & Playwright Responsive Timeout** — **RESOLVED & VERIFIED IN CI `51809889657`**.
3. **Full 10-Viewport × VI/EN × 6-Route Responsive Matrix & Strict Robots Regex** — **RESOLVED & VERIFIED IN CI `51809889657`** (Job `160172358267`).
4. **3 Moderate Transitive Dependency Advisories (`glob`, `minimatch`)** — **RESOLVED**: `bun audit --json` returns `{}` (0 advisories across all severities).
5. **Firestore Subscription Stability (`MatchNotificationBell` & `SmartTradeRoom`) & `EnterpriseCenter` Member List Refresh** — **RESOLVED**.

## Fixed Locally — Pending CI Confirmation (`51928277798` → Re-Run)
- **P0 `playwright-auth-e2e` (`160551459939`, line 281 `Organization saved to Firestore`)**:
  - `firestore.rules` wrapped `/organizations/{orgId}` `allow list` inside helper `isOrgActiveMember(resource.data)`, breaking static query evaluation on `fetchMyOrganizations()` queries (`ownerUid ==` and `memberUids array-contains`). Fixed with flat predicates while keeping `isOrgActiveMember` on `allow get`.
  - `EnterpriseCenter.tsx` routed `catch` errors to `setNotice(...)` instead of `setErrorMsg(...)`, masking permission errors. Fixed with `setErrorMsg`, `creatingOrg` guard, owner `Revoke` guard, and stable `data-testid` selectors.
  - `enterpriseService.ts` now persists an explicit active `owner` membership doc in `/organizations/{id}/members/{ownerUid}`.
  - `tests/e2e-auth/authenticated-workflows.spec.ts` updated to stable `data-testid` assertions + `expect.poll` persistence verification + Test 3 `buyerOrgId` precondition guard.
  - `tests/integration/business-acceptance.ts` extended with checks 21–23 covering `organizations` `list` queries.
- **Unbundled `/src/assets/(.*)` Cache Header (`vercel.json`)**: Changed from 1-year `immutable` to `public, max-age=3600, must-revalidate` so updated unbundled assets do not stay stale.
- **Map Tile Cache Policy (`vite.config.ts`)**: Capped `free-map-tiles-cache` at `maxEntries: 60` / `1 day` (down from `220` / `14 days`).
- **GitHub Actions Deprecation Warning**: Upgraded `actions/setup-java@v4` → `actions/setup-java@v5` in `.github/workflows/security-tests.yml`.

## Remaining Environment & Release Constraints
- **Container Limitations**: `java`, `chromium`, and Lighthouse are absent inside this container, so Firestore Emulator tests, Playwright E2E, and Lighthouse audits must run in CI / external environment after pushing.
- **Version Metadata Intentionally Held (`v4.8.0` / `v5.9.0-rc.1`)**: Existing unit and smoke tests assert `'4.8.0'` / `'v5.9.0-rc.1'`. Keep constants aligned until all `4/4` CI jobs pass before bumping to target `V6.0.0-RC2`.
- **Real-Device & Accessibility QA**: iOS Safari, Android Chrome, and manual keyboard/screen-reader pass required before external pilot launch (see `docs/ONE_TIME_SERVICE_SETUP.md`).
- **Vercel `/api/nonexistent-endpoint` Content-Type**: Returns Vercel edge plain-text `404 NOT_FOUND` (real API routes all return JSON).

## Locked Commercial Capabilities (By Design)
- Real payments, escrow custody, invoice factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), live external sync (`liveSyncEnabled: false`), and automated legal approvals remain disabled server-side until licensed partners and TIM's sign-off are complete.
