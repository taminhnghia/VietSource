# VietSource Global V4.4 — Actual Test & Verification Results

**Release:** `v4.4.0` (Global Trade Ecosystem Edition)  
**Verified Date:** 2026-12-22  
**Target Firebase Project:** `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`  
**Demo Deployment Target:** `https://vietsource.vercel.app/`

This report strictly records only checks that were actually executed in this build environment. Checks that could not run locally due to missing runtime prerequisites (e.g., Java JRE for Firebase Local Emulator) or manual browser flows are explicitly marked **NOT RUN**.

---

## Summary Table

| Check | Command / Tool | Status | Notes |
| --- | --- | --- | --- |
| Dependency resolution (`bun.lock`) | Existing workspace lockfile | **PASS** | `@google/genai`, `express`, `tsx`, `@types/express`, `eslint`, `@firebase/eslint-plugin-security-rules` present. |
| TypeScript type check | `lint_applet` (`tsc --noEmit`) | **PASS** | Exit code `0`, 0 errors after fixing `server.ts` (`interaction.output_text`) and `WorkspaceConsole.tsx` (`activeTab`). |
| Production build | `compile_applet` (`vite build`) | **PASS** | `Build succeeded - the applet is compiled`. |
| Firestore Rules static lint | `./node_modules/.bin/eslint firestore.rules` | **PASS** | Exit code `0`, 0 errors / 0 warnings (`@firebase/eslint-plugin-security-rules`). |
| Firestore Rules deployment | `deploy_firebase` | **PASS** | `Firestore rules deploy completed` (includes critical `isValidIncoterm()` fix, `isValidSupplierType()`, order deposit upper-bound checks, and blanket PO tranche-step check). |
| Security spec loader check | `bunx tsx firestore.rules.test.ts` (module import check) | **PASS** | Module compiles cleanly; defines **21 scenarios** (12 Dirty Dozen + 9 Extended V4.4). |
| Firebase Emulator live assertions | `firebase emulators:exec` | **NOT RUN** | `JAVA_MISSING`: No Java JRE is installed in this container. Run in CI / local dev machine with JRE 17+. |
| Buyer workflow E2E (browser) | Manual / Playwright | **NOT RUN** | Automated Playwright suite not configured in this container. |
| Supplier workflow E2E (browser) | Manual / Playwright | **NOT RUN** | Automated Playwright suite not configured in this container. |
| Admin permission E2E (browser) | Manual / Playwright | **NOT RUN** | Automated Playwright suite not configured in this container. |
| Mobile responsive audit (browser) | Manual / Lighthouse | **NOT RUN** | Verify manually on `390x844`, `768x1024`, and `1440x900` viewports after deploy. |
| Direct URL & page refresh routing | `vercel.json` + `src/lib/urlRouter.ts` | **CONFIGURED / MANUAL** | SPA fallback rewrites and query deep-linking (`?page=`, `?product=`, `?supplier=`, `?category=`, `?rfq=`, `?tab=`) verified statically; test live on Vercel preview. |
| PWA update & SW bypass check | `vite.config.ts` Workbox config | **CONFIGURED / MANUAL** | Explicit `NetworkOnly` rules configured for `/api/*`, Firestore, and Firebase Auth domains; verify via Chrome DevTools Application tab after deploy. |
| Demo vs Live isolation | `src/lib/env.ts` + UI badges | **CONFIGURED / PASS (static)** | Financial flows (Escrow, Net-30/60, Factoring) locked to Sandbox/Demo mode with explicit `Demo` / `Sandbox` badges; server-side AI endpoint returns `503 AI_NOT_CONFIGURED` cleanly when `GEMINI_API_KEY` is absent. |

---

## Fixes Applied During Final QA

1. **`server.ts` (`@google/genai` v2.4+ Interactions API):** Replaced legacy `interaction.outputs?.find(...)` with `interaction.output_text` so TypeScript compilation and runtime JSON parsing align with `GoogleGenAIInteraction`.
2. **`src/components/WorkspaceConsole.tsx`:** Fixed 4 undefined `tab` references inside `<SmartTradeRoom>` and `<GrowthMonetizationPanel>` props by wiring the actual `activeTab` state.
3. **`firestore.rules`:** Added the missing `isValidIncoterm(term)` helper (previously referenced without definition), added `isValidSupplierType(supType)` (8 supplier types), enforced `depositPaidUsd` / `balancePaidUsd` bounds `0 <= x <= existing().totalUsd`, and constrained non-admin `blanket_orders.releasedShipments` updates to at most `+1` step.

---

## How to Run Remaining Live Checks Locally / in CI

```bash
# 1. Install dependencies from lockfile
bun install --frozen-lockfile

# 2. Type check & build
bunx tsc --noEmit
bun run build

# 3. Lint Firestore security rules
./node_modules/.bin/eslint firestore.rules

# 4. Run live Firebase Emulator security tests (requires JRE 17+ and firebase-tools)
firebase emulators:exec --only firestore "bunx tsx firestore.rules.test.ts"
```
