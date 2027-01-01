# Rollback Guide — Supabase → Firebase (Zero Data Loss)

Firebase (`ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`) and `firestore.rules` remain completely intact during SMP15/SMP16 hardening.

## Pre-Rollback Backup & Export (Mandatory Before Switching)
1. **Export Supabase PostgreSQL** (schema + data, read-only):
   ```bash
   pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges --file="vietsource_supabase_backup_$(date +%Y%m%d_%H%M%S).dump"
   ```
   Store the encrypted archive outside Git (never commit database dumps).
2. **Verify Legacy Firebase Backup** (non-destructive snapshot, requires owner IAM permissions):
   ```bash
   gcloud firestore export "gs://<YOUR_PRIVATE_BACKUP_BUCKET>/vietsource_$(date +%Y%m%d)" --project=<YOUR_FIREBASE_PROJECT_ID> --database="ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692"
   ```
3. **Record delta timestamp**: Note the exact UTC timestamp of cutover/rollback so any Supabase writes created after cutover can be reconciled later.

## Instant Rollback Steps (Owner Approved Only)
1. Open **Vercel → Project Settings → Environment Variables**.
2. Set `VITE_DATA_PROVIDER="firebase"` (server + client runtime selector switches back to Firebase Auth + Firestore).
3. Redeploy the latest verified commit.
4. Confirm `/api/health` returns `HTTP 200` with `"dataProvider": "firebase"` and all commercial locks `false`.
5. Confirm Google Sign-In as `taminhnghia.com@gmail.com` restores Super Admin access to the existing Firebase project.

## Zero-Data-Loss Verification Checklist
- [ ] Encrypted `pg_dump` backup created and checksum verified.
- [ ] `firestore.rules` deployed and verified with `taminhnghia.com@gmail.com` as sole bootstrap admin (`roarcoffee.vn@gmail.com` denied without explicit `/admins` grant).
- [ ] Existing Firestore collections (`users`, `suppliers`, `products`, `orders`, `rfqs`, `organizations`) untouched and readable by authorized roles.
- [ ] No Firebase Firestore data or Supabase PostgreSQL tables deleted during rollback.
- [ ] All commercial locks (`AI_ENABLED`, `REAL_PAYMENTS_ENABLED`, `PAYOS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, `REAL_CREDIT_ENABLED`, and all `*_LIVE_ENABLED`) remain `"false"`.

