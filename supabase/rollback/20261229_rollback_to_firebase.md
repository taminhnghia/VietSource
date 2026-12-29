# Rollback Guide — Supabase → Firebase (Zero Data Loss)

Firebase (`ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`) and `firestore.rules` remain completely intact during the SMP15 standardization.

## Instant Rollback Steps (Owner Approved Only)
1. Open **Vercel → Project Settings → Environment Variables**.
2. Set `VITE_DATA_PROVIDER="firebase"` (server + client runtime selector switches back to Firebase Auth + Firestore).
3. Redeploy the latest verified commit.
4. Confirm `/api/health` returns `HTTP 200` and Google Sign-In restores access to the existing Firebase project.

## Safety Rules
- **Never delete** Firebase Firestore data or Supabase PostgreSQL tables during rollback.
- Export any new records written to Supabase before switching back if reconciliation is needed.
- Keep all commercial locks (`AI_ENABLED`, `REAL_PAYMENTS_ENABLED`, `PAYOS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, `REAL_CREDIT_ENABLED`, and all `*_LIVE_ENABLED`) set to `"false"`.
