# VietSource Global — One-Time External Service Setup Guide (TIM)

**TIM TECH DEVELOPMENT STANDARD V1.0:** Do **NOT** configure these during code development. Complete them in **one single session** after CI turns **4/4 green**.  
**Security Rule:** Store secrets only in Vercel Environment Variables, Firebase Console, or GitHub Actions Secrets — never in Git or chat.

---

## Recommended Configuration Order (One Session)

### Step 1 — Core Free Infrastructure (Verify Once · $0/month)
| # | Service | Official URL | Account / Setup | Env Vars | Verification | Rollback |
|---|---------|--------------|-----------------|----------|--------------|----------|
| 1 | Supabase Auth + PostgreSQL + Storage (Primary) | https://supabase.com/dashboard | Create Free project in **Singapore (`ap-southeast-1`)**; enable Google OAuth; run `supabase/migrations/20261229000001_vietsource_schema_and_rls.sql`; run `tests/supabase/rls-verification.sql` (wrapped in `ROLLBACK`); **do NOT run** `20261229000002_seed_demo_only.sql` on Production | Bulk-import [`.env.supabase.vercel.example`](../.env.supabase.vercel.example): `VITE_DATA_PROVIDER="supabase"`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_REGION="ap-southeast-1"`, `VITE_APP_ENV` | Sign in with `taminhnghia.com@gmail.com`; verify `rls-verification.sql` passes | Set `VITE_DATA_PROVIDER="firebase"` and redeploy |
| 2 | Legacy Firebase Auth & Firestore (Rollback Standby) | https://console.firebase.google.com | Retain DB `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` untouched with latest `firestore.rules` (`taminhnghia.com@gmail.com` sole bootstrap admin) | Leave `VITE_FIREBASE_*` configured only for rollback | Confirm no demo wipe & `firestore.rules` deployed | Keep intact (`supabase/rollback/20261229_rollback_to_firebase.md`) |
| 3 | Vercel CDN & Hosting | https://vercel.com/dashboard | Import `.env.supabase.vercel.example`; keep all locks `false`; attach custom domain + HTTPS | `APP_URL`, `APP_ENV=demo` (or `production` on clean DB) | `GET /api/health` returns HTTP `200`, `HEAD` returns empty body | Promote previous Vercel deployment |
| 4 | Maps (Free Tiles) | https://leafletjs.com | No key required (optional Google Maps only if needed later) | Optional: `VITE_GOOGLE_MAPS_API_KEY` | Industrial clusters map renders | Leave env unset |
| 5 | Built-In Search | Built-in (`src/lib/globalSearch.ts`) | No external service required (optional Meilisearch for future scale) | Optional: `SEARCH_PROVIDER_URL`, `SEARCH_PROVIDER_API_KEY` | Search `"do go"` / `"cofee"` | Leave env unset |

### Step 2 — Pilot Operations Services (Before External Pilot Invitations · $0–Low Cost)
| # | Service | Official URL | Env Vars | Cost Note | Verification | Rollback |
|---|---------|--------------|----------|-----------|--------------|----------|
| 6 | Transactional Email (Resend) | https://resend.com | `EMAIL_PROVIDER=resend`, `EMAIL_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | Free tier up to monthly cap | Send test RFQ invite | Clear `EMAIL_API_KEY` |
| 7 | File Storage (Supabase Storage) | https://supabase.com/dashboard | Buckets created by migration: `public-catalog`, `trade-documents`, `compliance-vault` | Included in Free tier | Upload & delete sample PDF under `/{auth.uid()}/` | Set bucket policies to deny |
| 8 | Backups (`pg_dump` + Legacy GCS) | Supabase Dashboard / Cloud Storage | `BACKUP_GCS_BUCKET`, `BACKUP_RETENTION_DAYS=30` | Export encrypted `pg_dump` + keep Firebase untouched | Run 1 manual backup & test restore | Disable schedule |
| 9 | Error Monitoring (Sentry) | https://sentry.io | `SENTRY_DSN`, `SENTRY_ENVIRONMENT=pilot` | Free developer tier | Trigger test non-PII event | Clear `SENTRY_DSN` |
| 10 | Push / Ops Notifications | https://console.firebase.google.com | `FCM_VAPID_PUBLIC_KEY`, `WEBHOOK_SLACK_OPS_URL` | Free | Confirm alert arrives | Clear webhook URL |
| 11 | Privacy Analytics (Plausible) | https://plausible.io | `VITE_ANALYTICS_ID`, `VITE_ANALYTICS_HOST` | Optional / paid after trial | Verify single pageview | Clear `VITE_ANALYTICS_ID` |

### Step 3 — Commercial Services (HOLD Until Contracts & Legal Sign-Off)
| # | Service | Official URL | Env Vars | Lock Flag (keep `false`) | Verification | Rollback |
|---|---------|--------------|----------|--------------------------|--------------|----------|
| 12 | Gemini Paid AI | https://aistudio.google.com | `GEMINI_API_KEY`, `AI_MODEL=gemini-helium`, `AI_DAILY_LIMIT_PER_USER=30` | `AI_ENABLED="false"` | Set budget cap; test authenticated `POST /api/ai/sourcing` | Flip `AI_ENABLED="false"` |
| 13 | Payments, PayOS & Licensed Escrow | https://payos.vn / https://stripe.com | `PAYMENTS_PROVIDER`, `PAYMENTS_SECRET_KEY`, `PAYMENTS_WEBHOOK_SECRET` | `PAYOS_ENABLED="false"`, `REAL_PAYMENTS_ENABLED="false"`, `REAL_ESCROW_ENABLED="false"`, `REAL_FACTORING_ENABLED="false"`, `REAL_CREDIT_ENABLED="false"` | Sandbox webhook signature check | Flip `PAYMENTS_MODE="sandbox_disabled"` |
| 14 | Signed Webhooks | Internal / partner portal | `WEBHOOK_SIGNING_SECRET`, `WEBHOOK_ALLOWED_ORIGINS` | Off until partner active | Replay/HMAC check | Rotate/clear secret |

### Step 4 — Ecosystem Partner APIs (Keep Sandbox Until Signed Contracts)
| # | Service | Env Vars | Lock Flag (keep `false`) | Rollback |
|---|---------|----------|--------------------------|----------|
| 15 | NEXO ERP | `NEXO_ERP_BASE_URL`, `NEXO_ERP_API_KEY` | `NEXO_ERP_LIVE_ENABLED="false"` | Flip flag to `false` |
| 16 | NEXO ONE | `NEXO_ONE_BASE_URL`, `NEXO_ONE_API_KEY` | `NEXO_ONE_LIVE_ENABLED="false"` | Flip flag to `false` |
| 17 | VinaOffice | `VINAOFFICE_BASE_URL`, `VINAOFFICE_API_KEY` | `VINAOFFICE_LIVE_ENABLED="false"` | Flip flag to `false` |
| 18 | SOCIVI | `SOCIVI_BASE_URL`, `SOCIVI_API_KEY` | `SOCIVI_LIVE_ENABLED="false"` | Flip flag to `false` |
| 19 | BIZBOX | `BIZBOX_BASE_URL`, `BIZBOX_API_KEY` | `BIZBOX_LIVE_ENABLED="false"` | Flip flag to `false` |

---

## Mandatory Post-Setup Checks
1. `GET https://vietsource.vercel.app/api/health` → HTTP `200` (`"dataProvider": "supabase"`, `"payosEnabled": false`, all `commercialLocks` `false`). `HEAD` returns HTTP `200` with empty body.
2. Confirm no real secret (`service_role`, `sb_secret_*`, `AIza*`) appears in browser DevTools, Git, or `dist/`.
3. Record legal pack (ToS, Privacy Policy, Data Deletion, Sandbox Disclaimer) and physical device QA (iOS Safari, Android Chrome, keyboard nav) before opening external pilot invitations.
