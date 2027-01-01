# Admin Operations Guide — VietSource Global (`V5.9`)

## Access & Privilege Model
- **Bootstrapped Super Admin**: `taminhnghia.com@gmail.com` (**verified email required** — enforced server-side in `AuthContext.tsx`, `firestore.rules` `isBootstrappedAdmin()`, and Supabase `public.is_bootstrapped_admin()`).
- **Additional Admins**: Must be explicitly granted by creating `/admins/{uid}` (verified email required). Never allow client self-promotion to `admin`.
- **Workspace Entry**: Visit `/?page=workspace` (enforces `noindex, nofollow`), sign in, and explicitly select the **Admin** tab.

## Routine Pilot Operations
1. **Safety Lock Audit**: Open **Admin → Market Pilot Center → Safety & Flags** and confirm `paymentsMode: "sandbox_disabled"`, `aiEnabledFlag: false`, and `liveSyncEnabled: false`.
2. **Supplier Moderation**: Review `pending_verification` storefronts. Only approve to `verified` after confirming authorized legal/company documentation offline.
3. **Explicit Pilot Cohort Registry**: Record approved pilot participants in `/pilot_cohorts/{cohortEntryId}` with truthful `dataProvenance` (`real_pending` vs `real_verified`). Never infer membership from ID prefixes.
4. **Feedback Triage**: Open **Admin → Market Pilot Center → Pilot Feedback** and advance items cleanly along `submitted → reviewed → assigned → in_progress → resolved → closed` with concise resolution notes.
5. **KPI Accuracy Review**: Remember unavailable or unauthorized metrics display honestly as `Unavailable` (never `0`). Service Providers count distinct organizations; Sourcing Partners count distinct approved records.
6. **Role Revocation & Incident Response**: If access must be revoked, remove `/admins/{uid}` or set organization member status to `revoked` immediately. Follow `docs/INCIDENT_RESPONSE_GUIDE.md` for SEV-1/SEV-2 events.
