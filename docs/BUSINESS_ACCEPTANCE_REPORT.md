# Business Acceptance Report (`v4.8.0` / `v5.9.0-rc.1`)

## Summary
- **Data Persistence & Security Rules**: 32 Firestore collections enforced (`firestore.rules`, `firebase-blueprint.json`).
- **Automated Emulator Suites**:
  - `firestore.rules.test.ts`: **50 executable security scenarios**.
  - `tests/integration/business-acceptance.ts` (`bun run test:acceptance`): **20 persisted business acceptance checks** under isolated Auth + Firestore emulators.
- **Release Gate Status**: **All 50 security + 20 business acceptance checks PASSED in CI run `51811557471` (job `160177525012`).** Release remains held at `v5.9.0-rc.1` solely until `playwright-auth-e2e` turns green after push (see `docs/FINAL_GO_NO_GO.md`).

## 20 Emulator-Backed Business Acceptance Checks (`tests/integration/business-acceptance.ts`)
1. Buyer organization persists and is readable by owner.
2. Cross-tenant supplier cannot read buyer organization.
3. Supplier onboarding record isolated before verification.
4. Admin approves supplier onboarding (`pending_verification` → `verified`).
5. Verified supplier becomes publicly readable.
6. Buyer owner creates procurement requisition inside active org.
7. Cross-tenant supplier blocked from injecting requisition.
8. Smart Trade Room transactional `revisionNumber` increment succeeds.
9. Stale Smart Trade Room `revisionNumber` update rejected (OCC).
10. Service order enforces `financialMode: 'sandbox_disabled'` lock.
11. Partner self-referral blocked.
12. Admin registers explicit persisted `/pilot_cohorts` record.
13. Non-admin staff blocked from reading foreign pilot feedback.
14. Admin transitions pilot feedback (`submitted` → `reviewed`) with audit trail.
15. Non-admin supplier blocked from mutating pilot feedback lifecycle.
16. Invited member self-accepts organization invitation (`invited` → `active`).
17. Authorized supplier records immutable Smart Trade Room quote version with `payloadFingerprint`.
18. Cross-tenant outsider blocked from injecting quote revision into trade room.
19. Org owner creates CSV import audit batch and performs authorized rollback (`committed` → `rolled_back`).
20. Cross-tenant supplier blocked from rolling back foreign CSV import batch.

## Remaining Browser UI Acceptance Note
- Interactive Chromium Google Sign-In click-through across all UI modals/dashboards remains recommended prior to broad commercial launch.
- Real payments, escrow custody, factoring, credit underwriting, and commission payouts remain intentionally disabled.
