/**
 * VietSource Global — Business Acceptance Lifecycle, Market Pilot Governance & Feedback Engine (V5.8–V5.9)
 *
 * PROVENANCE GUARANTEE:
 * Pilot targets are explicit GOALS, never presented as live platform statistics.
 * Actual persisted metrics come strictly from Firestore collections.
 */

export interface BusinessLifecycleGate {
  step: number;
  key: string;
  vi: string;
  en: string;
  primaryModule: string;
  authorizedActors: string;
  securityInvariant: string;
}

export const BUSINESS_LIFECYCLE_GATES: BusinessLifecycleGate[] = [
  { step: 1, key: 'buyer_registration', vi: 'Đăng ký người mua', en: 'Buyer Registration', primaryModule: 'AuthContext / OnboardingWizardHub', authorizedActors: 'Buyer', securityInvariant: 'role immutable, verified email for writes' },
  { step: 2, key: 'organization_setup', vi: 'Thiết lập tổ chức', en: 'Organization Setup', primaryModule: 'EnterpriseCenter', authorizedActors: 'Owner / Org Admin', securityInvariant: 'memberUids contains ownerUid; active-member read isolation' },
  { step: 3, key: 'purchase_requisition', vi: 'Yêu cầu thu mua (PR)', en: 'Purchase Requisition', primaryModule: 'EnterpriseCenter', authorizedActors: 'Org Member / Procurement Lead', securityInvariant: 'orgId must reference caller active org; immutable orgId' },
  { step: 4, key: 'budget_approval', vi: 'Phê duyệt ngân sách', en: 'Budget Approval', primaryModule: 'EnterpriseCenter', authorizedActors: 'Org Owner / Admin', securityInvariant: 'evaluateBudgetApprovalPolicy + owner/admin update rule' },
  { step: 5, key: 'rfq', vi: 'Phát hành RFQ', en: 'RFQ Issuance', primaryModule: 'RfqMarketplaceView', authorizedActors: 'Buyer', securityInvariant: 'buyerUid == auth.uid; status == open on create' },
  { step: 6, key: 'supplier_shortlist', vi: 'Danh sách ngắn NCC', en: 'Supplier Shortlist', primaryModule: 'SuppliersDirectoryView / Watchlist', authorizedActors: 'Buyer', securityInvariant: 'private watchlist isolated to buyerUid' },
  { step: 7, key: 'quotation', vi: 'Báo giá nhiều NCC', en: 'Quotation Matrix', primaryModule: 'RfqQuoteMatrixModal', authorizedActors: 'Supplier Owner', securityInvariant: 'quote price immutable post-submit; parent RFQ must be open' },
  { step: 8, key: 'negotiation', vi: 'Đàm phán Trade Room', en: 'Negotiation', primaryModule: 'SmartTradeRoom', authorizedActors: 'Buyer / Supplier / Admin', securityInvariant: 'senderRole derived from UID; monotonic revisionNumber' },
  { step: 9, key: 'sample', vi: 'Yêu cầu & duyệt mẫu', en: 'Sample Request & Approval', primaryModule: 'SampleHubDrawer / SmartTradeRoom', authorizedActors: 'Buyer / Supplier', securityInvariant: 'transactional audit event recorded atomically' },
  { step: 10, key: 'supplier_award', vi: 'Trao thầu / Chia đơn', en: 'Supplier Award / Split Award', primaryModule: 'EnterpriseCenter', authorizedActors: 'Org Owner / Procurement Lead', securityInvariant: 'split awards sum strictly to 100%, no duplicate supplier' },
  { step: 11, key: 'purchase_order', vi: 'Đơn đặt hàng (PO)', en: 'Purchase Order', primaryModule: 'OrderService / WorkspaceConsole', authorizedActors: 'Buyer / Admin', securityInvariant: 'totalUsd immutable; escrow sandbox lock enforced' },
  { step: 12, key: 'contract', vi: 'Hợp đồng khung / PI', en: 'Contract & Blanket PO', primaryModule: 'BlanketContractHub / ProformaInvoiceModal', authorizedActors: 'Buyer / Supplier', securityInvariant: 'releasedShipments <= existing + 1' },
  { step: 13, key: 'production', vi: 'Theo dõi sản xuất', en: 'Production Milestones', primaryModule: 'OrderProductionTimeline', authorizedActors: 'Supplier / Buyer', securityInvariant: 'state transitions validated server-side via rules' },
  { step: 14, key: 'quality_inspection', vi: 'Kiểm định chất lượng (QC)', en: 'Quality Inspection', primaryModule: 'WorkspaceConsole / QC Booking', authorizedActors: 'Buyer / Admin / Inspector', securityInvariant: 'isolated to order buyer, supplier owner, and admin' },
  { step: 15, key: 'shipment', vi: 'Vận chuyển / Giao từng phần', en: 'Shipment & Partial Delivery', primaryModule: 'LclConsolidationHub / SmartTradeRoom', authorizedActors: 'Supplier / Logistics', securityInvariant: 'optimistic concurrency revisionNumber check' },
  { step: 16, key: 'delivery', vi: 'Giao nhận', en: 'Delivery Confirmation', primaryModule: 'WorkspaceConsole', authorizedActors: 'Buyer / Supplier', securityInvariant: 'terminal state cannot reopen' },
  { step: 17, key: 'acceptance', vi: 'Nghiệm thu', en: 'Order Acceptance', primaryModule: 'WorkspaceConsole / SmartTradeRoom', authorizedActors: 'Buyer / Admin', securityInvariant: 'supplier cannot self-release escrow' },
  { step: 18, key: 'supplier_evaluation', vi: 'Đánh giá nhà cung cấp', en: 'Supplier Evaluation', primaryModule: 'EnterpriseCenter Scorecard', authorizedActors: 'Buyer / Org Admin', securityInvariant: 'transparent deterministic scoring formula' },
  { step: 19, key: 'repeat_order', vi: 'Đặt hàng lặp lại', en: 'Repeat Order', primaryModule: 'EnterpriseCenter / SmartTradeRoom', authorizedActors: 'Buyer / Procurement Lead', securityInvariant: 'new idempotencyKey required; never overwrites prior room' },
];

export interface PilotMetricComparison {
  id: string;
  labelVi: string;
  labelEn: string;
  target: number;
  actual: number;
  unit: string;
  pct: number;
  isLiveSource: boolean;
}

export const PILOT_TARGET_GOALS = {
  suppliers: 20,
  manufacturers: 10,
  buyers: 10,
  serviceProviders: 5,
  sourcingPartners: 5,
  realProducts: 200,
  rfqs: 20,
  sandboxWorkflows: 10,
} as const;

export function buildPilotProgressSnapshot(actuals: {
  suppliersCount: number;
  manufacturersCount: number;
  buyersCount: number;
  serviceProvidersCount: number;
  sourcingPartnersCount: number;
  productsCount: number;
  rfqsCount: number;
  completedSandboxWorkflows: number;
}): PilotMetricComparison[] {
  const row = (
    id: string,
    labelVi: string,
    labelEn: string,
    target: number,
    actual: number,
    unit: string,
  ): PilotMetricComparison => {
    const safeActual = Math.max(0, Math.round(Number(actual) || 0));
    return {
      id,
      labelVi,
      labelEn,
      target,
      actual: safeActual,
      unit,
      pct: Math.min(100, Math.round((safeActual / Math.max(1, target)) * 100)),
      isLiveSource: true,
    };
  };

  return [
    row('suppliers', 'Nhà cung cấp mời thí điểm (Target)', 'Invited Pilot Suppliers', PILOT_TARGET_GOALS.suppliers, actuals.suppliersCount, 'orgs'),
    row('manufacturers', 'Nhà máy / OEM-ODM (Target)', 'Manufacturers / OEM', PILOT_TARGET_GOALS.manufacturers, actuals.manufacturersCount, 'factories'),
    row('buyers', 'Doanh nghiệp mua hàng (Target)', 'Active Buyers', PILOT_TARGET_GOALS.buyers, actuals.buyersCount, 'accounts'),
    row('services', 'Nhà cung cấp dịch vụ XNK (Target)', 'Trade Service Providers', PILOT_TARGET_GOALS.serviceProviders, actuals.serviceProvidersCount, 'providers'),
    row('partners', 'Đại lý / Đối tác nguồn hàng (Target)', 'Sourcing Partners', PILOT_TARGET_GOALS.sourcingPartners, actuals.sourcingPartnersCount, 'partners'),
    row('products', 'Sản phẩm thực niêm yết (Target)', 'Real Product Listings', PILOT_TARGET_GOALS.realProducts, actuals.productsCount, 'SKUs'),
    row('rfqs', 'Yêu cầu báo giá RFQ (Target)', 'RFQs Submitted', PILOT_TARGET_GOALS.rfqs, actuals.rfqsCount, 'RFQs'),
    row('workflows', 'Luồng giao dịch Sandbox hoàn tất (Target)', 'Completed Sandbox Workflows', PILOT_TARGET_GOALS.sandboxWorkflows, actuals.completedSandboxWorkflows, 'flows'),
  ];
}

export const ROAR_COFFEE_PILOT_TEMPLATE = {
  supplierId: 'pilot_roar_coffee_template',
  companyName: 'ROAR Coffee (Pilot Template — Authorized Data Required)',
  industryCode: 'IND-02',
  verificationStatus: 'pending_verification' as const,
  provenance: 'sandbox' as const,
  requiredRealDataFields: [
    'Business registration license number (ERC/GPKD)',
    'Roastery / farm origin GPS coordinates (for EUDR lot reference)',
    'Authorized SKU list with HS codes (0901.11 / 0901.21) & MOQ',
    'Valid food safety certificates (expiry dates verified by Admin)',
    'FOB port (Cat Lai / Quy Nhon) & sample lead time',
  ],
  noteVi:
    'Mẫu chuẩn bị sẵn cho ROAR Coffee — chỉ hiển thị nhãn "Đã xác thực" sau khi Admin duyệt hồ sơ gốc thật.',
  noteEn:
    'Prepared pilot template for ROAR Coffee — Verified badge is granted only after Admin reviews authorized real documents.',
};

export interface PilotFeedbackEntry {
  id: string;
  category: 'bug' | 'ux' | 'data_quality' | 'workflow' | 'security';
  severity: 'low' | 'medium' | 'high';
  module: string;
  summary: string;
  createdAtIso: string;
  reporterUid: string;
}

export function validatePilotFeedback(input: {
  category: PilotFeedbackEntry['category'];
  severity: PilotFeedbackEntry['severity'];
  module: string;
  summary: string;
  reporterUid: string;
}): { ok: boolean; error?: string; entry?: PilotFeedbackEntry } {
  const summary = input.summary.trim().replace(/[<>]/g, '').slice(0, 400);
  const mod = input.module.trim().replace(/[<>]/g, '').slice(0, 80);
  if (summary.length < 8) {
    return { ok: false, error: 'Please describe the issue or feedback in at least 8 characters.' };
  }
  if (!mod) {
    return { ok: false, error: 'Please select or enter the affected module.' };
  }
  return {
    ok: true,
    entry: {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category: input.category,
      severity: input.severity,
      module: mod,
      summary,
      createdAtIso: new Date().toISOString(),
      reporterUid: input.reporterUid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'anonymous',
    },
  };
}
