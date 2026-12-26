# VietSource Global — Rollback Guide (SMP14)

**Last Verified Baseline Commit:** `861eb58a49a66d8adcf9e3287a02e82110500f9c`

## 1. Application Rollback (Vercel)
1. Open Vercel Dashboard → **VietSource → Deployments**.
2. Locate the last verified healthy deployment matching commit `861eb58a49a66d8adcf9e3287a02e82110500f9c` (or earlier known-good SHA).
3. Select **⋯ → Instant Rollback** (or **Promote to Production**).
4. Confirm `GET /api/health`, `GET /api/version`, and `GET /` return HTTP 200.

## 2. Git Repository Rollback
```bash
git revert <bad-commit-sha>
git push origin main
```
Do **not** force-push or delete production data automatically.

## 3. Firestore Security Rules Rollback
1. Restore the prior `firestore.rules` from the last passing commit:
   ```bash
   git checkout <known-good-sha> -- firestore.rules
   ```
2. Run `bun run lint:rules` to confirm zero syntax/security lint errors.
3. Redeploy rules in Firebase Console (or via Firebase CLI / platform deploy action).

## 4. Emergency Commercial Lockout
If any commercial flag or live adapter is enabled unexpectedly, immediately set `AI_ENABLED`, `REAL_*_ENABLED`, and all `*_LIVE_ENABLED` flags back to `"false"` in Vercel Environment Variables and trigger a redeploy.
