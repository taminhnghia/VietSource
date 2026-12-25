# Release Notes — VietSource Global `v4.8.0` / `v5.9.0-rc.1` (Mega Prompt 08)

- **Release Decision**: **Retains `v5.9.0-rc.1` (Release Candidate)** until the final GitHub Actions CI run passes the split Playwright responsive tests and expanded 20-check business acceptance suite.
- **Technical Semver**: `4.8.0` (aligned across `package.json`, `src/lib/appVersion.ts`, `server/aiSourcingHandler.ts`, `/api/version.ts`, live Vercel `/api/version`, footer, and docs).
- **Date**: 2026-12-25
- **Baseline Commit Cited**: `3904cbef02524b9f91936a578d8bd89e2f7b1c35` (local container has no `.git` repo; new SHA will be recorded on GitHub sync).

## Completed in Mega Prompt 08
1. **Playwright Responsive Timeout Resolved**: Split the monolithic 62-reload responsive test (the only 2 failures in CI run `51572649008`, 10 pass / 2 fail) into 5 independent parameterized viewport-group tests covering all 10 breakpoints (`360–1440px`), VI & EN, all public hubs + `workspace`, zero arbitrary sleeps, capped 1.5s font readiness wait, and `45s` per-group budgets.
2. **Live Vercel Production Verified (Cold & Warm PASS)**: `https://vietsource.vercel.app/` returned `200 JSON` on `/api/health` and `/api/version`, `503 AI_DISABLED_DEMO` on `POST /api/ai/sourcing`, `404` on unknown API routes, and `200` on all static/PWA/SEO routes.
3. **Business Acceptance Expanded (15 → 20 Checks)**: Added organization invite self-acceptance, immutable Smart Trade Room quote version with `payloadFingerprint`, cross-tenant quote injection rejection, CSV import batch + authorized rollback, and cross-tenant rollback rejection in `tests/integration/business-acceptance.ts`.
4. **Security & Bundle Hygiene Verified**: `DIST_BUNDLE_CLEAN` (zero private keys/secrets in `dist/`), `bun audit` 0 critical / 0 high (3 moderate transitive dev/build advisories).
5. **Commercial Safety Locks Intact**: Real payments, escrow custody, factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), and live ecosystem syncs remain disabled.

## Promotion Criteria to `V5.9 Pilot Ready`
- GitHub Actions run green across Build/Unit/Assets, JDK 25 Emulator (`50 + 20` checks), and Desktop + Mobile Playwright (all 5 split responsive viewport groups + smoke tests).
