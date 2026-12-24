# Business Acceptance Report (`v4.8.0` / `v5.9.0-rc.1`)

## Summary
- **Data Persistence & Security Rules**: 32 Firestore collections deployed live to `ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`.
- **Automated Integration Script**: `tests/integration/business-acceptance.ts` (`bun run test:acceptance`) runs under Firebase Auth + Firestore emulators in CI (`.github/workflows/security-tests.yml`).
- **Release Gate Status**: **Retains RC1** until CI executes the 50 rules scenarios + 15 business acceptance scenarios + Playwright Chromium E2E and Vercel redeploys working `/api/*` functions.

## Verified Workflow Coverage (15 Emulator Acceptance Checks)
1. Buyer organization persists and is readable by owner.
2. Cross-tenant supplier blocked from reading buyer organization.
3. Supplier onboarding record isolated before admin verification.
4. Admin approves supplier onboarding record (`pending_verification` → `verified`).
5. Verified supplier becomes publicly readable.
6. Buyer owner creates procurement requisition inside active org.
7. Cross-tenant supplier blocked from injecting requisition into foreign org.
8. Smart Trade Room transactional `revisionNumber` increment succeeds.
9. Stale Smart Trade Room `revisionNumber` update rejected (OCC protection).
10. Service order enforces `financialMode: 'sandbox_disabled'` lock.
11. Partner self-referral blocked.
12. Admin creates explicit persisted `/pilot_cohorts` membership record.
13. Non-admin staff blocked from reading private pilot feedback of another user.
14. Admin transitions pilot feedback (`submitted` → `reviewed`) with audit history entry.
15. Non-admin supplier blocked from mutating pilot feedback lifecycle.

## Remaining Browser UI Acceptance Items
- Full authenticated Google Sign-In browser click-through covering all 20 end-to-end UI workflows (including CSV import/rollback UI, multi-quote matrix award UI, delivery/acceptance UI, and supplier evaluation UI) remains recommended for the pilot sign-off session.
- Real payments, escrow custody, invoice factoring, credit underwriting, and commission payouts remain intentionally disabled.
