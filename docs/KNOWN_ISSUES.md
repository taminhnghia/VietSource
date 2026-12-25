# Known Issues & Open Release Blockers (`v4.8.0` / `v5.9.0-rc.1`)

## Resolved in Mega Prompt 07–09
1. **Vercel Live `/api/*` HTTP 500** — **RESOLVED & VERIFIED LIVE** (Deployment `Cxa42fkkqZ5D2UkAnDzAQM3KhXPN`, commit `5033b76a368da3331fe844ddc2866261ac252c3c`).
2. **768px Tablet Horizontal Overflow & Playwright 30s Responsive Timeout** — **RESOLVED & VERIFIED IN CI `51805885806`** (all 3 jobs green).
3. **Incomplete English Coverage in `RESPONSIVE_GROUPS` & Loose Robots Regex** — **FIXED IN MP09** (pending CI re-run): now tests all 10 breakpoints × VI & EN × all 6 routes and enforces `/(?<!no)index/i` + `not.toMatch(/noindex/i)` on public routes.
4. **3 Moderate Transitive Dependency Advisories (`glob`, `minimatch`)** — **RESOLVED IN MP09**: `package.json` overrides (`glob@15.0.12`, `minimatch@11.0.13`) cleared `bun audit --json` to `{}` (0 advisories across all severities) with clean Vite/PWA build.
5. **Firestore Subscription Stability (`MatchNotificationBell` & `SmartTradeRoom`)** — **FIXED IN MP09**: stabilized `onSnapshot` dependencies via ref to stop re-subscribing on parent renders and eliminated `olderMessages.length` stale closure.

## Low / Non-Blocking Notes
- **Vercel `/api/nonexistent-endpoint` Content-Type**: Returns Vercel's default plain-text `404 NOT_FOUND` (local Express dev returns JSON `404 API_NOT_FOUND`). All real endpoints (`/api/health`, `/api/version`, `/api/ai/sourcing`) return JSON.
- **Additional Authenticated Modal Click-Throughs**: `tests/e2e-auth/authenticated-workflows.spec.ts` exercises Buyer auth/org/invite/requisition/reload, Supplier cross-tenant isolation, CSV Import UI, Admin pilot feedback lifecycle, and Smart Trade Room visibility. Remaining sub-modal click-throughs (e.g., supplier storefront publishing, RFQ awarding, service orders, partner referrals) are covered at the rules/persistence layer (50 rules + 20 acceptance checks) and can be expanded into UI specs post-pilot.

## Remaining Gates Blocking `V5.9 Pilot Ready`
- Re-run GitHub Actions after syncing Mega Prompt 09 commits to confirm green status on:
  - Full 10-viewport × VI/EN × 6-route Playwright matrix (`desktop-chromium` + `mobile-chromium`)
  - New `playwright-auth-e2e` job (`auth-emulator-chromium` against isolated Firebase Auth + Firestore emulators)
- Commercial features (live payments, escrow custody, factoring, credit underwriting, commission payouts, paid AI, live ERP syncs) remain intentionally disabled until explicit legal/KYB activation.
