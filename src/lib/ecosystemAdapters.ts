/**
 * Canonical Ecosystem Integration Adapters (Single Source of Truth — V5.9 RC1)
 * Defines stable API contracts, retry policies, permission scopes, health checks,
 * event audit history, and zero-dependency Sandbox implementations for:
 * NEXO ERP, NEXO ONE, VinaOffice, SOCIVI, BIZBOX, and ROAR Coffee (Pilot).
 *
 * SAFETY GUARDRAIL: All live external syncs remain strictly disabled
 * (`liveSyncEnabled: false`). Zero credentials are stored or exposed in client code.
 */

export type EcosystemAdapterId =
  | 'nexo_erp'
  | 'nexo_one'
  | 'vinaoffice'
  | 'socivi'
  | 'bizbox'
  | 'roar_coffee';

export type SyncEntityType =
  | 'organization'
  | 'product'
  | 'inventory'
  | 'purchase_order'
  | 'sales_order'
  | 'document'
  | 'referral'
  | 'campaign';

export interface EcosystemRetryPolicy {
  maxRetries: number;
  backoffMs: number;
}

export interface EcosystemHealthResult {
  adapterId: EcosystemAdapterId;
  ok: true;
  mode: 'sandbox_disabled';
  liveSyncEnabled: false;
  latencyMs: number;
  detail: string;
  checkedAtIso: string;
}

export interface EcosystemSyncResult {
  idempotencyKey: string;
  adapterId: EcosystemAdapterId;
  entityType: string;
  mode: 'sandbox_disabled';
  accepted: boolean;
  externalRefId: string;
  message: string;
  timestampIso: string;
  replayed?: boolean;
}

export interface EcosystemAdapter {
  readonly id: EcosystemAdapterId;
  readonly displayName: string;
  readonly scopeSummaryVi: string;
  readonly scopeSummaryEn: string;
  readonly contractVersion: string;
  readonly liveSyncEnabled: false;
  readonly isPilotSupplier?: boolean;
  readonly featureFlagEnv: string;
  readonly capabilities: string[];
  readonly supportedEntities: SyncEntityType[];
  readonly permissionScopes: string[];
  readonly retryPolicy: EcosystemRetryPolicy;
  checkHealth(): EcosystemHealthResult;
  simulateSync(
    entityType: string,
    payloadId: string,
    idempotencyKey?: string,
  ): EcosystemSyncResult;
}

const syncAuditHistory: EcosystemSyncResult[] = [];
const idempotencyCache = new Map<string, EcosystemSyncResult>();

export function getEcosystemSyncHistory(): EcosystemSyncResult[] {
  return [...syncAuditHistory];
}

export function clearEcosystemSyncHistory(): void {
  syncAuditHistory.length = 0;
  idempotencyCache.clear();
}

function makeSandboxAdapter(params: {
  id: EcosystemAdapterId;
  displayName: string;
  scopeSummaryVi: string;
  scopeSummaryEn: string;
  contractVersion: string;
  featureFlagEnv: string;
  isPilotSupplier?: boolean;
  capabilities: string[];
  supportedEntities: SyncEntityType[];
  permissionScopes: string[];
  retryPolicy: EcosystemRetryPolicy;
}): EcosystemAdapter {
  return {
    ...params,
    liveSyncEnabled: false,
    checkHealth(): EcosystemHealthResult {
      return {
        adapterId: params.id,
        ok: true,
        mode: 'sandbox_disabled',
        liveSyncEnabled: false,
        latencyMs: 0,
        detail: `${params.displayName} (${params.contractVersion}) contract ready — external credentials not configured (sandbox mode).`,
        checkedAtIso: new Date().toISOString(),
      };
    },
    simulateSync(
      entityType: string,
      payloadId: string,
      idempotencyKey?: string,
    ): EcosystemSyncResult {
      const safeEntity = entityType.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32) || 'record';
      const safePayload = payloadId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'item';
      const key =
        idempotencyKey?.trim().slice(0, 96) ||
        `${params.id}_${safeEntity}_${safePayload}`;

      const existing = idempotencyCache.get(key);
      if (existing) {
        return { ...existing, replayed: true };
      }

      const safeRef = `sbx_${params.id}_${safeEntity}_${safePayload}`.slice(0, 96);
      const result: EcosystemSyncResult = {
        idempotencyKey: key,
        adapterId: params.id,
        entityType: safeEntity,
        mode: 'sandbox_disabled',
        accepted: true,
        externalRefId: safeRef,
        message: `[Sandbox] Simulated ${safeEntity} contract payload prepared for ${params.displayName}. No live external call executed.`,
        timestampIso: new Date().toISOString(),
      };
      idempotencyCache.set(key, result);
      syncAuditHistory.unshift(result);
      if (syncAuditHistory.length > 40) syncAuditHistory.pop();
      return result;
    },
  };
}

export const ECOSYSTEM_ADAPTERS: Record<EcosystemAdapterId, EcosystemAdapter> = {
  nexo_erp: makeSandboxAdapter({
    id: 'nexo_erp',
    displayName: 'NEXO ERP',
    scopeSummaryVi: 'Đồng bộ tổ chức, tồn kho, mua hàng, bán hàng, đơn hàng và tài chính Sandbox.',
    scopeSummaryEn: 'Organization, inventory, purchasing, sales, orders, and sandbox finance contracts.',
    contractVersion: 'v1.1-sandbox',
    featureFlagEnv: 'VITE_FLAG_NEXO_ERP',
    capabilities: ['org_sync', 'inventory_snapshot', 'po_export', 'sales_order_sync', 'finance_sandbox'],
    supportedEntities: ['organization', 'product', 'inventory', 'purchase_order', 'sales_order'],
    permissionScopes: ['erp:inventory.read', 'erp:orders.write', 'erp:accounting.sync'],
    retryPolicy: { maxRetries: 3, backoffMs: 1500 },
  }),
  nexo_one: makeSandboxAdapter({
    id: 'nexo_one',
    displayName: 'NEXO ONE',
    scopeSummaryVi: 'Đăng ký đối tác, ghi nhận nguồn giới thiệu (attribution) và cơ hội thương mại.',
    scopeSummaryEn: 'Partner registration, referral attribution, and commercial opportunity pipeline.',
    contractVersion: 'v1.1-sandbox',
    featureFlagEnv: 'VITE_FLAG_NEXO_ONE',
    capabilities: ['partner_register', 'referral_attribution', 'opportunity_handoff'],
    supportedEntities: ['organization', 'referral', 'document'],
    permissionScopes: ['partners:read', 'referrals:write'],
    retryPolicy: { maxRetries: 3, backoffMs: 1200 },
  }),
  vinaoffice: makeSandboxAdapter({
    id: 'vinaoffice',
    displayName: 'VinaOffice',
    scopeSummaryVi: 'Tài liệu xuất khẩu, cộng tác nội bộ, giao tiếp và năng suất doanh nghiệp.',
    scopeSummaryEn: 'Trade documents, team collaboration, messaging, and enterprise productivity.',
    contractVersion: 'v1.1-sandbox',
    featureFlagEnv: 'VITE_FLAG_VINA_OFFICE',
    capabilities: ['doc_workspace', 'contract_review_link', 'team_notification'],
    supportedEntities: ['document', 'purchase_order'],
    permissionScopes: ['docs:read', 'docs:approval.create'],
    retryPolicy: { maxRetries: 2, backoffMs: 1000 },
  }),
  socivi: makeSandboxAdapter({
    id: 'socivi',
    displayName: 'SOCIVI',
    scopeSummaryVi: 'Tiếp thị nhà cung cấp, chiến dịch sản phẩm và nội dung mạng xã hội.',
    scopeSummaryEn: 'Supplier marketing, product launch campaigns, and social content publishing.',
    contractVersion: 'v1.1-sandbox',
    featureFlagEnv: 'VITE_FLAG_SOCIVI',
    capabilities: ['campaign_draft', 'catalog_card_export', 'social_post_queue'],
    supportedEntities: ['product', 'campaign', 'organization'],
    permissionScopes: ['campaigns:write', 'media:publish'],
    retryPolicy: { maxRetries: 2, backoffMs: 2000 },
  }),
  bizbox: makeSandboxAdapter({
    id: 'bizbox',
    displayName: 'BIZBOX',
    scopeSummaryVi: 'Dịch vụ doanh nghiệp, nhà cung cấp B2B nội địa và giới thiệu sàn doanh nghiệp.',
    scopeSummaryEn: 'Business services, corporate suppliers, and enterprise marketplace referrals.',
    contractVersion: 'v1.1-sandbox',
    featureFlagEnv: 'VITE_FLAG_BIZBOX',
    capabilities: ['service_referral', 'corporate_supplier_bridge', 'b2b_lead_exchange'],
    supportedEntities: ['inventory', 'sales_order', 'document'],
    permissionScopes: ['procurement:read', 'orders:create'],
    retryPolicy: { maxRetries: 3, backoffMs: 1500 },
  }),
  roar_coffee: makeSandboxAdapter({
    id: 'roar_coffee',
    displayName: 'ROAR Coffee',
    scopeSummaryVi: 'Nhà cung cấp thí điểm (pilot) và quy trình tìm nguồn ngành cà phê xuất khẩu.',
    scopeSummaryEn: 'Pilot supplier catalog and specialty coffee export sourcing workflow.',
    contractVersion: 'v1.1-sandbox',
    featureFlagEnv: 'VITE_FLAG_ROAR_COFFEE',
    isPilotSupplier: true,
    capabilities: ['pilot_coffee_catalog', 'lot_passport_preview', 'sample_request_bridge'],
    supportedEntities: ['product', 'inventory', 'sales_order', 'document'],
    permissionScopes: ['supplier:catalog.sync', 'supplier:orders.read'],
    retryPolicy: { maxRetries: 3, backoffMs: 1000 },
  }),
};

export function listEcosystemAdapters(): EcosystemAdapter[] {
  return Object.values(ECOSYSTEM_ADAPTERS);
}
