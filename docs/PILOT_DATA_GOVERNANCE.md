# Pilot Data Governance — VietSource Global (`v4.8.0` / `v5.9.0-rc.1`)

## 1. Explicit Persisted Cohort Registry (`/pilot_cohorts/{cohortEntryId}`)
Prefix-based pilot membership (`id.startsWith('pilot_')`) has been **completely removed**. Real pilot membership requires an explicit admin-managed Firestore document containing:
- `id`, `pilotCohortId`, `organizationId`
- `participantType`: `supplier | manufacturer | buyer | service_provider | sourcing_partner`
- `invitationStatus`: `invited | accepted | declined | expired`
- `approvalStatus`: `pending | approved | rejected | suspended`
- `joinedAt` (server timestamp), `active` (`boolean`)
- `dataProvenance`: `real_verified | real_pending | pilot_cohort | sandbox | demo`
- `verificationStatus`: `unverified | pending_verification | verified | rejected`
- `authorizedAdminUid`
- **Rule invariant**: `dataProvenance == 'real_verified'` is strictly rejected unless `verificationStatus == 'verified'`. Deletes are blocked (`allow delete: if false`).

## 2. Distinct KPI Aggregation Rules (`src/services/pilotFeedbackService.ts`)
- **Service Providers**: Counts **distinct provider organizations** (`ownerUid`, fallback normalized `providerName`) from bounded `service_listings` query (capped at 200 rows; cap noted transparently).
- **Sourcing Partners**: Counts **distinct approved sourcing partners** (`approvalStatus == 'approved'`). Admin-only; returns `Unavailable` (never `0`) for non-admin sessions.
- **RFQs**: Live Firestore `getCountFromServer` for signed-in users; `Unavailable` on failure or unauthenticated sessions.
- **Unavailable ≠ 0**: Every metric carries explicit `source`, `availability`, `actual: number | null`, and UTC `lastUpdatedIso`.

## 3. ROAR Coffee Pilot Honesty
The optional ROAR Coffee pilot template blocks unverified assumptions (no assumed farm ownership, roasting factory ownership, or export/EUDR certifications). Real verified claims require Admin-approved source documents.

## 4. Persisted Pilot Feedback (`/pilot_feedback/{feedbackId}`)
Reporter/admin-isolated records supporting `submitted → reviewed → assigned → in_progress → resolved → closed`, HTTPS-only `attachmentUrl`, immutable creator/org fields, bounded `auditHistory` (1–20), and blocked deletes.
