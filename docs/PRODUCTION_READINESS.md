# Production Readiness Backlog (Commercial Activation)

The current **VietSource Global `v4.8.0` (V4.9.0 RC)** build is engineered to deploy safely on Vercel **without mandatory paid external services**. Before switching `VITE_APP_ENV=live`, complete the following commercial activations:

| Service / Area | Current Demo State | Commercial Requirement |
|---|---|---|
| Payment Gateways & Escrow | Locked (`sandbox_disabled`) | Licensed PSP/Escrow partner contract, webhook signature verification, reconciliation ledger |
| Trade Credit & Factoring | Locked (`sandbox_disabled`) | Regulated financial partner, legal underwriting agreements, KYC/KYB compliance |
| KYC / KYB Verification | Manual Admin Review | Automated business registry / ID verification provider + audit archive |
| AI Production Quotas | Optional `GEMINI_API_KEY` + 50/day cap | Production billing quota, `AI_REQUIRE_AUTH=true`, distributed rate limiter (Redis/Upstash) |
| Live Freight & Customs APIs | Estimated reference datasets | Carrier/forwarder API contracts & licensed HS tariff feeds |
| Email / SMS / Notifications | In-app notifications only | Transactional provider (Resend/Postmark/Twilio) + SPF/DKIM/DMARC |
| Monitoring & Backups | Console logs / Vercel defaults | Sentry/Datadog error tracking + scheduled Firestore exports |
| External Ecosystem APIs | 6 Mock Adapters (`ecosystemAdapters.ts`) | Live API contracts & OAuth/service tokens for NEXO ERP, NEXO ONE, VinaOffice, Socivi, BizBox, ROAR Coffee |
| Security CI Verification | 30-scenario suite + GitHub Actions ready | Execute workflow on GitHub Actions (JRE 17+) & address 3 moderate dev-dependency transitive notices (`glob`/`minimatch`) during next major tool upgrade |
