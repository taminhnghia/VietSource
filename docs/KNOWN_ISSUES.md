# Known Issues & External Verification Blockers (`v4.8.0` / `v5.9.0-rc.1`)

## External Gates Pending Execution (Honest Status)
| ID | Area | Status | Reason / Next Step |
|---|---|---|---|
| KI-01 | Firestore Emulator Suite (46 scenarios) | **NOT RUN LOCALLY** | AI Studio container lacks Java (`JAVA_MISSING`). Run `firestore-emulator-tests` job (JDK 25 / Node 22 / `firebase-tools@16.0.1`) in GitHub Actions post-sync. |
| KI-02 | Playwright Chromium E2E (6 routes × 5 viewports) | **NOT RUN LOCALLY** | AI Studio container lacks Chromium (`BROWSER_MISSING`). Run `playwright-e2e` job in GitHub Actions post-sync and inspect uploaded artifacts. |
| KI-03 | Live Vercel Acceptance Probe | **NOT RUN** | Requires GitHub sync and Vercel redeploy of `https://vietsource.vercel.app/`. |
| KI-04 | Authenticated Emulator-Backed Full E2E Flows | **PARTIAL** | All 46 Firestore rule scenarios and unit lifecycle tests are implemented; full browser-driven multi-org authenticated Playwright flows require running Firebase Emulator + Chromium together in CI. |
| KI-05 | Local Git Commit SHA | **NOT GENERATED** | AI Studio container has no `.git` repository; final commit SHA is assigned upon syncing to `taminhnghia/VietSource`. |
| KI-06 | Commercial Services | **INTENTIONALLY DISABLED** | Real payments, escrow custody, invoice factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), and live ecosystem syncs (`liveSyncEnabled: false`) remain locked by design. |

## Previously Confirmed Defects Resolved in Mega Prompt 06
- **Resolved:** `98px` desktop / `99px` mobile overflow from non-wrapping utility toolbar (`src/App.tsx`), `PWAInstallButton`, `GlobalSearchBar`, `MatchNotificationBell`, and horizontal scrollers lacking `min-w-0`.
- **Resolved:** Third-party `google.com/s2/favicons` HTTP 404 errors in `CompanyLogoBadge` / `companyLogos.ts` (now zero-network local corporate monograms).
- **Resolved:** Missing `/favicon.ico` HTTP 404 (added valid `public/favicon.ico`, verified HTTP `200 image/x-icon`).
- **Resolved:** `vercel.json` SPA rewrite missing exclusions for `src/assets/`, `favicon.ico`, `registerSW.js`, and `workbox-*.js`.
- **Resolved:** Hardcoded zeros (`serviceProvidersCount`, `sourcingPartnersCount`), always-true `isLiveSource`, and ephemeral React-only pilot feedback in `MarketPilotCenter.tsx`.
