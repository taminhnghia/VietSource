/**
 * Ecosystem Integration Adapter Contracts (Phase 6 — V4.8)
 * Prepared mock adapters awaiting official external API contracts & credentials:
 * - NEXO ERP
 * - NEXO ONE
 * - VinaOffice
 * - Socivi (Social & Marketing Automation)
 * - BizBox
 * - ROAR Coffee (Pilot Supplier & Export Business)
 */

export type EcosystemSystemId =
  | 'nexo_erp'
  | 'nexo_one'
  | 'vina_office'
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

export interface EcosystemAdapterConfig {
  id: EcosystemSystemId;
  name: string;
  descriptionVi: string;
  descriptionEn: string;
  supportedEntities: SyncEntityType[];
  permissionScopes: string[];
  retryPolicy: { maxRetries: number; backoffMs: number };
  featureFlagEnv: string;
  mode: 'mock_adapter';
  status: 'contract_ready';
}

export interface SyncLogEntry {
  idempotencyKey: string;
  systemId: EcosystemSystemId;
  entity: SyncEntityType;
  mode: 'mock_adapter';
  syncedCount: number;
  status: 'simulated_ok';
  message: string;
  timestamp: string;
}

export interface EcosystemAdapter {
  config: EcosystemAdapterConfig;
  testConnection: () => Promise<{ ok: boolean; mode: 'mock_adapter'; detail: string }>;
  syncEntity: (
    entity: SyncEntityType,
    payloadCount: number,
    idempotencyKey?: string,
  ) => Promise<SyncLogEntry>;
}

const ADAPTER_CONFIGS: EcosystemAdapterConfig[] = [
  {
    id: 'nexo_erp',
    name: 'NEXO ERP',
    descriptionVi: 'Đồng bộ đơn mua hàng (PO), đơn bán (SO), tồn kho và hạch toán kế toán xuất khẩu.',
    descriptionEn: 'Syncs PO, SO, inventory, and export accounting records.',
    supportedEntities: ['organization', 'product', 'inventory', 'purchase_order', 'sales_order'],
    permissionScopes: ['erp:inventory.read', 'erp:orders.write', 'erp:accounting.sync'],
    retryPolicy: { maxRetries: 3, backoffMs: 1500 },
    featureFlagEnv: 'VITE_FLAG_NEXO_ERP',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
  {
    id: 'nexo_one',
    name: 'NEXO ONE',
    descriptionVi: 'Quản trị đối tác thương mại, chương trình giới thiệu và doanh thu hoa hồng.',
    descriptionEn: 'Commercial partnerships, referral programs, and partner directories.',
    supportedEntities: ['organization', 'referral', 'document'],
    permissionScopes: ['partners:read', 'referrals:write'],
    retryPolicy: { maxRetries: 3, backoffMs: 1200 },
    featureFlagEnv: 'VITE_FLAG_NEXO_ONE',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
  {
    id: 'vina_office',
    name: 'VinaOffice',
    descriptionVi: 'Luân chuyển hồ sơ C/O, hợp đồng, biên bản QC và luồng phê duyệt tài liệu nội bộ.',
    descriptionEn: 'Routes C/O dossiers, contracts, QC reports, and collaborative approval flows.',
    supportedEntities: ['document', 'purchase_order'],
    permissionScopes: ['docs:read', 'docs:approval.create'],
    retryPolicy: { maxRetries: 2, backoffMs: 1000 },
    featureFlagEnv: 'VITE_FLAG_VINA_OFFICE',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
  {
    id: 'socivi',
    name: 'Socivi',
    descriptionVi: 'Tự động hóa xuất bản sản phẩm nổi bật & chiến dịch marketing đa kênh.',
    descriptionEn: 'Social media publishing and B2B export marketing automation.',
    supportedEntities: ['product', 'campaign', 'organization'],
    permissionScopes: ['campaigns:write', 'media:publish'],
    retryPolicy: { maxRetries: 2, backoffMs: 2000 },
    featureFlagEnv: 'VITE_FLAG_SOCIVI',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
  {
    id: 'bizbox',
    name: 'BizBox',
    descriptionVi: 'Thu mua văn phòng phẩm, thiết bị doanh nghiệp và đồng bộ kho fulfillment.',
    descriptionEn: 'Office & business procurement synced with fulfillment warehouses.',
    supportedEntities: ['inventory', 'sales_order', 'document'],
    permissionScopes: ['procurement:read', 'orders:create'],
    retryPolicy: { maxRetries: 3, backoffMs: 1500 },
    featureFlagEnv: 'VITE_FLAG_BIZBOX',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
  {
    id: 'roar_coffee',
    name: 'ROAR Coffee (Pilot)',
    descriptionVi: 'Hồ sơ nhà cung cấp & xuất khẩu thí điểm (danh mục cà phê, truy xuất lô rang).',
    descriptionEn: 'Pilot supplier & export business adapter for coffee catalog and batch traceability.',
    supportedEntities: ['product', 'inventory', 'sales_order', 'document'],
    permissionScopes: ['supplier:catalog.sync', 'supplier:orders.read'],
    retryPolicy: { maxRetries: 3, backoffMs: 1000 },
    featureFlagEnv: 'VITE_FLAG_ROAR_COFFEE',
    mode: 'mock_adapter',
    status: 'contract_ready',
  },
];

export const ECOSYSTEM_SYNC_LOGS: SyncLogEntry[] = [];

export const ECOSYSTEM_ADAPTERS: EcosystemAdapter[] = ADAPTER_CONFIGS.map((config) => ({
  config,
  async testConnection() {
    return {
      ok: true,
      mode: 'mock_adapter',
      detail: `${config.name} mock contract ready (not live — external API credentials not configured).`,
    };
  },
  async syncEntity(entity: SyncEntityType, payloadCount: number, idempotencyKey?: string): Promise<SyncLogEntry> {
    const key = idempotencyKey || `${config.id}_${entity}_${Date.now()}`;
    const entry: SyncLogEntry = {
      idempotencyKey: key,
      systemId: config.id,
      entity,
      mode: 'mock_adapter',
      syncedCount: payloadCount,
      status: 'simulated_ok',
      message: `Simulated ${payloadCount} ${entity} record(s) queued for ${config.name} (mock adapter).`,
      timestamp: new Date().toISOString(),
    };
    ECOSYSTEM_SYNC_LOGS.unshift(entry);
    if (ECOSYSTEM_SYNC_LOGS.length > 30) ECOSYSTEM_SYNC_LOGS.pop();
    return entry;
  },
}));
