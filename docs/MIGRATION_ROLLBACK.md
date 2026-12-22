# Migration & Rollback Guide (V3.5.0 → V4.4.0)

## 1. Data Compatibility
- All V4.4 schema additions (`supplierType` on `/suppliers/{supplierId}`) are **strictly optional** and backward-compatible with V3.5.0 documents.
- Existing 50 suppliers, 134 products, RFQs, orders, inquiries, tours, QC records, and user profiles require **no destructive migration**.

## 2. Deployment Order
1. Deploy updated `firestore.rules` (includes the critical `isValidIncoterm()` bug fix and tightened order/blanket bounds).
2. Run `npx eslint firestore.rules` and `firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"` in CI with JRE 17+.
3. Build and deploy frontend (`vite build`) + Express server (`server.ts`) on port `3000` (or static SPA to Vercel via `vercel.json`).
4. Verify `/api/health` returns `version: "4.4.0"` and `status: "ok"`.

## 3. Rollback Plan
- **Frontend:** Redeploy the previous Git tag/commit (`v3.5.0`) on Vercel / AI Studio; no Firestore data rollback is needed because V4.4 only adds optional fields.
- **Firestore Rules:** Restore previous rules version from Firebase Console Rules History if unexpected client denials occur.
- **Feature Flags:** Set `VITE_FLAG_AI_SOURCING=false` or `VITE_APP_ENV=demo` to immediately isolate experimental modules.
