# Migration & Rollback Guide (`v4.4.0` → `v4.8.0` / `v5.9.0-rc.1`)

## 1. Backward Compatibility
- All newly introduced collections (`trade_rooms`, `service_listings`, `sourcing_requests`, `organizations`, `procurement_requisitions`, `service_orders`, `partners`, `partner_referrals`, `commission_ledger`, `import_batches`) are **additive** — zero destructive changes to existing suppliers, products, RFQs, orders, inquiries, tours, or QC records.
- `ensureTradeRoom()` uses transactional create-if-absent so existing room stages, quote versions, disputes, and participants are never overwritten.

## 2. Deployment Order
1. Deploy `firestore.rules` (30 collections) and verify with `bun run lint:rules`.
2. Run GitHub Actions CI (`bun run typecheck`, `bun run test:unit` [36 tests], `bun run build`, and JDK 25 `bun run test:security` across 43 assertions).
3. Deploy frontend + Vercel Serverless handlers (`api/*.ts`).
4. Smoke test `/api/health`, `/api/version`, `/api/ai/sourcing` (`503 AI_DISABLED_DEMO`), and `/api/nonexistent` (`404 API_NOT_FOUND`).

## 3. Rollback Plan
- **Frontend / API:** Redeploy the previous Git commit (`0b957f699c8d161369233ac001f8ee545db7828c`) on Vercel.
- **Firestore Rules:** Restore prior version via Firebase Console Rules History.
- **Feature Isolation:** Keep `AI_ENABLED="false"` and `VITE_APP_ENV="demo"` (all live financial flags default to `false`).
