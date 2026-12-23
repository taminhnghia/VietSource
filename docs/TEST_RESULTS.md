# Test Results Report (Honest Execution Log)

Date: 2026-12-23 (Release Candidate: **`v4.8.0` / `v5.9.0-rc.1`**)

| Check | Command / Target | Environment | Status | Details |
|---|---|---|---|---|
| Unit, API & Concurrency Tests | `bun run test:unit` | AI Studio Container | **PASS** | **36 passed, 0 failed, 161 assertions** (4 files, 1479ms) |
| Firestore Rules ESLint | `bun run lint:rules` (`eslint firestore.rules`) | AI Studio Container | **PASS** | Exit 0, 0 errors across all 30 collections |
| Firestore Rules Deploy | `fax.DeployRules` | DB `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` | **PASS** | Updated 30-collection rules deployed cleanly |
| Dependency Security Audit | `bun audit --prod` | AI Studio Container | **INFO** | Previously observed 3 moderate transitive advisories (`glob@11.1.0`, `minimatch` in build/lint tooling); 0 high/critical runtime issues |
| Local Express API Smoke | `GET /api/health` | `127.0.0.1:3000` | **PASS** | HTTP 200 JSON (`version: "4.8.0"`, `aiEnabledFlag: false`, `paymentsMode: "sandbox_disabled"`) |
| Local Express API Smoke | `GET /api/version` | `127.0.0.1:3000` | **PASS** | HTTP 200 JSON (`semver: "4.8.0"`, `releaseCandidate: "v5.9.0-rc.1"`) |
| Local Express API Smoke | `POST /api/ai/sourcing` | `127.0.0.1:3000` | **PASS** | HTTP 503 JSON (`AI_DISABLED_DEMO`, `fallbackRecommended: true`) |
| Local Express API Isolation | `GET /api/nonexistent` | `127.0.0.1:3000` | **PASS** | HTTP 404 JSON (`API_NOT_FOUND`, not HTML fallback) |
| SEO Endpoints | `GET /robots.txt` & `GET /sitemap.xml` | `127.0.0.1:3000` | **PASS** | HTTP 200; disallows `/api/` and `/?page=workspace` |
| TypeScript Check | `tsc --noEmit` (`lint_applet`) | AI Studio Container | **PASS** | 0 errors |
| Vite Production Build | `vite build` (`compile_applet`) | AI Studio Container | **PASS** | Build succeeded |
| Firestore Emulator Suite (43 scenarios) | `firebase emulators:exec --project demo-vietsource-test --only firestore "bunx tsx firestore.rules.test.ts --execute"` | Local Container | **NOT RUN** | `JAVA_MISSING` in container; CI configured for Temurin JDK 25 + Node 22 + `firebase-tools@16.0.1` |
| Playwright Browser E2E (6 routes, 5 viewports) | `bun run test:e2e` | Local Container | **NOT RUN** | `BROWSER_MISSING` in container; `playwright.config.ts` & CI job configured (360/390/768/1024/1440px) |
| Live Vercel Deployment Probe | `https://vietsource.vercel.app/api/health` | Remote Vercel | **NOT RUN** | Requires GitHub sync + Vercel redeploy |
