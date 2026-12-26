# VietSource Global — Canonical 23-Service Configuration Master (SMP14)

Source of truth: [`src/lib/serviceAdapters.ts`](../src/lib/serviceAdapters.ts). Reconciles the earlier 19-service and 21-service inventories into **23 uniquely identified services** with explicit dependencies and server-side commercial locks.

| # | Service ID | Category | Dependencies | Server-Side Lock | Default State |
| --- | --- | --- | --- | --- | --- |
| 1 | `auth` | core | — | — | `not_configured` / Firebase config |
| 2 | `database` | core | — | — | `not_configured` / Firebase config |
| 3 | `file_storage` | core | — | — | `not_configured` |
| 4 | `cdn` | core | — | — | `sandbox_ready` |
| 5 | `domain_dns` | core | `vercel_deployment` | — | `not_configured` |
| 6 | `vercel_deployment` | core | `cdn` | — | `sandbox_ready` |
| 7 | `backup` | core | — | — | `not_configured` |
| 8 | `transactional_email` | pilot | — | — | `not_configured` |
| 9 | `notifications` | pilot | — | — | `sandbox_ready` |
| 10 | `maps` | pilot | — | — | `sandbox_ready` |
| 11 | `search` | pilot | — | — | `sandbox_ready` |
| 12 | `analytics` | pilot | — | — | `not_configured` |
| 13 | `error_monitoring` | pilot | — | — | `not_configured` |
| 14 | `ai` | commercial | — | `AI_ENABLED` | `disabled` |
| 15 | `payments` | commercial | — | `REAL_PAYMENTS_ENABLED` | `sandbox_ready` (`sandbox_disabled`) |
| 16 | `webhooks` | commercial | — | — | `sandbox_ready` |
| 17 | `nexo_erp` | ecosystem | — | `NEXO_ERP_LIVE_ENABLED` | `sandbox_ready` |
| 18 | `nexo_one` | ecosystem | — | `NEXO_ONE_LIVE_ENABLED` | `sandbox_ready` |
| 19 | `vinaoffice` | ecosystem | — | `VINAOFFICE_LIVE_ENABLED` | `sandbox_ready` |
| 20 | `socivi` | ecosystem | — | `SOCIVI_LIVE_ENABLED` | `sandbox_ready` |
| 21 | `bizbox` | ecosystem | `auth`, `database`, `webhooks` | `BIZBOX_LIVE_ENABLED` | `sandbox_ready` |
| 22 | `roar_coffee` | ecosystem | `auth`, `database`, `webhooks` | `ROAR_COFFEE_LIVE_ENABLED` | `sandbox_ready` |
| 23 | `tim_tech_hub` | ecosystem | `auth`, `database`, `error_monitoring`, `webhooks` | `TIM_TECH_HUB_LIVE_ENABLED` | `sandbox_ready` |

All adapters follow the 8-state lifecycle (`not_configured`, `configuration_valid`, `sandbox_ready`, `connection_verified`, `operational`, `degraded`, `disabled`, `blocked`) and redact secrets in audit logs. Env var presence alone never claims `operational` without executing a probe.
