# Release Status — VietSource Global `v4.8.0` (`v5.9.0-rc.1`)

Date: 2026-12-23  
Status: **Release Candidate (`v5.9.0-rc.1`)** — **NOT** yet declared `V5.9 Pilot Ready`.

## Summary of Changes (Mega Prompt 05)
- **Version Alignment:** `APP_RELEASE_CANDIDATE` aligned to `v5.9.0-rc.1` across `src/lib/appVersion.ts`, `server/aiSourcingHandler.ts`, `/api/version`, unit tests, and Playwright E2E tests (semver `4.8.0` matches `package.json`).
- **Security Hardening (30 Secured Collections):** Tightened `procurement_requisitions` `create` rule to require active org membership (`isOrgActiveMember`); added 30th secured collection `/import_batches/{batchId}` with strict org/owner isolation, immutable audit metadata, and rollback-only updates (`allow delete: if false`); expanded `firestore.rules.test.ts` to **43 executable scenarios**. Deployed live via `fax.DeployRules`.
- **Single-Source Ecosystem Adapters:** Consolidated duplicate adapter modules into `src/lib/ecosystemAdapters.ts` (health checks, retry policies, idempotent replay cache, audit history, ROAR Coffee pilot flag) with `src/integrations/ecosystemAdapters.ts` as a thin compatibility facade.
- **Master Data Governance & Safe CSV Tool:** Added Vietnam export provinces/ports, HS code references, business entity types, deterministic Data Quality Score (0–100), CSV template download, batch history UI, and cross-tenant rollback guard.
- **Market Pilot & Control Center:** Added `src/lib/pilotGovernance.ts` and `src/components/MarketPilotCenter.tsx` (pilot targets vs actual Firestore counts, 19-stage lifecycle map, ROAR Coffee pilot template, live safety-flag readout, ecosystem health/audit panel, sanitized feedback reporter & JSON export).
- **Testing:** `bun run test:unit` **36/36 pass (161 assertions)**; `eslint firestore.rules` **PASS**; `vite build` **PASS**; `tsc --noEmit` **PASS**; live local HTTP smoke probe **PASS**; Playwright expanded with 5 responsive viewports (`360px`–`1440px`).

## External Gates Still Required Before Declaring `V5.9 Pilot Ready`
1. Push changes via AI Studio **GitHub** integration to `taminhnghia/VietSource`.
2. Pass GitHub Actions **JDK 25 / Node 22 / `firebase-tools@16.0.1`** Emulator suite (**43/43** scenarios) — `JAVA_MISSING` in container.
3. Pass GitHub Actions **`playwright-e2e`** suite (desktop Chrome, Pixel 7, 5 viewports) — `BROWSER_MISSING` in container.
4. Probe live deployment at `https://vietsource.vercel.app/` (`/api/health`, `/api/version` returning `v5.9.0-rc.1`, `/api/ai/sourcing` returning 503 JSON, `/robots.txt`, `/sitemap.xml`).

## Commercial Safety Locks (Unchanged)
Real payments, escrow custody, invoice factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), and live external ecosystem syncs (`liveSyncEnabled: false`) remain strictly disabled.
