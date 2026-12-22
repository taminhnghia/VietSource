/**
 * Ecosystem Integration Adapter Contracts (Phase 9)
 * Ready for future API activation when partner contracts & credentials exist:
 * - NEXO ERP
 * - NEXO ONE
 * - VinaOffice
 * - SocialFlow
 * - BIZBOX
 */

export type EcosystemSystemId =
  | 'nexo_erp'
  | 'nexo_one'
  | 'vina_office'
  | 'social_flow'
  | 'bizbox';

export type SyncEntityType =
  | 'organization'
  | 'product'
  | 'inventory'
  | 'purchase_order'
  | 'sales_order'
  | 'document';

export interface EcosystemAdapterConfig {
  id: EcosystemSystemId;
  name: string;
  descriptionVi: string;
  descriptionEn: string;
  supportedEntities: SyncEntityType[];
  featureFlagEnv: string;
  mode: 'mock_adapter';
  status: 'contract_ready';
}

export interface SyncResult {
  systemId: EcosystemSystemId;
  entity: SyncEntityType;
  mode: 'mock_adapter';
  syncedCount: number;
  message: string;
  timestamp: string;
}

export interface EcosystemAdapter {
  config: EcosystemAdapterConfig;
  testConnection: () => Promise<{ ok: boolean; mode: 'mock_adapter'; detail: string }>;
  syncEntity: (entity: SyncEntityType, payloadCount: number) => Promise<SyncResult>;
}

const ADAPTER_CONFIGS: EcosystemAdapterConfig[] = [
  {
    id: 'nexo_erp',
    name: 'NEXO ERP',
    descriptionVi: 'Đồng bộ đơn mua hàng (PO), đơn bán (SO), tồn kho và hạch toán xuất khẩu.',
    descriptionEn: 'Syncs PO, SO, warehouse inventory, and export accounting records.',
    supportedEntities: ['organization', 'product', 'inventory', 'purchase_order', 'sales_order'],
    featureFlagEnv: 'VITE_FLAG_NEXO_ERP',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
  {
    id: 'nexo_one',
    name: 'NEXO ONE',
    descriptionVi: 'Kết nối quản trị vận hành tập trung và danh bạ đối tác doanh nghiệp.',
    descriptionEn: 'Connects unified operations portal and enterprise partner directories.',
    supportedEntities: ['organization', 'document'],
    featureFlagEnv: 'VITE_FLAG_NEXO_ONE',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
  {
    id: 'vina_office',
    name: 'VinaOffice',
    descriptionVi: 'Luân chuyển hồ sơ C/O, hợp đồng, biên bản kiểm định và trình ký nội bộ.',
    descriptionEn: 'Routes C/O dossiers, contracts, QC reports, and internal approval workflows.',
    supportedEntities: ['document', 'purchase_order'],
    featureFlagEnv: 'VITE_FLAG_VINA_OFFICE',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
  {
    id: 'social_flow',
    name: 'SocialFlow',
    descriptionVi: 'Xuất bản danh mục sản phẩm nổi bật & chiến dịch chào hàng B2B đa kênh.',
    descriptionEn: 'Publishes featured SKUs and B2B export campaigns across social channels.',
    supportedEntities: ['product', 'organization'],
    featureFlagEnv: 'VITE_FLAG_SOCIAL_FLOW',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
  {
    id: 'bizbox',
    name: 'BIZBOX',
    descriptionVi: 'Tự động hóa chứng từ đóng gói, vận đơn và đồng bộ kho fulfillment.',
    descriptionEn: 'Automates packing lists, bills of lading, and fulfillment warehouse sync.',
    supportedEntities: ['inventory', 'sales_order', 'document'],
    featureFlagEnv: 'VITE_FLAG_BIZBOX',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
];

export const ECOSYSTEM_ADAPTERS: EcosystemAdapter[] = ADAPTER_CONFIGS.map((config) => ({
  config,
  async testConnection() {
    return {
      ok: true,
      mode: 'mock_adapter',
      detail: `${config.name} adapter contract validated (sandbox mock — no external API called).`,
    };
  },
  async syncEntity(entity: SyncEntityType, payloadCount: number): Promise<SyncResult> {
    return {
      systemId: config.id,
      entity,
      mode: 'mock_adapter',
      syncedCount: payloadCount,
      message: `Simulated ${payloadCount} ${entity} record(s) queued for ${config.name}. Activate real API credentials in production.`,
      timestamp: new Date().toISOString(),
    };
  },
}));
