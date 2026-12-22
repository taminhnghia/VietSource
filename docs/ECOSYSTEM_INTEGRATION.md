# Ecosystem Integration Guide (V4.8)

All external integrations are currently implemented as **typed mock adapters** (`src/integrations/ecosystemAdapters.ts`) until official partner API contracts, webhooks, and production credentials are provisioned. No live external calls are executed in the Vercel demo build.

| System | Purpose | Supported Entities | Scopes | Retry Policy | Status |
|---|---|---|---|---|---|
| **NEXO ERP** | PO, SO, warehouse inventory, export accounting | `organization`, `product`, `inventory`, `purchase_order`, `sales_order` | `erp:inventory.read`, `erp:orders.write`, `erp:accounting.sync` | 3 retries / 1.5s | Mock Adapter |
| **NEXO ONE** | Commercial partnerships & referral programs | `organization`, `referral`, `document` | `partners:read`, `referrals:write` | 3 retries / 1.2s | Mock Adapter |
| **VinaOffice** | C/O dossiers, contracts, QC approval collaboration | `document`, `purchase_order` | `docs:read`, `docs:approval.create` | 2 retries / 1.0s | Mock Adapter |
| **Socivi** | Social media & B2B marketing automation | `product`, `campaign`, `organization` | `campaigns:write`, `media:publish` | 2 retries / 2.0s | Mock Adapter |
| **BizBox** | Office & business procurement fulfillment | `inventory`, `sales_order`, `document` | `procurement:read`, `orders:create` | 3 retries / 1.5s | Mock Adapter |
| **ROAR Coffee** | Pilot supplier & export business catalog/batch sync | `product`, `inventory`, `sales_order`, `document` | `supplier:catalog.sync`, `supplier:orders.read` | 3 retries / 1.0s | Mock Adapter |

Every simulated sync emits an `idempotencyKey` and records an entry inside `ECOSYSTEM_SYNC_LOGS`.
