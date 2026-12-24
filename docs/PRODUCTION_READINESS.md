# Production Readiness Backlog & Commercial Activation Gates

Current build: **`v4.8.0` (`v5.9.0-rc.1`)** — safe for Vercel demo without mandatory paid external services.

## Mandatory Release Gates Before Declaring V5.9 Pilot Ready
1. Sync latest workspace changes to GitHub (`taminhnghia/VietSource`).
2. Confirm GitHub Actions **JDK 25 / Node 22 / `firebase-tools@16.0.1`** job passes all **46/46** Firestore Emulator assertions.
3. Confirm GitHub Actions **`playwright-e2e`** job passes `bun run test:e2e` across 6 routes and 5 responsive viewports (360px, 390px, 768px, 1024px, 1440px) with zero unexpected HTTP >=400 resource errors.
4. Confirm live smoke probe on `https://vietsource.vercel.app/` (`GET /api/health`, `GET /api/version`, `POST /api/ai/sourcing` returning JSON `503 AI_DISABLED_DEMO`, `GET /favicon.ico`, `GET /robots.txt`, `GET /sitemap.xml`).

## Disabled / Sandbox-Only Commercial Services
| Service / Area | Current Demo State | Commercial Activation Requirement |
|---|---|---|
| Real Payments & Escrow | Disabled (`sandbox_disabled`) | Licensed PSP/Escrow contract, webhook HMAC verification, reconciliation ledger |
| Trade Credit & Factoring | Disabled (`sandbox_disabled`) | Regulated financial partner, legal underwriting, KYB/KYC |
| Automated Commission Payouts | Disabled (`payoutMode: sandbox_disabled`) | Tax/compliance KYC, bank payout rails, dispute SLA |
| Paid AI Services | Disabled (`AI_ENABLED=false`) | Opt-in billing budget, `AI_ENABLED=true`, `AI_REQUIRE_VERIFIED_EMAIL=true`, distributed Redis/Upstash `QuotaStore` |
| Paid Third-Party APIs & Logistics | Reference / Estimated data | Carrier/customs contracts, licensed HS tariff feeds |
| Automated Legal / Compliance Approvals | Manual Admin Review only | Qualified compliance partner & immutable audit retention |
| External Ecosystem Sync (6 systems) | Mock Adapters | Official OAuth/service tokens for NEXO ERP, NEXO ONE, VinaOffice, Socivi, BizBox, ROAR Coffee |
| Transactional Email / SMS | In-app notices only | Provider (Resend/Postmark/Twilio) + SPF/DKIM/DMARC |
| Monitoring & Backups | Console / platform logs | Error tracking (Sentry/Datadog) + scheduled Firestore backups |
