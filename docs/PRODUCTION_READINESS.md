# VietSource Global — Production Readiness Backlog (V4.4+)

This document tracks every external commercial, legal, security, and operational requirement before enabling real financial transactions or commercial production launch. **None of these paid services are mandatory for the current Vercel demonstration deployment.**

## 1. Payment, Escrow & Trade Finance
- [ ] Contract with licensed payment gateway (Stripe Connect / Adyen / VNPay / OnePay) with webhook signature verification & idempotency keys.
- [ ] Partner with regulated cross-border Escrow provider (no client-side fund release allowed in production).
- [ ] Integrate trade credit underwriting / invoice factoring partner (API + AML/OFAC screening).
- [ ] Legal review of Terms of Service, Dispute Resolution Policy, and cross-border refund SLA.

## 2. KYC / KYB & Supplier Verification
- [ ] Integrate KYB provider (business registration tax-ID verification in Vietnam, beneficial owner checks).
- [ ] Enforce document verification workflow backed by private object storage (signed short-lived download URLs).
- [ ] Separate `verified` badge from demo/showcase records with periodic re-audit expiration timestamps.

## 3. Logistics, Customs & Trade Intelligence APIs
- [ ] Replace reference container freight rates with live carrier / forwarder APIs (Maersk, Hapag-Lloyd, ONE, Flexport, Freightos).
- [ ] Connect official Vietnam Customs / WTO / WCO tariff feeds for live HS codes and TRQ utilization.
- [ ] Add live vessel AIS / tracking webhook feeds.

## 4. Communications & Notifications
- [ ] Configure transactional email service (Resend / SendGrid / SES) for RFQ alerts, order milestones, and verification emails.
- [ ] Add SMS / Zalo OA / WhatsApp notification gateways with opt-in preferences.

## 5. AI Production Controls
- [ ] Provision production `GEMINI_API_KEY` quota & billing alerts on server environment.
- [ ] Move in-memory rate limiter in `server.ts` to Redis / Upstash for multi-instance horizontal scaling.
- [ ] Add automated prompt-injection guardrails & audit logging for AI sourcing queries.

## 6. Database, Backup, Monitoring & Compliance
- [ ] Enable scheduled Firestore PITR / automated exports to immutable backup bucket.
- [ ] Configure Sentry / Datadog / OpenTelemetry error tracking & uptime alerting on `/api/health`.
- [ ] Execute live Firebase Emulator security test suite (`firestore.rules.test.ts`) in CI with JRE 17+.
- [ ] Complete Vietnam Decree 13/2023/ND-CP & GDPR privacy / data-retention review.
- [ ] Migrate privileged admin/financial writes to Cloud Functions / dedicated trusted backend on Blaze/IAM-enabled GCP project.

## 7. Commercial Agreements & Ecosystem Activation
- [ ] Finalize API contracts, OAuth scopes, and webhook HMAC signing with NEXO ERP, NEXO ONE, VinaOffice, SocialFlow, and BIZBOX.
