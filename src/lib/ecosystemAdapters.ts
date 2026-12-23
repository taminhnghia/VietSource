/**
 * Modular Ecosystem Integration Adapters (Sandbox Mode — V5.5–V5.7)
 * Defines stable API contracts and zero-dependency sandbox implementations for
 * NEXO ERP, NEXO ONE, VinaOffice, SOCIVI, BIZBOX, and ROAR Coffee.
 *
 * SAFETY GUARDRAIL: Live external syncs remain disabled by default. No credentials
 * are stored or exposed in the client bundle.
 */

export type EcosystemAdapterId =
  | 'nexo_erp'
  | 'nexo_one'
  | 'vinaoffice'
  | 'socivi'
  | 'bizbox'
  | 'roar_coffee';

export interface EcosystemSyncResult {
  adapterId: EcosystemAdapterId;
  mode: 'sandbox_disabled';
  accepted: boolean;
  externalRefId: string;
  message: string;
  timestampIso: string;
}

export interface EcosystemAdapter {
  readonly id: EcosystemAdapterId;
  readonly displayName: string;
  readonly scopeSummaryVi: string;
  readonly scopeSummaryEn: string;
  readonly contractVersion: string;
  readonly liveSyncEnabled: false;
  readonly capabilities: string[];
  simulateSync(entityType: string, payloadId: string): EcosystemSyncResult;
}

function makeSandboxAdapter(params: {
  id: EcosystemAdapterId;
  displayName: string;
  scopeSummaryVi: string;
  scopeSummaryEn: string;
  contractVersion: string;
  capabilities: string[];
}): EcosystemAdapter {
  return {
    ...params,
    liveSyncEnabled: false,
    simulateSync(entityType: string, payloadId: string): EcosystemSyncResult {
      const safeRef = `sbx_${params.id}_${entityType}_${payloadId}`
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 96);
      return {
        adapterId: params.id,
        mode: 'sandbox_disabled',
        accepted: true,
        externalRefId: safeRef,
        message: `[Sandbox] Simulated ${entityType} contract payload prepared for ${params.displayName}. No live external call executed.`,
        timestampIso: new Date().toISOString(),
      };
    },
  };
}

export const ECOSYSTEM_ADAPTERS: Record<EcosystemAdapterId, EcosystemAdapter> = {
  nexo_erp: makeSandboxAdapter({
    id: 'nexo_erp',
    displayName: 'NEXO ERP',
    scopeSummaryVi: 'Đồng bộ tổ chức, tồn kho, mua hàng, bán hàng, đơn hàng và tài chính Sandbox.',
    scopeSummaryEn: 'Organization, inventory, purchasing, sales, orders, and sandbox finance contracts.',
    contractVersion: 'v1.0-sandbox',
    capabilities: ['org_sync', 'inventory_snapshot', 'po_export', 'sales_order_sync', 'finance_sandbox'],
  }),
  nexo_one: makeSandboxAdapter({
    id: 'nexo_one',
    displayName: 'NEXO ONE',
    scopeSummaryVi: 'Đăng ký đối tác, ghi nhận nguồn giới thiệu (attribution) và cơ hội thương mại.',
    scopeSummaryEn: 'Partner registration, referral attribution, and commercial opportunity pipeline.',
    contractVersion: 'v1.0-sandbox',
    capabilities: ['partner_register', 'referral_attribution', 'opportunity_handoff'],
  }),
  vinaoffice: makeSandboxAdapter({
    id: 'vinaoffice',
    displayName: 'VinaOffice',
    scopeSummaryVi: 'Tài liệu xuất khẩu, cộng tác nội bộ, giao tiếp và năng suất doanh nghiệp.',
    scopeSummaryEn: 'Trade documents, team collaboration, messaging, and enterprise productivity.',
    contractVersion: 'v1.0-sandbox',
    capabilities: ['doc_workspace', 'contract_review_link', 'team_notification'],
  }),
  socivi: makeSandboxAdapter({
    id: 'socivi',
    displayName: 'SOCIVI',
    scopeSummaryVi: 'Tiếp thị nhà cung cấp, chiến dịch sản phẩm và nội dung mạng xã hội.',
    scopeSummaryEn: 'Supplier marketing, product launch campaigns, and social content publishing.',
    contractVersion: 'v1.0-sandbox',
    capabilities: ['campaign_draft', 'catalog_card_export', 'social_post_queue'],
  }),
  bizbox: makeSandboxAdapter({
    id: 'bizbox',
    displayName: 'BIZBOX',
    scopeSummaryVi: 'Dịch vụ doanh nghiệp, nhà cung cấp B2B nội địa và giới thiệu sàn doanh nghiệp.',
    scopeSummaryEn: 'Business services, corporate suppliers, and enterprise marketplace referrals.',
    contractVersion: 'v1.0-sandbox',
    capabilities: ['service_referral', 'corporate_supplier_bridge', 'b2b_lead_exchange'],
  }),
  roar_coffee: makeSandboxAdapter({
    id: 'roar_coffee',
    displayName: 'ROAR Coffee',
    scopeSummaryVi: 'Nhà cung cấp thí điểm (pilot) và quy trình tìm nguồn ngành cà phê xuất khẩu.',
    scopeSummaryEn: 'Pilot supplier catalog and specialty coffee export sourcing workflow.',
    contractVersion: 'v1.0-sandbox',
    capabilities: ['pilot_coffee_catalog', 'lot_passport_preview', 'sample_request_bridge'],
  }),
};

export function listEcosystemAdapters(): EcosystemAdapter[] {
  return Object.values(ECOSYSTEM_ADAPTERS);
}
