# Ecosystem Integration Guide (`v4.8.0` / `v4.9.0-rc.2`)

All 6 ecosystem integrations are implemented as **typed mock adapters** (`src/integrations/ecosystemAdapters.ts`) awaiting official partner API credentials and webhooks. No live external API requests are sent in Demo/Sandbox mode.

| System | Purpose | Supported Entities | Scopes | Retry Policy | Status |
|---|---|---|---|---|---|
| **NEXO ERP** | PO, SO, warehouse inventory, export accounting | `organization`, `product`, `inventory`, `purchase_order`, `sales_order` | `erp:inventory.read`, `erp:orders.write`, `erp:accounting.sync` | 3 retries / 1.5s | Mock Adapter |
| **NEXO ONE** | Commercial partnerships, referrals & partner ledger mapping | `organization`, `referral`, `document` | `partners:read`, `referrals:write` | 3 retries / 1.2s | Mock Adapter |
| **VinaOffice** | C/O dossiers, contracts, QC approval collaboration | `document`, `purchase_order` | `docs:read`, `docs:approval.create` | 2 retries / 1.0s | Mock Adapter |
| **Socivi** | Social media & B2B marketing automation | `product`, `campaign`, `organization` | `campaigns:write`, `media:publish` | 2 retries / 2.0s | Mock Adapter |
| **BizBox** | Office & business procurement fulfillment | `inventory`, `sales_order`, `document` | `procurement:read`, `orders:create` | 3 retries / 1.5s | Mock Adapter |
| **ROAR Coffee (Pilot)** | Pilot supplier & coffee export catalog/batch traceability | `product`, `inventory`, `sales_order`, `document` | `supplier:catalog.sync`, `supplier:orders.read` | 3 retries / 1.0s | Mock Adapter |

Every simulated sync generates an `idempotencyKey` and logs to `ECOSYSTEM_SYNC_LOGS`.
