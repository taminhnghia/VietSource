# Backup & Disaster Recovery Guide — VietSource Global (`V5.9`)

## Current Pilot Backup Posture
- **Source Code & Rules**: Version-controlled in `https://github.com/taminhnghia/VietSource` (`main` branch). Every push triggers automated verification.
- **Database (`ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`)**: 32 Firestore collections. On the free Spark tier, automated scheduled GCS exports are **not** active; pilot operators should perform periodic manual JSON exports from **Market Pilot Center → Pilot Feedback (Export JSON)** and Firebase Console exports as needed.
- **Hosting Rollback**: Vercel retains immutable deployment snapshots (instant rollback from dashboard).

## Pre-Commercial Upgrade Requirements (Before Blaze / Live Funds)
1. Upgrade Firebase project to **Blaze** with a hard billing budget alert.
2. Create a private regional GCS backup bucket (versioning enabled, uniform bucket-level access, retention lock).
3. Schedule daily automated Firestore managed exports (`gcloud firestore export gs://<BACKUP_BUCKET>/daily`) and weekly retention snapshots.
4. Test a full restore quarterly into an isolated staging project (`RPO: 24h`, `RTO: 4h` target once automated exports are enabled).
5. Document export/restore access owners (minimum two verified Platform Administrators).
