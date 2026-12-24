# Pilot Data Governance & Metric Honesty (`v4.8.0` / `v5.9.0-rc.1`)

## Principles
1. **Never fabricate zeros**: When a metric cannot be retrieved (offline, unauthorized, or missing aggregate query), `actual` is `null`, `availability` is `'unavailable'`, and the UI renders **`Unavailable`** — never `0 / target`.
2. **Never label demo or estimated data as live**: `isLiveSource` is `true` **only** when backed by `'firestore_live'`, `'firestore_aggregate'`, or `'pilot_cohort'`.
3. **Explicit source & freshness metadata**: Every pilot metric card displays its source tag (`Firestore Live`, `Firestore Aggregate`, `Pilot Cohort`, `Sandbox Persisted`, `Demo Seed`, `Estimated`, or `Unavailable`) plus the UTC `lastUpdatedIso` timestamp.
4. **Pilot cohort isolation**: `MarketPilotCenter.tsx` includes an explicit toggle between **All Records** and **Pilot Cohort Only** (`id.startsWith('pilot_')` or `ROAR_COFFEE_PILOT_TEMPLATE.supplierId`).

## Confirmed Fixes vs Baseline (`005a4d85269e993988bc3211f7120eac208989be`)
- Removed hardcoded `serviceProvidersCount: 0` → replaced with live `getCountFromServer(collection(db, 'service_listings'))` (falls back to `Unavailable` on failure).
- Removed hardcoded `sourcingPartnersCount: 0` → replaced with admin-gated `getCountFromServer(collection(db, 'partners'))` (shows `Unavailable` for non-admin callers).
- Replaced hardcoded `isLiveSource: true` → explicit source taxonomy (`PilotMetricSource`).
- Replaced React-only pilot feedback state → Firestore persistence at **`/pilot_feedback/{feedbackId}`** (31st secured collection) with strict lifecycle (`submitted → reviewed → assigned → in_progress → resolved → closed`), reporter/admin tenant isolation, HTTPS-only attachment URLs, bounded `auditHistory`, and `allow delete: if false`.
- Hardened CSV rollback via `canSafelyRollbackBatch()` to reject double rollback or silent overwrite of subsequently edited SKUs.

## ROAR Coffee Pilot Rules
- Status remains `pending_verification` and provenance remains `sandbox`.
- Explicitly blocks unverified assumptions of farm ownership, factory/roastery ownership, export certificates, EUDR dossiers, or regulatory approvals until Admin reviews original authorized documents.
