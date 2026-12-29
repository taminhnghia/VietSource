# VietSource Global — SMP15 Supabase Standardization & One-Time Setup Report

**Release Standard:** TIM Tech Development Standard V1.0 (`CODE FIRST → SERVICES LAST → ONE-TIME SETUP → GO LIVE`)  
**Report Date:** 2026-12-29  
**Baseline GitHub `main`:** `d10b0e314a48f43796987756c53cc0c1a295e06a` (PR #1 & PR #2 merged; CI `52450109622` & `52450109597` PASS)  
**Draft PR #3:** `dde0fb645d8d88a0988734a2926f2dbc3c90052f` (`tim/vietsource-production-bootstrap-admin`, `draft=true`, `mergeable=true`, CI `52457560731` & `52457560765` PASS)  
**Legacy Firebase DB (Retained Untouched for Rollback):** `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`  
**Target Architecture:** GitHub + Vercel + **Supabase Free Tier (`ap-southeast-1` Singapore)**  
**Target Gate:** `READY FOR OWNER ONE-TIME SETUP` (no merge, no production deploy, no live service change, and no fee incurred before TIM approval)

---

## 1. Completed Supabase Standardization (Real Implementation)
- **PostgreSQL Schema, RLS, RPC & Storage (`supabase/migrations/20261229000001_vietsource_schema_and_rls.sql`)**:
  - **42 tables** (`2` identity + `31` domain + `9` child subcollection tables) matching all 33 top-level collections and 9 subcollections.
  - **`ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY`** enforced on all 42 tables.
  - **Unique initial Super Admin:** `taminhnghia.com@gmail.com` (server-verified email only; self-escalation and mutable `profile.role === 'admin'` strictly blocked).
  - **6 atomic `SECURITY DEFINER` RPCs** (with `SET search_path = public, auth` and least-privilege grants): `create_organization_with_owner`, `accept_org_invite`, `revoke_org_member`, `ensure_trade_room`, `place_reverse_auction_bid`, and `book_lcl_slot`.
  - **3 Storage buckets + policies:** `public-catalog`, `trade-documents`, `compliance-vault`.
- **Environment Separation (`supabase/migrations/20261229000002_seed_demo_only.sql`)**:
  - Demo seed is strictly guarded by `app.environment = 'demo'`; Production starts clean without auto-deleting any legacy data.
- **Dual-Provider Auth & Data Layer (Zero-Data-Loss Firebase Rollback)**:
  - `src/lib/supabaseClientConfig.ts`, `src/lib/supabase.ts`, `src/lib/supabaseDb.ts` (rejects `service_role` / `sb_secret_*` keys in browser bundles; PKCE Google OAuth; `'in'` query operator; Realtime subscriptions).
  - Wired across `AuthContext.tsx`, `tradeService.ts`, `tradeRoomService.ts`, `SmartTradeRoom.tsx`, `enterpriseService.ts`, `partnerService.ts`, `platformOpsService.ts`, `pilotFeedbackService.ts`, and `CsvImportTool.tsx`.
  - Instant rollback: set `VITE_DATA_PROVIDER="firebase"` (guide in `supabase/rollback/20261229_rollback_to_firebase.md`).
- **Setup Wizard, Health Contract, PWA & Bulk Vercel Env**:
  - Updated `src/components/ProductionSetupWizard.tsx`, `src/lib/serviceAdapters.ts`, `src/lib/configContract.ts` (added `PAYOS_ENABLED`, `dataProvider`, `supabaseConfigured`, `supabaseRegion` while keeping `commercialLocks` backward-compatible for PR #2 Native Node smoke tests), `vite.config.ts` (Supabase `NetworkOnly` runtime caching + `vendor-supabase` chunk), `src/lib/sessionCleanup.ts` (`sb-` sign-out cleanup), `.env.example`, and `.env.supabase.vercel.example` (zero secrets, all commercial locks `"false"`).

---

## 2. Actual Local Verification Results (2026-12-29)
- `bun run test:unit`: **80/80 PASS** (`915` assertions across `11` files, `690ms`) — includes new `tests/unit/supabaseMigration.test.ts` (10 tests).
- `bun run lint:rules`: **PASS** (`eslint firestore.rules`).
- `bun run verify:assets`: **PASS** (`35` referenced assets verified in source + `dist/`).
- `node --experimental-strip-types --test tests/native-api/health-version.test.mjs`: **2/2 PASS**.
- `bun run build`: **PASS** (`1.89s`, `vendor-supabase` `219.28 kB` / `56.86 kB` gzip, PWA SW `70` precache entries).
- `bun audit --json`: **`{}`** (`0` vulnerabilities).
- Secret scan across `src/`, `api/`, `supabase/`, `.env.example`, `.env.supabase.vercel.example`: **CLEAN** (zero leaked secrets; only validator string checking `sb_secret_`).

*Honest container limits:* This container has no `.git`, `java`, `chromium`, `psql`, or Supabase CLI. Live PostgreSQL RLS execution (`tests/supabase/rls-verification.sql`), Google OAuth login round-trip, Firebase emulator rules tests, and Playwright E2E must be executed against the Owner's live Supabase project / GitHub Actions.

---

## 3. Minimal Owner One-Time Setup Steps
1. Create a **Supabase Free Tier** project in **Singapore (`ap-southeast-1`)**.
2. In Supabase **SQL Editor**, run:
   - `supabase/migrations/20261229000001_vietsource_schema_and_rls.sql`
   - `supabase/migrations/20261229000002_seed_demo_only.sql` (only on Demo project; skip on clean Production)
   - `tests/supabase/rls-verification.sql` (transactional RLS verification; rolls back automatically)
3. Enable **Google** provider under **Authentication → Providers** and configure Redirect URLs for `https://vietsource.vercel.app`, `https://vietsource.asia`, and preview URLs.
4. Bulk-import `.env.supabase.vercel.example` into Vercel Environment Variables, filling only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable anon key only — never `service_role`). Keep `AI_ENABLED`, `PAYOS_ENABLED`, `REAL_PAYMENTS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, `REAL_CREDIT_ENABLED`, and all `*_LIVE_ENABLED` strictly `"false"`.
5. Keep legacy Firebase DB (`ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`) untouched for instant rollback via `VITE_DATA_PROVIDER="firebase"`.
