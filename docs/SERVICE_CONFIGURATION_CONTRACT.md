# VietSource Global — Service Configuration Contract

Canonical reference generated from `src/lib/configContract.ts` and `src/lib/serviceAdapters.ts`.

## Core Contract Rules
1. **No Secrets in Client Code**: Never prefix API keys, signing secrets, or authoritative commercial lock flags with `VITE_`.
2. **Placeholder Rejection**: Empty strings, whitespace, `MY_*`, `YOUR_*`, `CHANGE_ME*`, `TODO*`, `REPLACE_WITH*`, `*PLACEHOLDER*`, and `<...>` are treated as **unconfigured**.
3. **Backward-Compatible Aliases**:
   - `AI_ALLOW_ANONYMOUS` accepts deprecated alias `AI_ALLOW_ANON`.
   - `AI_REQUIRE_VERIFIED_EMAIL` accepts deprecated alias `AI_REQUIRE_EMAIL_VERIFIED`.
   - Active alias usage is surfaced in `/api/health` under `deprecatedAliasesUsed`.
4. **Authoritative Server-Side Commercial Locks** (default `false`, fail-closed):
   - `AI_ENABLED`
   - `REAL_PAYMENTS_ENABLED`
   - `REAL_ESCROW_ENABLED`
   - `REAL_FACTORING_ENABLED`
   - `REAL_CREDIT_ENABLED`
   - `NEXO_ERP_LIVE_ENABLED`
   - `NEXO_ONE_LIVE_ENABLED`
   - `VINAOFFICE_LIVE_ENABLED`
   - `SOCIVI_LIVE_ENABLED`
   - `BIZBOX_LIVE_ENABLED`
5. **8-State Adapter Lifecycle**:
   `not_configured` → `configuration_valid` → `connection_verified` → `operational`, plus `sandbox_ready`, `degraded`, `disabled`, and `blocked`.
   Presence of environment variables alone never promotes a service beyond `configuration_valid`.

## All 19 Registered Services

| Service ID | Category | Required Production Keys | Server-Side Lock Flag | Default State |
| --- | --- | --- | --- | --- |
| `auth` | core | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` | — | `sandbox_ready` |
| `database` | core | `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_FIRESTORE_DB_ID` | — | `sandbox_ready` |
| `cdn` | core | `APP_URL` | — | `sandbox_ready` |
| `maps` | core | *(none — Leaflet free tiles default)* | — | `sandbox_ready` |
| `search` | core | *(none — built-in VI/EN search default)* | — | `sandbox_ready` |
| `transactional_email` | pilot | `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM` | — | `not_configured` |
| `notifications` | pilot | `FCM_VAPID_PUBLIC_KEY` | — | `sandbox_ready` |
| `file_storage` | pilot | `STORAGE_BUCKET` | — | `not_configured` |
| `analytics` | pilot | `VITE_ANALYTICS_ID` | — | `not_configured` |
| `error_monitoring` | pilot | `SENTRY_DSN` | — | `not_configured` |
| `backup` | pilot | `BACKUP_GCS_BUCKET` | — | `not_configured` |
| `ai` | commercial | `GEMINI_API_KEY`, `AI_MODEL` | `AI_ENABLED` | `disabled` |
| `payments` | commercial | `PAYMENTS_PROVIDER`, `PAYMENTS_SECRET_KEY`, `PAYMENTS_WEBHOOK_SECRET` | `REAL_PAYMENTS_ENABLED` | `disabled` |
| `webhooks` | commercial | `WEBHOOK_SIGNING_SECRET` | — | `not_configured` |
| `nexo_erp` | ecosystem | `NEXO_ERP_BASE_URL`, `NEXO_ERP_API_KEY` | `NEXO_ERP_LIVE_ENABLED` | `sandbox_ready` |
| `nexo_one` | ecosystem | `NEXO_ONE_BASE_URL`, `NEXO_ONE_API_KEY` | `NEXO_ONE_LIVE_ENABLED` | `sandbox_ready` |
| `vinaoffice` | ecosystem | `VINAOFFICE_BASE_URL`, `VINAOFFICE_API_KEY` | `VINAOFFICE_LIVE_ENABLED` | `sandbox_ready` |
| `socivi` | ecosystem | `SOCIVI_BASE_URL`, `SOCIVI_API_KEY` | `SOCIVI_LIVE_ENABLED` | `sandbox_ready` |
| `bizbox` | ecosystem | `BIZBOX_BASE_URL`, `BIZBOX_API_KEY` | `BIZBOX_LIVE_ENABLED` | `sandbox_ready` |
