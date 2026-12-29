# VietSource Global — Production Setup Guide (SMP14)

Use the admin-only **Setup Wizard (10 Steps)** inside **Workspace → Admin → Market Pilot Center → Setup Wizard** to save/resume each step below.

1. **Environment Validation**: Set `APP_RUNTIME_MODE=production` only on Production; confirm zero placeholder values and zero secret values prefixed with `VITE_`.
2. **Database & Authentication**: For production, set `VITE_APP_ENV=production` and `VITE_FIREBASE_CONFIG_MODE=production` with the complete Firebase web app config from the separate production project. TIM's target is `vietsource-production`, database `(default)`. Enable Google Sign-In, add the actual production domains to Firebase Authorized Domains, and publish the reviewed `firestore.rules` only on that project. Never configure production Firebase in Vercel Preview. The old AIS project remains demo-only. Confirm a verified TIM sign-in, admin access, non-admin denial, and persisted data before pilot.
3. **Storage & Document Security**: Configure a dedicated Production storage bucket, validate HTTPS attachment URLs, and keep `firebasestorage.googleapis.com` / `storage.googleapis.com` as `NetworkOnly` in Service Worker config.
4. **Email & Notifications**: Set `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM` and add SPF/DKIM/DMARC DNS records.
5. **Domain & Deployment**: Attach custom domain with TLS and confirm Vercel deploys the exact commit SHA passing **4/4** CI jobs. Verify `/api/health`, `/api/version`, `/robots.txt`, and `/sitemap.xml` return HTTP 200.
6. **Maps & External Services**: Keep map tile caching bounded (`60` entries / `1 day`) and keep all TIM ecosystem `*_LIVE_ENABLED` flags `false` until signed partner approval.
7. **Payment Sandbox Validation**: Confirm `REAL_PAYMENTS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, and `REAL_CREDIT_ENABLED` remain `false`; validate escrow strictly in `sandbox_disabled`.
8. **Security & Backup Verification**: Confirm `bun audit --json` is clean (`{}`), secret scan passes, and schedule periodic Firestore exports to `BACKUP_GCS_BUCKET`.
9. **Controlled Pilot Readiness**: Keep Demo data separated from invited Pilot organizations, run iOS Safari & Android Chrome QA, and verify Pilot Feedback triage workflow.
10. **Final Release Approval**: Confirm 4/4 CI green, record mobile Lighthouse metrics in `docs/PERFORMANCE_REPORT.md`, and obtain written TIM approval before changing any commercial lock flag.
