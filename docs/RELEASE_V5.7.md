# VietSource Global — Release Report V5.7 RC1

- **Release Designation**: `v5.7.0-rc.1` (Release Candidate — honest semver `4.8.0` aligned across `package.json`, `src/lib/appVersion.ts`, and `server/aiSourcingHandler.ts`)
- **Date**: 23/12/2026
- **Baseline GitHub Commit Referenced**: `2ef8805965f7a95a78c9805935c488b78a4584f4` (container is not a git repo; sync via GitHub action panel)

## Status Summary

- **Stable Gate Status**: **NOT DECLARED STABLE** until the following external gates execute green:
  1. Firebase Firestore Emulator 41 scenarios in GitHub Actions (local container: `JAVA_MISSING`).
  2. Playwright Chromium desktop + mobile E2E in GitHub Actions (local container: `BROWSER_MISSING`).
  3. Live Vercel deployment verification after pushing the latest workspace changes to GitHub.

## Locally Verified Results (23/12/2026)

- `eslint firestore.rules`: **PASS** (exit 0)
- `fax.DeployRules` (deployed to `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`): **PASS**
- `bun run test:unit`: **30/30 PASS, 0 FAIL, 121 expect() calls (469ms)**
- `tsc --noEmit`: **PASS** (exit 0)
- `vite build`: **PASS**
- Live HTTP smoke checks on `127.0.0.1:3000`:
  - `GET /api/health` -> `200 JSON` (`version: 4.8.0`, `paymentsMode: sandbox_disabled`)
  - `GET /api/version` -> `200 JSON` (`semver: 4.8.0`, `releaseCandidate: v5.7.0-rc.1`)
  - `POST /api/ai/sourcing` -> `503 JSON` (`AI_DISABLED_DEMO`)
  - `GET /api/nonexistent` -> `404 JSON` (`API_NOT_FOUND`)
  - `GET /robots.txt` -> `200` (disallows `/api/` and `/?page=workspace`)
  - `GET /sitemap.xml` -> `200` (public URLs only)
- `bun audit --prod`: 3 moderate transitive advisories inside build/lint tooling (`glob`/`minimatch` via `vite-plugin-pwa`/`eslint`); 0 high/critical runtime issues.

## Key Upgrades Included in V5.5–V5.7 RC1

- Removed generated `dev-dist/` and updated `.gitignore`.
- Hardened Smart Trade Room with transactional optimistic concurrency (`revisionNumber`) and genuine idempotent replay vs conflicting-payload rejection (`payloadFingerprint`).
- Added active organization member access (`memberUids`) + self-accept invite / revoke flows + 17-stage global procurement lifecycle + budget approval policy evaluator.
- Added structured 18-industry Vietnam export master data (`src/data/vietnamMasterData.ts`) and safe CSV importer with formula-injection neutralization, deduplication, preview, and rollback (`src/lib/csvImporter.ts`, `src/components/CsvImportTool.tsx`).
- Added modular Sandbox ecosystem adapters for NEXO ERP, NEXO ONE, VinaOffice, SOCIVI, BIZBOX, and ROAR Coffee (`src/lib/ecosystemAdapters.ts`).
- Enforced `noindex, nofollow` on private `workspace` view (`src/lib/seoManager.ts`) and disallowed it in `public/robots.txt`.
- Installed `@playwright/test` devDependency, created `playwright.config.ts`, expanded `tests/e2e/vietsource-smoke.spec.ts`, and added `playwright-e2e` job in `.github/workflows/security-tests.yml`.
- Expanded `firestore.rules.test.ts` from 38 to 41 executable scenarios.
