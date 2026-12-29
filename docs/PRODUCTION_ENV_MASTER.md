# VietSource Global — Production Environment Variable Master (SMP14)

Canonical template lives in [`.env.example`](../.env.example). **Never commit real credentials or prefix private secrets with `VITE_`.**

## Server-Side Only Variables
- **Runtime & Domain**: `APP_URL`, `APP_ENV`, `APP_RUNTIME_MODE` (`demo` default; `production` only for clean Prod DB), `PRIMARY_DOMAIN`, `DNS_PROVIDER`
- **AI (Locked Disabled)**: `AI_ENABLED="false"`, `GEMINI_API_KEY`, `AI_MODEL`, `AI_ALLOW_ANONYMOUS="false"`, `AI_REQUIRE_VERIFIED_EMAIL="true"`, `AI_DAILY_LIMIT_PER_USER`
- **Auth Verification**: `FIREBASE_WEB_API_KEY`
- **Email & Storage**: `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `STORAGE_BUCKET`, `STORAGE_MAX_UPLOAD_MB`, `BACKUP_GCS_BUCKET`, `BACKUP_RETENTION_DAYS`
- **Monitoring & Alerts**: `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `WEBHOOK_SLACK_OPS_URL`, `FCM_VAPID_PUBLIC_KEY`
- **Search**: `SEARCH_PROVIDER_URL`, `SEARCH_PROVIDER_API_KEY`
- **Payments & Webhooks (Locked Disabled)**: `PAYMENTS_MODE="sandbox_disabled"`, `PAYMENTS_PROVIDER`, `PAYMENTS_SECRET_KEY`, `PAYMENTS_WEBHOOK_SECRET`, `WEBHOOK_SIGNING_SECRET`, `WEBHOOK_ALLOWED_ORIGINS`
- **Commercial Locks (Authoritative Server-Side, MUST stay `"false"`)**: `REAL_PAYMENTS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, `REAL_CREDIT_ENABLED`
- **TIM Ecosystem Locks (Authoritative Server-Side, MUST stay `"false"`)**: `NEXO_ERP_LIVE_ENABLED`, `NEXO_ONE_LIVE_ENABLED`, `VINAOFFICE_LIVE_ENABLED`, `SOCIVI_LIVE_ENABLED`, `BIZBOX_LIVE_ENABLED`, `ROAR_COFFEE_LIVE_ENABLED`, `TIM_TECH_HUB_LIVE_ENABLED`
- **TIM Ecosystem Endpoints & Keys**: `*_BASE_URL` and `*_API_KEY` for each adapter above

## Client-Side Public Configuration (`VITE_*` — visible in browser bundle)
- `VITE_APP_ENV` and `VITE_FIREBASE_CONFIG_MODE` must both be `production` when using the separate Production Firebase. Apply only to Vercel Production, not Preview.
- Required: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_FIRESTORE_DB_ID` (explicitly `(default)` for TIM's new project).
- Optional public metadata: `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MEASUREMENT_ID`. Configuring a bucket name does not prove Storage is provisioned.
- Keep `FIREBASE_WEB_API_KEY` aligned with the same public Web API key for server token verification; do not confuse it with private Admin SDK credentials.
- Build validation rejects partial/mixed production configurations and refuses the old AIS project. Old demo and emulator paths remain separate. No automatic demo catalog seeding in Production.
- `VITE_GOOGLE_MAPS_API_KEY` (HTTP-referrer restricted), `VITE_ANALYTICS_ID`, `VITE_ANALYTICS_HOST`
- Non-sensitive UI hints: `VITE_FLAG_*` (never authoritative for paid or commercial activation)
