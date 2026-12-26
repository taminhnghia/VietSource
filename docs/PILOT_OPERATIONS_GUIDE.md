# VietSource Global — Pilot Operations Guide (SMP14)

## Scope & Mode Discipline
- Keep **DEMO** (`APP_RUNTIME_MODE=demo`) strictly separate from **PRODUCTION** (`APP_RUNTIME_MODE=production`). Never auto-seed demonstration transactions into a live Production database.
- Operate invited pilots under **controlled cohort records** (`pilot_cohorts` collection) — never identify pilot participants by string ID prefixes.
- Real payments, escrow custody, factoring, credit underwriting, paid AI, and live external syncs remain **locked disabled** throughout controlled pilot operations.

## Daily Operator Checklist
1. Check `/api/health` returns HTTP 200 with `paymentsMode: "sandbox_disabled"` and `aiEnabledFlag: false`.
2. Review **Workspace → Admin → Market Pilot Center → Pilot Feedback** and advance triage states (`submitted → reviewed → assigned → in_progress → resolved → closed`).
3. Approve only verified supplier onboarding records in **Admin** CMS before exposing them publicly.
4. Verify no unexpected `permission-denied` or HTTP `>= 400` spikes appear in monitoring once configured.
5. Track progress across the **10-step Production Setup Wizard** before recommending Gate D (Pilot Ready) sign-off.
