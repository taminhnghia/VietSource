# Ecosystem Integration Architecture (Phase 9)

VietSource Global V4.4 prepares typed, feature-flagged adapter interfaces under `src/integrations/ecosystemAdapters.ts` without assuming external systems already expose compatible APIs.

| System | Purpose | Planned Entities | Feature Flag | Current Mode |
|---|---|---|---|---|
| **NEXO ERP** | Purchase orders, sales orders, inventory & export accounting | `organization`, `product`, `inventory`, `purchase_order`, `sales_order` | `VITE_FLAG_NEXO_ERP` | `mock_adapter` |
| **NEXO ONE** | Unified enterprise operations portal & partner directory | `organization`, `document` | `VITE_FLAG_NEXO_ONE` | `mock_adapter` |
| **VinaOffice** | Internal document routing, C/O approvals & e-signatures | `document`, `purchase_order` | `VITE_FLAG_VINA_OFFICE` | `mock_adapter` |
| **SocialFlow** | Multi-channel catalog publishing & B2B campaign distribution | `product`, `organization` | `VITE_FLAG_SOCIAL_FLOW` | `mock_adapter` |
| **BIZBOX** | Packing lists, B/L sync & fulfillment inventory | `inventory`, `sales_order`, `document` | `VITE_FLAG_BIZBOX` | `mock_adapter` |

## Activation Contract
When partner API contracts are finalized:
1. Implement server-side proxy routes inside `server.ts` (`/api/integrations/<system>/*`) using server-only credentials from `process.env`.
2. Verify webhook signatures with HMAC-SHA256 and enforce idempotency keys per sync batch.
3. Flip the corresponding feature flag per tenant/environment in staging first before live rollout.
