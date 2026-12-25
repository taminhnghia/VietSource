# Commercial Activation Plan — VietSource Global (`V5.9 → Commercial`)

All commercial, financial, paid AI, and live external ERP integrations are **LOCKED DISABLED** during the `V5.9` invitation-only pilot. No module below may be turned on without satisfying every activation gate.

| Capability | Current Pilot State | Mandatory Pre-Activation Gates |
|------------|---------------------|--------------------------------|
| **Live Payments & Escrow Custody** | `sandbox_disabled` | Legal opinion, licensed payment/escrow partner contract, KYB/AML/KYC workflow, PCI DSS review, dispute SLA, Blaze backups, webhook HMAC + idempotency tests |
| **Invoice Factoring & Trade Credit** | `sandbox_disabled` | Regulated lender partnership, underwriting rules, credit bureau integration, written risk policy |
| **Commission Payouts** | `sandbox_disabled` (0–25% cap simulator only) | Tax withholding rules, invoice generation, verified partner KYB & bank account verification |
| **Paid AI Sourcing (`@google/genai`)** | `AI_ENABLED=false` (`503 AI_DISABLED_DEMO`) | Monthly spend cap & alerts, distributed quota store (Redis/Upstash or Firestore counter), verified-user auth enforcement, privacy notice update |
| **Live Ecosystem Syncs (NEXO ERP, NEXO ONE, VinaOffice, SOCIVI, BIZBOX)** | `liveSyncEnabled: false` | Signed API agreement per partner, scoped server-only tokens, sandbox UAT sign-off, webhook replay protection, monitoring alerts |
| **Custom Domain & Commercial Hosting** | `vietsource.vercel.app` (Hobby/pilot) | Upgrade Vercel to Pro before commercial SLA traffic, configure DNS/TLS, DMARC/SPF/DKIM email auth |

## Sign-Off Order
1. Technical & CI Gate (4/4 green jobs + live deployment match)
2. Security & Privacy Gate (external rules review + Decree 13/2023/ND-CP compliance)
3. Legal & Commercial Gate (Terms of Service, B2B disclaimer, partner agreements)
4. Written Owner Authorization (TIM) per individual capability flag
