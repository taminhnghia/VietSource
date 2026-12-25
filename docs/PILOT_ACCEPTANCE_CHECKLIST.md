# Pilot Acceptance Checklist — VietSource Global (`V5.9`)

## Per-Role Onboarding Readiness Checklists

| Role | Required Onboarding Steps | Gate Status Tracking |
|------|---------------------------|----------------------|
| **Buyer Organization** | Verified Google login → Organization created → Team roles invited/accepted → Requisition & budget policy tested → RFQ issued → Smart Trade Room tested → Feedback submitted | Track via `/pilot_cohorts` + `pilot_feedback` |
| **Manufacturer** | Verified login → Storefront submitted (`pending_verification`) → Real legal/capacity docs provided → Admin verification → Catalog SKUs & MOQ published → Sample/quote workflow tested | Never mark `verified` without real docs |
| **Supplier / Exporter** | Verified login → Company profile complete → Packaging/SKU variants & wholesale pricing entered → CSV import dry-run tested → Quote revision in Smart Trade Room | Explicit provenance tag (`real_pending` / `real_verified`) |
| **Service Provider** | Verified login → Service category listing submitted (QC, logistics, customs, etc.) → Sandbox `service_orders` lifecycle tested (`requested → completed`) | Distinct organization count in Pilot Center |
| **Sourcing Partner** | Verified login → Partner application reviewed by Admin → Anti-self-referral check passed → Sandbox referral tracked (`0–25%` cap, payouts disabled) | Only `approved` partners counted |
| **Platform Administrator** | Verified bootstrapped/granted admin account → Safety locks checked (`paymentsMode: sandbox_disabled`, `AI_ENABLED=false`) → Supplier moderation tested → Feedback triage tested | Weekly review of `/pilot_feedback` & CI status |

## Per-Participant Completion Attributes
Track every invited participant across:
1. Invitation Status (`invited`, `accepted`, `declined`, `expired`)
2. Account Activation (verified email sign-in confirmed)
3. Company Profile Completeness
4. Verification Status (`unverified`, `pending_verification`, `verified`, `rejected`)
5. Product / Service Catalog Completeness
6. Explicit Pilot Cohort Membership (`/pilot_cohorts/{cohortEntryId}`)
7. Training Material Shared (Buyer / Supplier / Admin guide)
8. Feedback & Support Logged
9. Pilot Acceptance Sign-Off (Go / Follow-Up)
