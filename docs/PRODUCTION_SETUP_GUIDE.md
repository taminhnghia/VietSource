# VietSource Global — Production Setup Guide (SMP15 · Supabase Standard)

Use the admin-only **Setup Wizard (10 Steps)** inside **Workspace → Admin → Market Pilot Center → Setup Wizard** to save/resume each step below.

**TIM Ecosystem Standard:** GitHub + Vercel + **Supabase Free Tier (`ap-southeast-1` Singapore)**.  
**Legacy Firebase Rollback:** Keep `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` untouched; set `VITE_DATA_PROVIDER="firebase"` to roll back immediately without data loss.

1. **Environment Validation**: Bulk-import [`.env.supabase.vercel.example`](../.env.supabase.vercel.example) into Vercel. Set `VITE_APP_ENV="production"` and `APP_RUNTIME_MODE="production"` only on Production; confirm zero placeholder values and zero `service_role`/`sb_secret_*` keys prefixed with `VITE_`.
2. **Database & Authentication (Supabase Singapore)**: Create a Supabase Free Tier project in `ap-southeast-1`, run `supabase/migrations/20261229000001_vietsource_schema_and_rls.sql` (42 tables, `FORCE ROW LEVEL SECURITY`, 6 atomic RPCs, 3 Storage buckets), enable Google OAuth (PKCE), and add `vietsource.vercel.app` / `vietsource.asia` Redirect URLs. Confirm initial Super Admin is `taminhnghia.com@gmail.com` only.
3. **Storage & Document Security**: Verify buckets `public-catalog` (public read, owner-scoped write), `trade-documents` (private), and `compliance-vault` (private). Keep Supabase `/auth/rest/realtime/storage/v1/*` routes set to `NetworkOnly` in Service Worker config.
4. **Email & Notifications**: Set `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM` and add SPF/DKIM/DMARC DNS records.
5. **Domain & Deployment**: Attach custom domain with TLS and confirm Vercel deploys the exact commit SHA passing CI. Verify `/api/health`, `/api/version`, `/robots.txt`, and `/sitemap.xml` return HTTP 200.
6. **Maps & External Services**: Keep map tile caching bounded (`60` entries / `1 day`) and keep all TIM ecosystem `*_LIVE_ENABLED` flags `false` until signed partner approval.
7. **Payment Sandbox Validation**: Confirm `AI_ENABLED`, `PAYOS_ENABLED`, `REAL_PAYMENTS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, and `REAL_CREDIT_ENABLED` remain `false`; validate escrow strictly in `sandbox_disabled`.
8. **Security & Backup Verification**: Run `tests/supabase/rls-verification.sql` in Supabase SQL Editor, confirm `bun audit --json` is clean (`{}`), secret scan passes, and keep legacy Firebase intact for rollback.
9. **Controlled Pilot Readiness**: Run `20261229000002_seed_demo_only.sql` only on Demo (`app.environment = 'demo'`), keep Production clean, and verify Pilot Feedback triage workflow.
10. **Final Release Approval**: Confirm all CI checks green, verify live `/api/health` reports `dataProvider: "supabase"` and `payosEnabled: false`, and obtain written TIM approval before changing any commercial lock flag.
