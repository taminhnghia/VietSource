# VietSource Global — One-Time External Service Setup Guide (TIM)

**TIM TECH DEVELOPMENT STANDARD V1.0:** Do **NOT** configure these during code development. Complete them in **one single session** after CI turns **4/4 green**.  
**Security Rule:** Store secrets only in Vercel Environment Variables, Firebase Console, or GitHub Actions Secrets — never in Git or chat.

---

## Recommended Configuration Order (One Session)

### Step 1 — Core Free Infrastructure (Verify Once · $0/month)
| # | Service | Official URL | Account / Setup | Env Vars | Verification | Rollback |
|---|---------|--------------|-----------------|----------|--------------|----------|
| 1 | Firebase Auth (Google OAuth) | https://console.firebase.google.com | Confirm `vietsource.vercel.app` (and custom domain) in Authorized Domains; keep email verification enforced | `VITE_FIREBASE_CONFIG_MODE`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MESSAGING_SENDER_ID` | Sign in with `taminhnghia.com@gmail.com` | Remove new domain from allowlist |
| 2 | Cloud Firestore | https://console.firebase.google.com | Confirm new `vietsource-production` DB `(default)` has reviewed `firestore.rules`; do not change the old AIS demo database | `VITE_FIREBASE_FIRESTORE_DB_ID` | Admin CMS & Pilot Feedback read/write | Re-deploy previous rules revision |
| 3 | Vercel CDN & Hosting | https://vercel.com/dashboard | Keep `main` auto-deploy enabled; attach custom domain + HTTPS | `APP_URL`, `APP_ENV=demo` | `GET /api/health` returns HTTP `200` | Promote previous Vercel deployment |
| 4 | Maps (Free Tiles) | https://leafletjs.com | No key required (optional Google Maps only if needed later) | Optional: `VITE_GOOGLE_MAPS_API_KEY` | Industrial clusters map renders | Leave env unset |
| 5 | Built-In Search | Built-in (`src/lib/globalSearch.ts`) | No external service required (optional Meilisearch for future scale) | Optional: `SEARCH_PROVIDER_URL`, `SEARCH_PROVIDER_API_KEY` | Search `"do go"` / `"cofee"` | Leave env unset |

### Step 2 — Pilot Operations Services (Before External Pilot Invitations · $0–Low Cost)
| # | Service | Official URL | Env Vars | Cost Note | Verification | Rollback |
|---|---------|--------------|----------|-----------|--------------|----------|
| 6 | Transactional Email (Resend) | https://resend.com | `EMAIL_PROVIDER=resend`, `EMAIL_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | Free tier up to monthly cap | Send test RFQ invite | Clear `EMAIL_API_KEY` |
| 7 | File Storage (Firebase Storage) | https://console.firebase.google.com | `STORAGE_BUCKET`, `STORAGE_MAX_UPLOAD_MB=10` | Spark/Blaze free allowance | Upload & read sample cert PDF | Set bucket access rules to deny |
| 8 | Firestore Backups (GCS) | https://console.cloud.google.com/storage | `BACKUP_GCS_BUCKET`, `BACKUP_RETENTION_DAYS=30` | Pennies/GB; set $10 budget alert | Run 1 manual export & test restore | Disable schedule |
| 9 | Error Monitoring (Sentry) | https://sentry.io | `SENTRY_DSN`, `SENTRY_ENVIRONMENT=pilot` | Free developer tier | Trigger test non-PII event | Clear `SENTRY_DSN` |
| 10 | Push / Ops Notifications | https://console.firebase.google.com | `FCM_VAPID_PUBLIC_KEY`, `WEBHOOK_SLACK_OPS_URL` | Free | Confirm alert arrives | Clear webhook URL |
| 11 | Privacy Analytics (Plausible) | https://plausible.io | `VITE_ANALYTICS_ID`, `VITE_ANALYTICS_HOST` | Optional / paid after trial | Verify single pageview | Clear `VITE_ANALYTICS_ID` |

### Step 3 — Commercial Services (HOLD Until Contracts & Legal Sign-Off)
| # | Service | Official URL | Env Vars | Lock Flag (keep `false`) | Verification | Rollback |
|---|---------|--------------|----------|--------------------------|--------------|----------|
| 12 | Gemini Paid AI | https://aistudio.google.com | `GEMINI_API_KEY`, `AI_MODEL=gemini-helium`, `AI_DAILY_LIMIT_PER_USER=30` | `AI_ENABLED="false"` | Set budget cap; test authenticated `POST /api/ai/sourcing` | Flip `AI_ENABLED="false"` |
| 13 | Payments & Licensed Escrow | https://stripe.com (or licensed VN gateway) | `PAYMENTS_PROVIDER`, `PAYMENTS_SECRET_KEY`, `PAYMENTS_WEBHOOK_SECRET` | `VITE_FLAG_REAL_PAYMENTS="false"` | Sandbox webhook signature check | Flip `PAYMENTS_MODE="sandbox_disabled"` |
| 14 | Signed Webhooks | Internal / partner portal | `WEBHOOK_SIGNING_SECRET`, `WEBHOOK_ALLOWED_ORIGINS` | Off until partner active | Replay/HMAC check | Rotate/clear secret |

### Step 4 — Ecosystem Partner APIs (Keep Sandbox Until Signed Contracts)
| # | Service | Env Vars | Lock Flag (keep `false`) | Rollback |
|---|---------|----------|--------------------------|----------|
| 15 | NEXO ERP | `NEXO_ERP_BASE_URL`, `NEXO_ERP_API_KEY` | `VITE_FLAG_NEXO_ERP_LIVE="false"` | Flip flag to `false` |
| 16 | NEXO ONE | `NEXO_ONE_BASE_URL`, `NEXO_ONE_API_KEY` | `VITE_FLAG_NEXO_ONE_LIVE="false"` | Flip flag to `false` |
| 17 | VinaOffice | `VINAOFFICE_BASE_URL`, `VINAOFFICE_API_KEY` | `VITE_FLAG_VINA_OFFICE_LIVE="false"` | Flip flag to `false` |
| 18 | SOCIVI | `SOCIVI_BASE_URL`, `SOCIVI_API_KEY` | `VITE_FLAG_SOCIVI_LIVE="false"` | Flip flag to `false` |
| 19 | BIZBOX | `BIZBOX_BASE_URL`, `BIZBOX_API_KEY` | `VITE_FLAG_BIZBOX_LIVE="false"` | Flip flag to `false` |

---

## Mandatory Post-Setup Checks
1. `GET https://vietsource.vercel.app/api/health` → HTTP `200` with expected flags.
2. Confirm no real secret appears in browser DevTools or `dist/`.
3. Record legal pack (ToS, Privacy Policy, Data Deletion, Sandbox Disclaimer) and physical device QA (iOS Safari, Android Chrome, keyboard nav) before opening external pilot invitations.
