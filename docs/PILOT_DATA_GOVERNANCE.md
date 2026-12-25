# Pilot Data Governance — VietSource Global (`v4.8.0` / `v5.9.0-rc.1`)

## 1. Explicit Persisted Cohort Registry (`/pilot_cohorts/{cohortEntryId}`)
Prefix-based pilot membership (`id.startsWith('pilot_')`) is completely removed. Real pilot membership requires an explicit admin-managed Firestore document with:
- `id`, `pilotCohortId`, `organizationId`, `participantType`, `invitationStatus`, `approvalStatus`, `joinedAt`, `active`, `dataProvenance`, `verificationStatus`, `authorizedAdminUid`.
- **Rule invariant**: `dataProvenance == 'real_verified'` strictly requires `verificationStatus == 'verified'`. Deletes are blocked (`allow delete: if false`).

## 2. Distinct Organization KPI Aggregation (`src/services/pilotFeedbackService.ts`)
- **Service Providers**: Counts **distinct provider organizations** (`ownerUid`, fallback normalized `providerName`) from bounded `service_listings` query (cap 200 noted transparently).
- **Sourcing Partners**: Counts **distinct approved sourcing partners** (`approvalStatus == 'approved'`). Admin-only; returns `Unavailable` (never `0`) for non-admin sessions.
- **RFQs**: Live `getCountFromServer` for signed-in users; `Unavailable` on error or unauthenticated sessions.
- **Unavailable ≠ 0**: Every metric reports `source`, `availability`, `actual: number | null`, and UTC `lastUpdatedIso`.

## 3. Proposed Invitation-Only Pilot Targets (2027 — TARGETS, NOT ACTUALS)
20 suppliers, 10 manufacturers, 10 buyer organizations, 5 service providers, 5 sourcing partners, 200 authorized real products, 20 RFQs, 10 completed sandbox trade workflows.

## 4. ROAR Coffee Pilot Honesty & Ecosystem Adapters
Optional ROAR Coffee pilot template blocks unverified farm, factory, or export certificate assumptions. Sandbox adapters remain preserved for NEXO ERP, NEXO ONE, VinaOffice, SOCIVI, BIZBOX, and ROAR Coffee (`liveSyncEnabled: false`).

## 5. Persisted Pilot Feedback (`/pilot_feedback/{feedbackId}`)
Reporter/admin-isolated records supporting `submitted → reviewed → assigned → in_progress → resolved → closed`, HTTPS-only `attachmentUrl`, immutable creator/org fields, bounded `auditHistory` (1–20), and blocked deletes.
