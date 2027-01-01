# VietSource Global — Production Setup Guide for TIM

**Last Updated:** 2026-12-31  
**Current Release Candidate:** `v4.8.0` / `v5.9.0-rc.1` (SMP16 Hardened)  
**Owner:** TIM (`taminhnghia.com@gmail.com`)  
**Security Rule:** Never paste real API keys, service-account JSONs, webhook secrets, or passwords into Git or chat. Configure secrets strictly inside Vercel Environment Variables, Firebase Console, or GitHub Actions Secrets.

This guide groups all **21 platform services and operational items** into four progressive stages so you never pay for external services before they are actually required. For the consolidated **single one-time setup session** mapped directly to the 19 `src/lib/serviceAdapters.ts` adapters, see [`docs/ONE_TIME_SERVICE_SETUP.md`](ONE_TIME_SERVICE_SETUP.md).

---

## Group A — Stable Demo (Required Now · $0/month Free Tiers)

| # | Service | Plan / Tier | Env Vars / Config | Action Required from TIM |
|---|---------|-------------|-------------------|--------------------------|
| 1 | **GitHub Repository & Actions** | Free | `GITHUB_TOKEN` (automatic) | Push hardening branch, open PR for review, and confirm all CI jobs turn green (`51` Firestore rules + `28` business acceptance + Playwright + Native Node API). |
| 2 | **Vercel Hosting & Serverless API** | Hobby (Free) | Bulk-import [`.env.supabase.vercel.example`](../.env.supabase.vercel.example): `VITE_DATA_PROVIDER="supabase"`, `AI_ENABLED="false"`, `PAYOS_ENABLED="false"` | Confirm production branch is `main`, auto-deploy is active, and verify `GET /api/health` and `GET /api/version` return HTTP `200` (`HEAD` empty body). |
| 3 | **Supabase Auth, PostgreSQL & Storage (Primary)** | Free (`ap-southeast-1` Singapore) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_REGION="ap-southeast-1"` | Run `supabase/migrations/20261229000001_vietsource_schema_and_rls.sql`, enable Google OAuth, and verify `tests/supabase/rls-verification.sql` passes inside `ROLLBACK`. Do **not** run demo seed on Production. |
| 4 | **Legacy Firebase (Rollback Standby)** | Spark (Free) | Database ID: `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692` | Keep intact for zero-data-loss rollback (`VITE_DATA_PROVIDER="firebase"`). Confirm `firestore.rules` recognizes only `taminhnghia.com@gmail.com` as bootstrap admin. |
| 5 | **Super Admin Account** | Included | `taminhnghia.com@gmail.com` (verified) | Keep Google 2FA / passkey enabled on `taminhnghia.com@gmail.com`. Former bootstrap email has no implicit privilege. |
| 6 | **SEO, PWA & Static Assets** | Included | `public/robots.txt`, `public/sitemap.xml`, `manifest.webmanifest`, `sw.js` | Verify custom domain redirects cleanly to HTTPS once attached. |

---

## Group B — Invitation-Only Pilot (Required Before External Pilot Users · $0–Low Cost)

| # | Service | Plan / Tier | Env Vars / Config | Action Required from TIM |
|---|---------|-------------|-------------------|--------------------------|
| 7 | **Custom Domain & DNS** | Domain registrar cost | Apex + `www` → Vercel | Attach primary domain in Vercel, enable HTTPS/HSTS, and add it to Firebase Authorized Domains. |
| 8 | **Transactional Email (RFQ / Invite / Alerts)** | Resend / Postmark Free Tier | `EMAIL_PROVIDER`, `EMAIL_API_KEY` (server-side only), `EMAIL_FROM` | Create verified sender domain (SPF/DKIM/DMARC); keep disabled until provider key is configured. |
| 9 | **Error Monitoring & Uptime Checks** | Sentry Free + Better Stack / UptimeRobot Free | `SENTRY_DSN` (optional) | Monitor `https://vietsource.vercel.app/api/health` every 5 minutes and alert `taminhnghia.com@gmail.com` on non-200 responses. |
| 10 | **Firestore Automated Backups** | GCP Cloud Storage (Blaze pay-as-you-go; pennies/GB) | GCP scheduled export bucket | Upgrade Firebase project to Blaze with a strict monthly budget alert (e.g., $10) and enable daily/weekly Firestore exports to an isolated bucket. |
| 11 | **Pilot Cohort & KYC Registry** | Built-in Firestore (`/pilot_cohorts`) | None | Manually invite and approve each pilot buyer/supplier using written consent. Do not convert demo seed records into real businesses. |
| 12 | **Legal Pack (ToS, Privacy, Sandbox Disclaimer)** | Legal review | Public policy URLs | Publish approved Privacy Policy, Terms of Service, Data Deletion instructions, and Vietnam/cross-border sandbox disclaimer before inviting external companies. |
| 13 | **Real-Device & Accessibility QA** | Manual | None | Test core flows (Login, Enterprise OS, RFQ, Smart Trade Room, Pilot Feedback) on iOS Safari, Android Chrome, and keyboard-only desktop navigation. |

---

## Group C — Commercial Launch (Blocked Until Legal, Compliance & Contracts Are Complete)

| # | Service | Plan / Tier | Env Vars / Config | Action Required from TIM |
|---|---------|-------------|-------------------|--------------------------|
| 14 | **Payment Gateway (Cards / Bank Transfer / VA)** | Commercial contract (e.g., Stripe / VNPay / PayOS) | `PAYMENTS_MODE=live`, provider secret keys + webhook signing secret (server-side only) | Sign merchant agreement, pass KYC/KYB, implement server-side webhook verification and reconciliation tests before enabling `realPaymentsEnabled`. |
| 15 | **Licensed Escrow Custody Partner** | Regulated bank / escrow partner | Partner API credentials (server-side only) | **Never hold customer funds directly.** Obtain written legal sign-off and regulated escrow integration before enabling `realEscrowEnabled`. |
| 16 | **Trade Finance / Invoice Factoring** | Licensed financial institution | Partner API credentials | Complete licensing/partnership agreements before enabling `realFactoringEnabled`. |
| 17 | **Credit Underwriting & KYB/KYC Verification** | Regulated bureau / KYB vendor | Vendor secret key (server-side only) | Obtain legal and compliance approval before enabling `realCreditUnderwritingEnabled`. |
| 18 | **Server-Side Paid AI (Gemini API)** | Pay-as-you-go with hard budget cap | `AI_ENABLED=true`, `GEMINI_API_KEY` (server-side only), `AI_MODEL` (allowlisted), `AI_ALLOW_ANONYMOUS=false` | Set GCP billing alert + hard quota cap, keep auth required, and verify server rate limiting before flipping `AI_ENABLED=true`. |

---

## Group D — Optional Growth & Ecosystem Integrations (Post-Pilot)

| # | Service | Plan / Tier | Env Vars / Config | Action Required from TIM |
|---|---------|-------------|-------------------|--------------------------|
| 19 | **Partner Payouts & Tax Invoicing** | Accounting / payout provider | Payout API secrets (server-side only) | Only enable after commercial contracts, tax withholding rules, and manual finance reconciliation SOP are signed off. |
| 20 | **Logistics / Carrier & Customs Adapters** | Commercial API agreements | Adapter flags (`liveSyncEnabled: true` per adapter) | Keep all adapters on `liveSyncEnabled: false` (sandbox contracts) until signed carrier credentials and webhook HMAC checks are deployed. |
| 21 | **Analytics & Attribution (Privacy-Safe)** | Plausible / PostHog / GA4 (with consent) | `VITE_ANALYTICS_ID` (optional) | Add cookie/consent banner matching target regions (EU GDPR / Vietnam PDPL) before enabling non-essential analytics. |

---

## Quick Verification Checklist After TIM Completes Group A

1. All **4/4** GitHub Actions jobs pass on `main`.
2. `GET https://vietsource.vercel.app/api/health` returns HTTP `200` with:
   - `"version": "4.8.0"`
   - `"aiEnabledFlag": false`
   - `"aiAuthRequired": true`
   - `"paymentsMode": "sandbox_disabled"`
3. `POST https://vietsource.vercel.app/api/ai/sourcing` returns HTTP `503` (`AI_DISABLED_DEMO`).
4. Sign in as `taminhnghia.com@gmail.com` → confirm **Platform Admin CMS** and **Pilot Feedback** load cleanly and show honest `Unavailable` markers for unauthorized/empty metrics.
