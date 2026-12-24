/**
 * VietSource Global — Business Acceptance Lifecycle, Market Pilot Governance & Feedback Engine (V5.8–V5.9)
 *
 * PROVENANCE GUARANTEE:
 * - Pilot targets are explicit GOALS, never presented as live platform statistics.
 * - Unavailable metrics return actual: null with availability: 'unavailable' (NEVER 0).
 * - Demo, estimated, sandbox, cohort, and real persisted counts are tagged separately.
 * - ROAR Coffee pilot template never assumes unverified farms, factories, or certifications.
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

export type PilotMetricSource =
  | 'firestore_live'
  | 'firestore_aggregate'
  | 'pilot_cohort'
  | 'sandbox_persisted'
  | 'demo_data'
  | 'estimated'
  | 'unavailable';

export interface PilotMetricValue {
  count: number | null;
  source: PilotMetricSource;
  note?: string;
}

export interface PilotMetricComparison {
  id: string;
  labelVi: string;
  labelEn: string;
  target: number;
  actual: number | null;
  availability: 'available' | 'unavailable';
  unit: string;
  pct: number | null;
  source: PilotMetricSource;
  /** True ONLY when backed by real Firestore live or aggregate query. */
  isLiveSource: boolean;
  lastUpdatedIso: string;
  note?: string;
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

export interface PilotActualsInput {
  suppliersCount: number | PilotMetricValue;
  manufacturersCount: number | PilotMetricValue;
  buyersCount: number | PilotMetricValue;
  serviceProvidersCount: number | PilotMetricValue | null;
  sourcingPartnersCount: number | PilotMetricValue | null;
  productsCount: number | PilotMetricValue;
  rfqsCount: number | PilotMetricValue;
  completedSandboxWorkflows: number | PilotMetricValue;
  lastUpdatedIso?: string;
  defaultSource?: PilotMetricSource;
}

function normalizeMetricValue(
  input: number | PilotMetricValue | null | undefined,
  fallbackSource: PilotMetricSource,
): PilotMetricValue {
  if (input === null || input === undefined) {
    return { count: null, source: 'unavailable', note: 'Metric not loaded or unauthorized' };
  }
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input < 0) {
      return { count: null, source: 'unavailable', note: 'Invalid metric value' };
    }
    return { count: Math.round(input), source: fallbackSource };
  }
  if (input.count === null || !Number.isFinite(input.count) || input.count < 0) {
    return { count: null, source: 'unavailable', note: input.note || 'Metric unavailable' };
  }
  return { count: Math.round(input.count), source: input.source, note: input.note };
}

export function buildPilotProgressSnapshot(actuals: PilotActualsInput): PilotMetricComparison[] {
  const updatedAt = actuals.lastUpdatedIso || new Date().toISOString();
  const fallbackSource: PilotMetricSource = actuals.defaultSource || 'demo_data';

  const row = (
    id: string,
    labelVi: string,
    labelEn: string,
    target: number,
    raw: number | PilotMetricValue | null | undefined,
    unit: string,
    preferredFallback: PilotMetricSource = fallbackSource,
  ): PilotMetricComparison => {
    const val = normalizeMetricValue(raw, preferredFallback);
    const available = val.count !== null && val.source !== 'unavailable';
    const pct = available
      ? Math.min(100, Math.round((val.count! / Math.max(1, target)) * 100))
      : null;
    const isLive =
      available &&
      (val.source === 'firestore_live' ||
        val.source === 'firestore_aggregate' ||
        val.source === 'pilot_cohort');

    return {
      id,
      labelVi,
      labelEn,
      target,
      actual: available ? val.count : null,
      availability: available ? 'available' : 'unavailable',
      unit,
      pct,
      source: val.source,
      isLiveSource: isLive,
      lastUpdatedIso: updatedAt,
      note: val.note,
    };
  };

  return [
    row('suppliers', 'Nhà cung cấp mời thí điểm (Target)', 'Invited Pilot Suppliers', PILOT_TARGET_GOALS.suppliers, actuals.suppliersCount, 'orgs'),
    row('manufacturers', 'Nhà máy / OEM-ODM (Target)', 'Manufacturers / OEM', PILOT_TARGET_GOALS.manufacturers, actuals.manufacturersCount, 'factories'),
    row('buyers', 'Doanh nghiệp mua hàng (Target)', 'Active Buyers', PILOT_TARGET_GOALS.buyers, actuals.buyersCount, 'accounts'),
    row('services', 'Nhà cung cấp dịch vụ XNK (Target)', 'Trade Service Providers', PILOT_TARGET_GOALS.serviceProviders, actuals.serviceProvidersCount, 'providers', 'unavailable'),
    row('partners', 'Đại lý / Đối tác nguồn hàng (Target)', 'Sourcing Partners', PILOT_TARGET_GOALS.sourcingPartners, actuals.sourcingPartnersCount, 'partners', 'unavailable'),
    row('products', 'Sản phẩm thực niêm yết (Target)', 'Real Product Listings', PILOT_TARGET_GOALS.realProducts, actuals.productsCount, 'SKUs'),
    row('rfqs', 'Yêu cầu báo giá RFQ (Target)', 'RFQs Submitted', PILOT_TARGET_GOALS.rfqs, actuals.rfqsCount, 'RFQs'),
    row('workflows', 'Luồng giao dịch Sandbox hoàn tất (Target)', 'Completed Sandbox Workflows', PILOT_TARGET_GOALS.sandboxWorkflows, actuals.completedSandboxWorkflows, 'flows', 'sandbox_persisted'),
  ];
}

export const ROAR_COFFEE_PILOT_TEMPLATE = {
  supplierId: 'pilot_roar_coffee_template',
  companyName: 'ROAR Coffee (Pilot Template — Authorized Data Required)',
  industryCode: 'IND-02',
  verificationStatus: 'pending_verification' as const,
  provenance: 'sandbox' as const,
  pilotCohort: true,
  unverifiedAssumptionsBlocked: [
    'Does NOT assume ROAR Coffee owns coffee farms or agricultural land.',
    'Does NOT assume ROAR Coffee owns manufacturing/roasting factories.',
    'Does NOT assume export certificates, EUDR dossiers, or regulatory approvals.',
  ],
  supportedPilotWorkflows: [
    'Supplier onboarding draft',
    'Product catalog & packaging variants',
    'Wholesale pricing tiers & MOQ',
    'RFQ responses & sample requests',
    'Quotations, domestic B2B orders & export quotation prep',
    'Sandbox trade workflows (live payments disabled)',
  ],
  requiredRealDataFields: [
    'Business registration license number (ERC/GPKD) verified by Admin',
    'Authorized SKU list with HS codes (0901.11 / 0901.21), MOQ & packaging variants',
    'Wholesale pricing tiers (domestic VND / export FOB USD reference)',
    'Origin & supplier relationship evidence (owned vs sourced — never assumed)',
    'Food safety / export certificates ONLY if issued & verified (expiry checked)',
    'Port dispatch preference & sample lead time',
  ],
  noteVi:
    'Mẫu thí điểm tùy chọn cho ROAR Coffee — tuyệt đối không giả định sở hữu nông trại, nhà máy hay chứng chỉ xuất khẩu khi chưa có hồ sơ gốc được Admin duyệt.',
  noteEn:
    'Optional pilot template for ROAR Coffee — never assumes farm ownership, manufacturing facilities, or export certifications without Admin-verified evidence.',
};

export type PilotFeedbackStatus =
  | 'submitted'
  | 'reviewed'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'closed';

export interface PilotFeedbackAuditEvent {
  at: string;
  actorUid: string;
  action: string;
  note: string;
}

export interface PilotFeedbackEntry {
  id: string;
  orgId: string;
  reporterUid: string;
  category: 'bug' | 'ux' | 'data_quality' | 'workflow' | 'security';
  severity: 'low' | 'medium' | 'high' | 'critical';
  module: string;
  summary: string;
  attachmentUrl?: string;
  status: PilotFeedbackStatus;
  assignedOperatorUid?: string;
  resolution?: string;
  auditHistory: PilotFeedbackAuditEvent[];
  createdAtIso: string;
  updatedAtIso?: string;
  persisted?: boolean;
}

export const PILOT_FEEDBACK_TRANSITIONS: Record<PilotFeedbackStatus, PilotFeedbackStatus[]> = {
  submitted: ['reviewed', 'assigned', 'closed'],
  reviewed: ['assigned', 'in_progress', 'resolved', 'closed'],
  assigned: ['in_progress', 'resolved', 'closed'],
  in_progress: ['resolved', 'closed'],
  resolved: ['closed', 'in_progress'],
  closed: [],
};

export function canTransitionFeedbackStatus(
  from: PilotFeedbackStatus,
  to: PilotFeedbackStatus,
): boolean {
  if (from === to) return false;
  return PILOT_FEEDBACK_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isSafeAttachmentUrl(raw?: string): boolean {
  if (!raw || !raw.trim()) return true;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validatePilotFeedback(input: {
  category: PilotFeedbackEntry['category'];
  severity: PilotFeedbackEntry['severity'];
  module: string;
  summary: string;
  reporterUid: string;
  orgId?: string;
  attachmentUrl?: string;
}): { ok: boolean; error?: string; entry?: PilotFeedbackEntry } {
  const summary = input.summary.trim().replace(/[<>]/g, '').slice(0, 1000);
  const mod = input.module.trim().replace(/[<>]/g, '').slice(0, 80);
  const safeOrg = (input.orgId || 'personal').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'personal';
  const safeReporter =
    input.reporterUid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'anonymous';
  const trimmedUrl = (input.attachmentUrl || '').trim();

  if (summary.length < 8) {
    return { ok: false, error: 'Please describe the issue or feedback in at least 8 characters.' };
  }
  if (!mod) {
    return { ok: false, error: 'Please select or enter the affected module.' };
  }
  if (!isSafeAttachmentUrl(trimmedUrl)) {
    return { ok: false, error: 'Attachment URL must use HTTPS.' };
  }
  const nowIso = new Date().toISOString();
  return {
    ok: true,
    entry: {
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      orgId: safeOrg,
      reporterUid: safeReporter,
      category: input.category,
      severity: input.severity,
      module: mod,
      summary,
      attachmentUrl: trimmedUrl || '',
      status: 'submitted',
      assignedOperatorUid: '',
      resolution: '',
      auditHistory: [
        {
          at: nowIso,
          actorUid: safeReporter,
          action: 'submitted',
          note: `Reported ${input.category}/${input.severity} on ${mod}`,
        },
      ],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      persisted: false,
    },
  };
}

// =========================================================================
// Explicit Persisted Pilot Cohort Governance (V5.9 — Replaces Prefix Checks)
// =========================================================================
export type PilotParticipantType =
  | 'supplier'
  | 'manufacturer'
  | 'buyer'
  | 'service_provider'
  | 'sourcing_partner';

export type PilotInvitationStatus = 'invited' | 'accepted' | 'declined' | 'expired';
export type PilotApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type PilotCohortProvenance =
  | 'real_verified'
  | 'real_pending'
  | 'pilot_cohort'
  | 'sandbox'
  | 'demo';
export type PilotVerificationStatus =
  | 'unverified'
  | 'pending_verification'
  | 'verified'
  | 'rejected';

export interface PilotCohortRecord {
  id: string;
  pilotCohortId: string;
  organizationId: string;
  participantType: PilotParticipantType;
  invitationStatus: PilotInvitationStatus;
  approvalStatus: PilotApprovalStatus;
  joinedAtIso: string;
  active: boolean;
  dataProvenance: PilotCohortProvenance;
  verificationStatus: PilotVerificationStatus;
  authorizedAdminUid: string;
  persisted?: boolean;
}

/**
 * Filters supplier records strictly by explicit persisted cohort membership records
 * (active + approved + accepted). NEVER relies on ID prefix conventions like `pilot_`.
 */
export function filterSuppliersByCohortRecords<T extends { id: string }>(
  suppliers: T[],
  cohortRecords: PilotCohortRecord[],
): T[] {
  const allowedOrgIds = new Set(
    cohortRecords
      .filter(
        (r) =>
          r.active &&
          r.approvalStatus === 'approved' &&
          r.invitationStatus === 'accepted' &&
          (r.participantType === 'supplier' || r.participantType === 'manufacturer'),
      )
      .map((r) => r.organizationId),
  );
  if (allowedOrgIds.size === 0) return [];
  return suppliers.filter((s) => allowedOrgIds.has(s.id));
}

/**
 * Counts DISTINCT service-provider organizations rather than individual service listings.
 */
export function countDistinctServiceProviderOrgs(
  listings: { ownerUid?: string; providerName?: string }[],
): number {
  const keys = new Set<string>();
  for (const row of listings) {
    const owner = (row.ownerUid || '').trim();
    if (owner) {
      keys.add(`uid:${owner}`);
    } else if (row.providerName && row.providerName.trim()) {
      keys.add(`name:${row.providerName.trim().toLowerCase()}`);
    }
  }
  return keys.size;
}

/**
 * Counts DISTINCT approved sourcing partner records (excludes pending/rejected/suspended).
 */
export function countDistinctApprovedPartners(
  partners: { id?: string; ownerUid?: string; approvalStatus?: string }[],
): number {
  const approvedIds = new Set<string>();
  for (const p of partners) {
    if (p.approvalStatus !== 'approved') continue;
    const key = (p.ownerUid || p.id || '').trim();
    if (key) approvedIds.add(key);
  }
  return approvedIds.size;
}

export function validatePilotCohortRecord(input: {
  pilotCohortId: string;
  organizationId: string;
  participantType: PilotParticipantType;
  invitationStatus: PilotInvitationStatus;
  approvalStatus: PilotApprovalStatus;
  dataProvenance: PilotCohortProvenance;
  verificationStatus: PilotVerificationStatus;
  authorizedAdminUid: string;
  active?: boolean;
}): { ok: boolean; error?: string; record?: PilotCohortRecord } {
  const idClean = (v: string) => v.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const pilotCohortId = idClean(input.pilotCohortId);
  const organizationId = idClean(input.organizationId);
  const authorizedAdminUid = idClean(input.authorizedAdminUid);

  if (!pilotCohortId || !organizationId || !authorizedAdminUid) {
    return {
      ok: false,
      error: 'Cohort ID, organization ID, and authorized administrator UID are required.',
    };
  }
  if (input.dataProvenance === 'real_verified' && input.verificationStatus !== 'verified') {
    return {
      ok: false,
      error: 'dataProvenance "real_verified" requires verificationStatus "verified".',
    };
  }

  return {
    ok: true,
    record: {
      id: `${pilotCohortId}_${organizationId}`.slice(0, 128),
      pilotCohortId,
      organizationId,
      participantType: input.participantType,
      invitationStatus: input.invitationStatus,
      approvalStatus: input.approvalStatus,
      joinedAtIso: new Date().toISOString(),
      active: input.active ?? true,
      dataProvenance: input.dataProvenance,
      verificationStatus: input.verificationStatus,
      authorizedAdminUid,
      persisted: false,
    },
  };
}

