# VietSource Global — Production Environment Variable Master (SMP16)

Canonical templates: [`.env.example`](../.env.example) and Vercel bulk-import file [`.env.supabase.vercel.example`](../.env.supabase.vercel.example) (explicitly un-ignored in `.gitignore` via `!.env.supabase.vercel.example`). **Never commit real credentials or prefix private secrets (`service_role`, `sb_secret_*`) with `VITE_`.**

## Server-Side Only Variables
- **Runtime & Domain**: `APP_URL`, `APP_ENV`, `APP_RUNTIME_MODE` (`demo` default; `production` only for clean Prod DB), `PRIMARY_DOMAIN`, `DNS_PROVIDER`
- **Supabase Server Config**: `SUPABASE_URL`, `SUPABASE_REGION="ap-southeast-1"`, `SUPABASE_SERVICE_ROLE_KEY` (leave blank until server-side admin scripts are required — NEVER prefix with `VITE_`)
- **AI (Locked Disabled)**: `AI_ENABLED="false"`, `GEMINI_API_KEY`, `AI_MODEL`, `AI_ALLOW_ANONYMOUS="false"`, `AI_REQUIRE_VERIFIED_EMAIL="true"`, `AI_DAILY_LIMIT_PER_USER`
- **Email & Monitoring**: `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `WEBHOOK_SLACK_OPS_URL`, `FCM_VAPID_PUBLIC_KEY`
- **Search**: `SEARCH_PROVIDER_URL`, `SEARCH_PROVIDER_API_KEY`
- **Payments & Webhooks (Locked Disabled)**: `PAYMENTS_MODE="sandbox_disabled"`, `PAYOS_ENABLED="false"`, `PAYMENTS_PROVIDER`, `PAYMENTS_SECRET_KEY`, `PAYMENTS_WEBHOOK_SECRET`, `WEBHOOK_SIGNING_SECRET`, `WEBHOOK_ALLOWED_ORIGINS`
- **Commercial Locks (Authoritative Server-Side, MUST stay `"false"`)**: `AI_ENABLED`, `PAYOS_ENABLED`, `REAL_PAYMENTS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, `REAL_CREDIT_ENABLED`
- **TIM Ecosystem Locks (Authoritative Server-Side, MUST stay `"false"`)**: `NEXO_ERP_LIVE_ENABLED`, `NEXO_ONE_LIVE_ENABLED`, `VINAOFFICE_LIVE_ENABLED`, `SOCIVI_LIVE_ENABLED`, `BIZBOX_LIVE_ENABLED`, `ROAR_COFFEE_LIVE_ENABLED`, `TIM_TECH_HUB_LIVE_ENABLED`
- **TIM Ecosystem Endpoints & Keys**: `*_BASE_URL` and `*_API_KEY` for each adapter above

## Client-Side Public Configuration (`VITE_*` — visible in browser bundle)
- **Active Provider & Environment**: `VITE_DATA_PROVIDER="supabase"` (set `"firebase"` for instant rollback), `VITE_APP_ENV` (`demo` or `production`)
- **Supabase Public Config**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (publishable/anon key ONLY), `VITE_SUPABASE_REGION="ap-southeast-1"`
- **Legacy Firebase Rollback Config (leave blank unless rolling back)**: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_FIRESTORE_DB_ID`
- **Maps & Analytics**: `VITE_GOOGLE_MAPS_API_KEY` (HTTP-referrer restricted), `VITE_ANALYTICS_ID`, `VITE_ANALYTICS_HOST`
- **Non-sensitive UI hints**: `VITE_FLAG_*` (never authoritative for paid or commercial activation)
