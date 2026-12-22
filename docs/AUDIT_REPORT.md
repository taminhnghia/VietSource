# VietSource Global — Full Source Code Audit Report (V3.5.0 → V4.4.0)

**Date:** 2026-12-21  
**Target Release:** VietSource Global V4.4 – Global Trade Ecosystem  
**Declared Baseline Version:** `v3.5.0`  
**Repository:** `https://github.com/taminhnghia/VietSource`  
**Target Demo Deployment:** `https://vietsource.vercel.app/` (SPA) / AI Studio Express Runtime (`server.ts` on port `3000`)  
**Stack:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Firebase Auth & Firestore (`ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`), Express 4, `@google/genai` (server-side), PWA (`vite-plugin-pwa`).

---

## 1. Executive Summary

VietSource Global V3.5.0 is already a feature-rich B2B + VietExpress B2C export marketplace with 54 UI components, 20 Firestore collection rulesets, 50 seeded Vietnamese enterprises, 134 products, 22 local image assets, 6 trade intelligence hubs, and 8 supplier operations tools.  
This audit identifies **critical security/rules defects**, **architectural bottlenecks**, **data-provenance labeling gaps**, **missing server-side endpoints**, and **missing enterprise capabilities** addressed across V4.0–V4.4.

---

## 2. Critical & High-Severity Findings

### SEC-01 (CRITICAL — Fixed in V4.4): Missing Helper `isValidIncoterm()` in `firestore.rules`
- **Location:** `firestore.rules` lines 532 (`isValidRfqMatch`) and 566 (`isValidReverseAuction`).
- **Issue:** Both validators call `isValidIncoterm(data.incoterm)`, which is **undefined** in `firestore.rules`. Deploying or compiling these rules in Firebase Emulator/Production fails until defined.
- **Remediation:** Add `function isValidIncoterm(term) { return term in ['FOB', 'CIF', 'DDP', 'EXW']; }`.

### SEC-02 (HIGH — Hardened in V4.4): Client-Side Payment & Financial Field Bounds
- **Location:** `firestore.rules` `/orders/{orderId}`, `/credit_lines/{creditId}`, `/invoice_factorings/{factoringId}`.
- **Issue:**
  - Buyer escrow funding transitions (`pending_deposit -> escrow_funded`) allowed updating `depositPaidUsd` and `balancePaidUsd` without checking `depositPaidUsd + balancePaidUsd <= totalUsd` or enforcing `>= 0`.
  - Financial features (Escrow, Net-30/60 Trade Credit, Invoice Factoring) must remain strictly labeled as **Sandbox / Demo Mode** until licensed payment/escrow/KYB providers and server-side checkout endpoints are activated.
- **Remediation:** Tighten numeric consistency checks in `firestore.rules` (`depositPaidUsd`, `balancePaidUsd`, `releasedShipments` increment-by-1 in `/blanket_orders`, stricter `bonded_inventory` check). Add explicit Sandbox labeling across UI & env flags.

### SEC-03 (MEDIUM — Hardened in V4.4): PWA Service Worker Caching Policy
- **Location:** `vite.config.ts` Workbox `runtimeCaching`.
- **Issue:** No explicit `NetworkOnly` rules excluded `/api/*`, `firestore.googleapis.com`, `identitytoolkit.googleapis.com`, or `securetoken.googleapis.com`.
- **Remediation:** Add explicit `NetworkOnly` runtime caching rules for all API, Auth, and Firestore endpoints so private business data is never cached by the service worker.

### SEC-04 (MEDIUM — Documented & Scoped): Missing Production Admin Backend for Privileged Operations
- **Location:** `src/services/tradeService.ts`.
- **Note on Hosting Tier:** On Google-hosted AI Studio Starter Tier projects, IAM-dependent `firebase-admin` Firestore/Auth operations return `PERMISSION_DENIED`. Therefore, V4.4 keeps client Firestore SDK + hardened `firestore.rules` as the persistence path while adding `server.ts` Express routes (`/api/health`, `/api/version`, `/api/ai/sourcing`, `/api/audit/preview`) with strict input validation, rate limiting, and zero exposed API keys.

### SEC-05 (LOW — Verified): No Hardcoded Secrets or Client-Side Gemini Calls
- Verified zero `GEMINI_API_KEY` values in source files. `.env.example` holds placeholder keys only. Server-side AI calls live exclusively in `server.ts` via `@google/genai` (`ai.interactions.create` with `gemini-helium`, `store: false`).

---

## 3. Architectural & Performance Findings

| ID | Area | Finding | V4.4 Action |
|---|---|---|---|
| ARCH-01 | `src/services/tradeService.ts` | 2,977-line monolith covering catalog, suppliers, products, RFQs, orders, inquiries, tours, finance, logistics, compliance. | Split domain wrappers/modules under `src/services/` (`catalogService.ts`, `supplierService.ts`, `orderService.ts`, `rfqService.ts`, `tradeUtils.ts`) while preserving `tradeService.ts` public exports. |
| ARCH-02 | `src/App.tsx` | 1,035 lines managing URL state, sourcing board `localStorage`, workspace loading, and modals. | Extract `src/hooks/useSourcingBoard.ts` and `src/lib/urlRouter.ts` for deep-linking & clean separation. |
| ARCH-03 | `src/components/WorkspaceConsole.tsx` | 3,099 lines housing Buyer, Supplier, and Admin consoles. | Keep stable; mount new modular panels (`SmartTradeRoom.tsx`, `GrowthMonetizationPanel.tsx`) cleanly without risking regressions. |
| ARCH-04 | Environment & Feature Flags | No centralized demo/staging/live detection or feature flag module. | Add `src/lib/env.ts` with validated env settings, environment badge, and sandbox payment guards. |
| ARCH-05 | SPA Deep-Linking & Vercel Config | Missing `vercel.json` for SPA fallback rewrites, security headers, and `/api/*` no-store caching. | Add `vercel.json` + query-param deep-link router (`?page=`, `?product=`, `?supplier=`, `?category=`, `?rfq=`). |
| PERF-01 | Code Splitting & Bundle | `App.tsx` already lazy-loads secondary routes (`RetailMallView`, `SuppliersDirectoryView`, `RfqMarketplaceView`, `WorkspaceConsole`, `WikiGuideView`, `ProductDetailModal`, `BrandKitModal`). | Keep lazy-loading intact; add explicit `NetworkOnly` SW rules and `public/sitemap.xml` + `robots.txt`. |
| PERF-02 | Images | 22 local photo assets in `src/assets/images/` plus `public/` icons/OG thumbnail. `SafeImage` handles fallbacks cleanly. | Preserved; no broken remote image dependencies added. |

---

## 4. Broken Navigation, Duplicates & Missing Translations

- **Broken Navigation:** None fatal in current routes. Previous `SuppliersDirectoryView` hero flex wrapping bug (Turn 1 screenshot) is already resolved (`max-w-3xl` block layout).
- **Duplicate/Overlapping Modules:** `ExportDocsVaultModal` (per-order vault) and `ExportDocsGeneratorHub` (document template generator) serve complementary workflows — kept intact and linked cleanly. `QuickStorefrontStudio` and `SupplierProSuite` are complementary (visual builder vs. ops/CRM suite).
- **Translations:** `vi` and `en` are comprehensive in `src/i18n/translations.ts`, with `zh`, `ja`, `ko` partially filled for core marketplace labels. V4.4 adds a scalable locale registry (`src/i18n/locales.ts`) documenting `vi`, `en` (complete), `zh`, `ja`, `ko` (core complete), and `fr`, `de`, `es` (ready for pack drop-in), plus consistent currency/unit/date/number formatting helpers.

---

## 5. Production Dependencies & Lockfile Hygiene

- **Lockfile:** Project uses `bun.lock` (not `package-lock.json`).
- **Pre-installed Critical Packages:** `react` 19, `vite` 8, `tailwindcss` 4, `firebase` 13.5, `express` 4.21, `@google/genai` 2.4, `vite-plugin-pwa` 2.0, `leaflet` 1.9, `recharts` 3.11, `lucide-react` 0.546, `eslint` 10.17, `@firebase/eslint-plugin-security-rules` 0.0.2, `tsx` 4.21, `typescript` 7.0.
- **Note on Security Tooling:** `java` runtime is not installed in the sandbox container, so local Firebase Firestore Emulator execution is documented as **not executable in this environment** (see `docs/TEST_RESULTS.md`). All rules tests are structured as executable suites ready for CI/local machines with JRE 17+.
