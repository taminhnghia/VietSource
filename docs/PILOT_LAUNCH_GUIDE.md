# Pilot Launch Guide — VietSource Global (`V5.9` Invitation-Only Pilot)

## 1. Pilot Scope & Safety Envelope
- **Audience**: Invitation-only onboarding across Buyers, Manufacturers, Suppliers, Service Providers, Sourcing Partners, and Platform Administrators (plus optional **ROAR Coffee** pilot participant using only authorized real company information).
- **Commercial Locks Active**: Real payments, escrow custody, invoice factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), and live external ERP syncs (`liveSyncEnabled: false`) remain **locked disabled**.
- **Data Governance**: All pilot participants are tracked explicitly via persisted `/pilot_cohorts/{cohortEntryId}` records (no ID-prefix inference). Unavailable KPIs display honestly as `Unavailable`.

## 2. Launch Sequence
1. Confirm GitHub Actions shows green status across all jobs (Build/Unit/Assets, Firestore Emulator 51+28, Desktop/Mobile Responsive Matrix, Authenticated Browser E2E, Native Node API).
2. Confirm live Vercel deployment matches the approved `main` commit SHA via `/api/health`, `/api/version`, and GitHub Commit Status.
3. Super Admin (`taminhnghia.com@gmail.com`, verified email) signs in to **Workspace → Admin → Market Pilot Center**, refreshes aggregate metrics, and confirms `Safety & Flags` shows all commercial features locked disabled (`PAYOS_ENABLED=false`, `AI_ENABLED=false`).
4. Invite Cohort Batch 1 (recommended start: 1–3 buyers, 2–5 suppliers/manufacturers including optional ROAR Coffee once authorized data is received, 1 service provider, 1 sourcing partner).
5. Record each approved participant explicitly in `/pilot_cohorts/{cohortEntryId}` with truthful `dataProvenance` (`real_pending` until documents verified; `real_verified` only after KYB/doc verification).
6. Run weekly pilot feedback triage in **Market Pilot Center → Pilot Feedback** (`submitted → reviewed → assigned → in_progress → resolved → closed`).

## 3. Optional ROAR Coffee Pilot Profile Requirements
Before marking ROAR Coffee as verified or publishing commercial claims, collect **authorized real business inputs only**:
- Legal entity name, tax code, business registration document, and authorized contact email.
- Actual coffee product SKUs, packaging sizes, wholesale price ranges, and MOQs.
- Real domestic/export capabilities and sample shipping policy.
- **Strictly Prohibited**: Never invent farms, factory addresses, export volumes, or certifications (e.g., Organic, Rainforest Alliance, ISO, HACCP, C/O) without written evidence.

## 4. Training & Support Cadence
- Provide `docs/BUYER_ONBOARDING_GUIDE.md` and `docs/SUPPLIER_ONBOARDING_GUIDE.md` during invite email.
- Triage `critical` security/access feedback within 4 hours; `high` workflow blockers within 24 hours; `medium/low` UX items weekly.
