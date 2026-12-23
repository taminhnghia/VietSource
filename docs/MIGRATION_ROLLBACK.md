# Migration & Rollback Guide (`v4.4.0` → `v4.8.0` / `v4.9.0-rc.2`)

## 1. Backward Compatibility
- All newly introduced collections (`trade_rooms`, `service_listings`, `sourcing_requests`, `organizations`, `procurement_requisitions`, `service_orders`, `partners`, `partner_referrals`, `commission_ledger`) are **additive** — zero destructive changes to existing suppliers, products, RFQs, orders, inquiries, tours, or QC records.
- `ensureTradeRoom()` uses transactional create-if-absent so existing room stages, quote versions, disputes, and participants are never overwritten.

## 2. Deployment Order
1. Deploy `firestore.rules` (29 collections) and verify with `bun run lint:rules`.
2. Run GitHub Actions CI (`bun run typecheck`, `bun run test:unit`, `bun run build`, and JDK 25 `bun run test:security` across 38 assertions).
3. Deploy frontend + Vercel Serverless handlers (`api/*.ts`).
4. Smoke test `/api/health`, `/api/version`, `/api/ai/sourcing` (`503 AI_DISABLED_DEMO`), and `/api/nonexistent` (`404 API_NOT_FOUND`).

## 3. Rollback Plan
- **Frontend / API:** Redeploy the previous Git commit (`c5a3beb423ac22d3a526ca2efa6d2111abda58f5`) on Vercel.
- **Firestore Rules:** Restore prior version via Firebase Console Rules History.
- **Feature Isolation:** Keep `AI_ENABLED="false"` and `VITE_APP_ENV="demo"` (all live financial flags default to `false`).
