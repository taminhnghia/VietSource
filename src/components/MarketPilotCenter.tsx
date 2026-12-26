import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Coffee,
  Download,
  Flag,
  Lock,
  MessageSquarePlus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type {
  EscrowOrder,
  LangCode,
  ProductListing,
  SupplierStorefront,
  UserProfile,
} from '../types';
import { APP_ENV_INFO } from '../lib/env';
import {
  getEcosystemSyncHistory,
  listEcosystemAdapters,
  type EcosystemSyncResult,
} from '../lib/ecosystemAdapters';
import {
  evaluateServiceAdapter,
  getExecutableAdapter,
  getServiceAuditLog,
  listServiceAdapters,
  SERVICE_LIFECYCLE_LABELS,
  type ServiceAdapterConfig,
  type ServiceAdapterId,
  type ServiceAuditEntry,
  type ServiceHealthReport,
} from '../lib/serviceAdapters';
import {
  buildPilotProgressSnapshot,
  BUSINESS_LIFECYCLE_GATES,
  filterSuppliersByCohortRecords,
  PILOT_FEEDBACK_TRANSITIONS,
  ROAR_COFFEE_PILOT_TEMPLATE,
  validatePilotFeedback,
  type PilotCohortRecord,
  type PilotFeedbackEntry,
  type PilotFeedbackStatus,
  type PilotMetricSource,
  type PilotMetricValue,
} from '../lib/pilotGovernance';
import {
  createPilotFeedbackEntry,
  fetchPersistedPilotCollectionCounts,
  listPilotCohortRecords,
  listPilotFeedbackEntries,
  transitionPilotFeedbackStatus,
} from '../services/pilotFeedbackService';
import { DataProvenanceBadge } from './DataProvenanceBadge';
import { ProductionSetupWizard } from './ProductionSetupWizard';

interface MarketPilotCenterProps {
  lang: LangCode;
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  orders: EscrowOrder[];
  users: UserProfile[];
  rfqsCount?: number;
  currentUid?: string;
  isAdmin?: boolean;
  orgId?: string;
}

const SOURCE_LABELS: Record<PilotMetricSource, { vi: string; en: string; cls: string }> = {
  firestore_live: { vi: 'Firestore Live', en: 'Firestore Live', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  firestore_aggregate: { vi: 'Firestore Aggregate', en: 'Firestore Aggregate', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  pilot_cohort: { vi: 'Pilot Cohort', en: 'Pilot Cohort', cls: 'bg-blue-50 text-blue-800 border-blue-200' },
  sandbox_persisted: { vi: 'Sandbox Persisted', en: 'Sandbox Persisted', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  demo_data: { vi: 'Demo Seed', en: 'Demo Seed', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  estimated: { vi: 'Estimated', en: 'Estimated', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  unavailable: { vi: 'Chưa khả dụng', en: 'Unavailable', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const FEEDBACK_STATUS_CLS: Record<PilotFeedbackStatus, string> = {
  submitted: 'bg-slate-100 text-slate-800 border-slate-200',
  reviewed: 'bg-blue-50 text-blue-800 border-blue-200',
  assigned: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  in_progress: 'bg-amber-50 text-amber-900 border-amber-200',
  resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  closed: 'bg-slate-200 text-slate-700 border-slate-300',
};

export function MarketPilotCenter({
  lang,
  suppliers,
  products,
  orders,
  users,
  rfqsCount = 0,
  currentUid = 'demo',
  isAdmin = false,
  orgId = 'personal',
}: MarketPilotCenterProps) {
  const isVi = lang === 'vi';
  const isSignedIn = Boolean(currentUid && currentUid !== 'demo');

  const [activeView, setActiveView] = useState<'targets' | 'lifecycle' | 'safety' | 'adapters' | 'setup' | 'feedback'>('targets');
  const [cohortOnly, setCohortOnly] = useState(false);
  const [syncHistory, setSyncHistory] = useState<EcosystemSyncResult[]>(() => getEcosystemSyncHistory());
  const [healthMsg, setHealthMsg] = useState<string | null>(null);
  const [serviceCategoryFilter, setServiceCategoryFilter] = useState<'all' | ServiceAdapterConfig['category']>('all');
  const [serviceAuditLog, setServiceAuditLog] = useState<ServiceAuditEntry[]>(() => getServiceAuditLog());
  const [serviceReports, setServiceReports] = useState<Partial<Record<ServiceAdapterId, ServiceHealthReport>>>({});

  const clientEnvSnapshot = useMemo<Record<string, string | undefined>>(
    () => ({
      VITE_APP_ENV: import.meta.env.VITE_APP_ENV,
      VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
      VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      VITE_FIREBASE_FIRESTORE_DB_ID: import.meta.env.VITE_FIREBASE_FIRESTORE_DB_ID,
      VITE_USE_FIREBASE_EMULATORS: import.meta.env.VITE_USE_FIREBASE_EMULATORS,
      VITE_GOOGLE_MAPS_API_KEY: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
      VITE_ANALYTICS_ID: import.meta.env.VITE_ANALYTICS_ID,
      VITE_ANALYTICS_HOST: import.meta.env.VITE_ANALYTICS_HOST,
    }),
    [],
  );

  const allServiceAdapters = useMemo(() => listServiceAdapters(), []);
  const filteredServiceAdapters = useMemo(
    () =>
      serviceCategoryFilter === 'all'
        ? allServiceAdapters
        : allServiceAdapters.filter((s) => s.category === serviceCategoryFilter),
    [allServiceAdapters, serviceCategoryFilter],
  );

  // Live Firestore aggregate KPI counts (null = unavailable, NEVER hardcoded 0)
  const [countsLoading, setCountsLoading] = useState(false);
  const [countsUpdatedAt, setCountsUpdatedAt] = useState<string>(() => new Date().toISOString());
  const [serviceProvidersMetric, setServiceProvidersMetric] = useState<PilotMetricValue>({
    count: null,
    source: 'unavailable',
    note: 'Awaiting Firestore aggregate refresh',
  });
  const [sourcingPartnersMetric, setSourcingPartnersMetric] = useState<PilotMetricValue>({
    count: null,
    source: 'unavailable',
    note: isAdmin ? 'Awaiting Firestore aggregate refresh' : 'Admin role required',
  });
  const [rfqsAggregateMetric, setRfqsAggregateMetric] = useState<PilotMetricValue | null>(null);
  const [cohortRecords, setCohortRecords] = useState<PilotCohortRecord[]>([]);
  const [cohortRegistryNote, setCohortRegistryNote] = useState<string>(
    'Explicit persisted /pilot_cohorts registry not yet loaded.',
  );

  // Persisted Pilot Feedback Center state
  const [fbCategory, setFbCategory] = useState<PilotFeedbackEntry['category']>('workflow');
  const [fbSeverity, setFbSeverity] = useState<PilotFeedbackEntry['severity']>('medium');
  const [fbModule, setFbModule] = useState('SmartTradeRoom');
  const [fbAttachmentUrl, setFbAttachmentUrl] = useState('');
  const [fbSummary, setFbSummary] = useState('');
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbNotice, setFbNotice] = useState<string | null>(null);
  const [fbBusy, setFbBusy] = useState(false);
  const [feedbackList, setFeedbackList] = useState<PilotFeedbackEntry[]>([]);
  const [resolutionDrafts, setResolutionDrafts] = useState<Record<string, string>>({});

  const adapters = useMemo(() => listEcosystemAdapters(), []);

  const refreshCounts = useCallback(async () => {
    setCountsLoading(true);
    try {
      const [res, cohortRes] = await Promise.all([
        fetchPersistedPilotCollectionCounts({ isAdmin, isSignedIn }),
        listPilotCohortRecords({ isAdmin, maxResults: 100 }),
      ]);
      setServiceProvidersMetric(res.serviceProviders);
      setSourcingPartnersMetric(res.sourcingPartners);
      setRfqsAggregateMetric(res.rfqsTotal);
      setCountsUpdatedAt(res.fetchedAtIso);
      setCohortRecords(cohortRes.records);
      setCohortRegistryNote(cohortRes.note);
    } finally {
      setCountsLoading(false);
    }
  }, [isAdmin, isSignedIn]);

  const refreshFeedback = useCallback(async () => {
    if (!isSignedIn) return;
    try {
      const items = await listPilotFeedbackEntries({ uid: currentUid, isAdmin, maxResults: 40 });
      setFeedbackList(items);
    } catch {
      // Keep existing list and show non-destructive error notice if unauthorized
      setFbError(
        isVi
          ? 'Không thể tải phản hồi từ Firestore (kiểm tra quyền truy cập hoặc kết nối).'
          : 'Unable to load persisted feedback from Firestore (check permissions or connectivity).',
      );
    }
  }, [currentUid, isAdmin, isSignedIn, isVi]);

  useEffect(() => {
    void refreshCounts();
  }, [refreshCounts]);

  useEffect(() => {
    if (activeView === 'feedback' && isSignedIn) {
      void refreshFeedback();
    }
  }, [activeView, isSignedIn, refreshFeedback]);

  // Explicit persisted cohort membership filtering (NO ID prefix conventions)
  const cohortSuppliers = useMemo(
    () => filterSuppliersByCohortRecords(suppliers, cohortRecords),
    [suppliers, cohortRecords],
  );
  const verifiedSuppliersCount = useMemo(
    () => suppliers.filter((s) => s.status === 'verified').length,
    [suppliers],
  );

  const progressRows = useMemo(() => {
    const activeSuppliers = cohortOnly ? cohortSuppliers : suppliers;
    const activeSupplierIds = new Set(activeSuppliers.map((s) => s.id));
    const activeProducts = cohortOnly
      ? products.filter((p) => activeSupplierIds.has(p.supplierId))
      : products;
    const manufacturersCount = activeSuppliers.filter(
      (s) => s.supplierType === 'direct_manufacturer' || s.supplierType === 'oem_odm_factory' || s.oemOdm,
    ).length;
    const completedSandboxWorkflows = orders.filter(
      (o) => o.status === 'completed' || o.status === 'shipped',
    ).length;
    const baseSource: PilotMetricSource = cohortOnly
      ? 'pilot_cohort'
      : isSignedIn
        ? 'firestore_live'
        : 'demo_data';

    return buildPilotProgressSnapshot({
      suppliersCount: { count: activeSuppliers.length, source: baseSource },
      manufacturersCount: { count: manufacturersCount, source: baseSource },
      buyersCount: { count: users.filter((u) => u.role === 'buyer').length, source: isSignedIn ? 'firestore_live' : 'demo_data' },
      serviceProvidersCount: serviceProvidersMetric,
      sourcingPartnersCount: sourcingPartnersMetric,
      productsCount: { count: activeProducts.length, source: baseSource },
      rfqsCount: rfqsAggregateMetric && rfqsAggregateMetric.count !== null
        ? rfqsAggregateMetric
        : { count: rfqsCount, source: isSignedIn ? 'firestore_live' : 'demo_data' },
      completedSandboxWorkflows: { count: completedSandboxWorkflows, source: 'sandbox_persisted' },
      lastUpdatedIso: countsUpdatedAt,
      defaultSource: baseSource,
    });
  }, [
    cohortOnly,
    cohortSuppliers,
    suppliers,
    products,
    orders,
    users,
    rfqsCount,
    rfqsAggregateMetric,
    serviceProvidersMetric,
    sourcingPartnersMetric,
    countsUpdatedAt,
    isSignedIn,
  ]);

  const handleSubmitFeedback = async () => {
    setFbNotice(null);
    const res = validatePilotFeedback({
      category: fbCategory,
      severity: fbSeverity,
      module: fbModule,
      summary: fbSummary,
      reporterUid: currentUid,
      orgId,
      attachmentUrl: fbAttachmentUrl,
    });
    if (!res.ok || !res.entry) {
      setFbError(res.error || 'Invalid feedback entry.');
      return;
    }
    setFbError(null);
    setFbBusy(true);
    try {
      if (isSignedIn) {
        const persisted = await createPilotFeedbackEntry(res.entry, currentUid);
        setFeedbackList((prev) => [persisted, ...prev.filter((i) => i.id !== persisted.id)]);
        setFbNotice(
          isVi
            ? `Đã lưu phản hồi ${persisted.id} lên Firestore.`
            : `Persisted feedback ${persisted.id} to Firestore.`,
        );
      } else {
        setFeedbackList((prev) => [res.entry!, ...prev.slice(0, 29)]);
        setFbNotice(
          isVi
            ? 'Đã lưu nháp cục bộ (chưa đăng nhập nên chưa đồng bộ Firestore).'
            : 'Saved as local draft only (sign in to persist to Firestore).',
        );
      }
      setFbSummary('');
      setFbAttachmentUrl('');
    } catch (err) {
      setFbError(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể lưu phản hồi.'
            : 'Failed to persist feedback.',
      );
    } finally {
      setFbBusy(false);
    }
  };

  const handleTransitionStatus = async (entry: PilotFeedbackEntry, nextStatus: PilotFeedbackStatus) => {
    if (!isAdmin || !isSignedIn) return;
    setFbBusy(true);
    setFbError(null);
    setFbNotice(null);
    try {
      const updated = await transitionPilotFeedbackStatus({
        entry,
        nextStatus,
        actorUid: currentUid,
        assignedOperatorUid: nextStatus === 'assigned' ? currentUid : entry.assignedOperatorUid,
        resolution: resolutionDrafts[entry.id] ?? entry.resolution,
      });
      setFeedbackList((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setFbNotice(
        isVi
          ? `Đã chuyển ${entry.id} sang trạng thái "${nextStatus}".`
          : `Transitioned ${entry.id} to "${nextStatus}".`,
      );
    } catch (err) {
      setFbError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setFbBusy(false);
    }
  };

  const handleExportFeedback = () => {
    const blob = new Blob([JSON.stringify(feedbackList, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vietsource_pilot_feedback_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4 min-w-0 max-w-full">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm sm:text-base font-bold text-[#0F294A] inline-flex items-center gap-2">
              <Flag className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              {isVi
                ? 'Trung tâm Kiểm soát, Nghiệm thu Nghiệp vụ & Thí điểm Thị trường (V5.8–V5.9 RC1)'
                : 'Platform Control Center, Business Acceptance & Market Pilot (V5.8–V5.9 RC1)'}
            </h2>
            <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
          </div>
          <p className="text-xs text-slate-600">
            {isVi
              ? 'Mỗi chỉ số đều hiển thị nguồn dữ liệu, thời gian cập nhật và tách bạch số liệu không khả dụng (không hiển thị giả thành 0).'
              : 'Every metric reports its source and freshness. Unavailable or unauthorized counts display honestly as Unavailable — never zero.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshCounts()}
          disabled={countsLoading}
          className="px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-slate-50 border border-slate-200 rounded-lg hover:border-[#1D4ED8] inline-flex items-center gap-1.5 disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${countsLoading ? 'animate-spin' : ''}`} />
          {isVi ? 'Làm mới số liệu' : 'Refresh Metrics'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
        {(
          [
            { id: 'targets', vi: 'Mục tiêu Pilot', en: 'Pilot Targets' },
            { id: 'lifecycle', vi: '19 bước Nghiệp vụ', en: '19-Stage Lifecycle' },
            { id: 'safety', vi: 'Khóa An toàn & Flags', en: 'Safety & Flags' },
            { id: 'adapters', vi: 'Trung tâm Dịch vụ (23)', en: 'Service Center (23)' },
            { id: 'setup', vi: 'Setup Wizard (10 bước)', en: 'Setup Wizard (10 Steps)' },
            { id: 'feedback', vi: 'Báo lỗi & Phản hồi', en: 'Pilot Feedback' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveView(tab.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              activeView === tab.id
                ? 'bg-[#0F294A] text-white border-[#0F294A]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            {isVi ? tab.vi : tab.en}
          </button>
        ))}
      </div>

      {activeView === 'targets' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <div className="flex flex-wrap items-center gap-2 text-slate-700">
              <span>
                {isVi ? 'Cập nhật:' : 'Updated:'}{' '}
                <code className="font-mono">{countsUpdatedAt.slice(0, 19).replace('T', ' ')}Z</code>
              </span>
              <span className="text-slate-300">|</span>
              <span>
                {isVi ? 'Đã xác thực:' : 'Verified:'} <strong>{verifiedSuppliersCount}</strong>
              </span>
              <span className="text-slate-300">|</span>
              <span>
                {isVi ? 'Nhóm thí điểm:' : 'Pilot cohort:'} <strong>{cohortSuppliers.length}</strong>
                <span className="ml-1 text-[10px] text-slate-500">({cohortRegistryNote})</span>
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCohortOnly(false)}
                className={`px-2 py-1 rounded-md font-semibold border ${
                  !cohortOnly ? 'bg-[#0F294A] text-white border-[#0F294A]' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {isVi ? 'Tất cả bản ghi' : 'All Records'}
              </button>
              <button
                type="button"
                onClick={() => setCohortOnly(true)}
                className={`px-2 py-1 rounded-md font-semibold border ${
                  cohortOnly ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {isVi ? 'Chỉ Pilot Cohort' : 'Pilot Cohort Only'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {progressRows.map((m) => {
              const srcMeta = SOURCE_LABELS[m.source];
              return (
                <div key={m.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[11px] font-semibold text-slate-600 leading-snug">
                      {isVi ? m.labelVi : m.labelEn}
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-bold font-mono-num text-[#0F294A]">
                      {m.availability === 'available' && m.actual !== null
                        ? `${m.actual} / ${m.target}`
                        : `${isVi ? 'Chưa khả dụng' : 'Unavailable'}`}
                    </span>
                    <span className="text-[10px] font-semibold text-[#1D4ED8]">
                      {m.pct !== null ? `${m.pct}%` : '—'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        m.availability === 'available' ? 'bg-[#1D4ED8]' : 'bg-slate-300'
                      }`}
                      style={{ width: `${m.pct ?? 0}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${srcMeta.cls}`}>
                      {isVi ? srcMeta.vi : srcMeta.en}
                    </span>
                    {m.note && (
                      <span className="text-[10px] text-slate-500 truncate max-w-full" title={m.note}>
                        {m.note}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-amber-950 inline-flex items-center gap-1.5">
                <Coffee className="w-4 h-4 text-amber-700 shrink-0" />
                {ROAR_COFFEE_PILOT_TEMPLATE.companyName}
              </div>
              <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
            </div>
            <p className="text-[11px] text-amber-900">
              {isVi ? ROAR_COFFEE_PILOT_TEMPLATE.noteVi : ROAR_COFFEE_PILOT_TEMPLATE.noteEn}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
              <div className="space-y-1 text-amber-950">
                <div className="font-bold">
                  {isVi ? 'Dữ liệu thực bắt buộc trước khi xác thực:' : 'Required Authorized Evidence:'}
                </div>
                {ROAR_COFFEE_PILOT_TEMPLATE.requiredRealDataFields.map((f) => (
                  <div key={f} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1 text-rose-950">
                <div className="font-bold">
                  {isVi ? 'Giới hạn chống giả định:' : 'Blocked Unverified Assumptions:'}
                </div>
                {ROAR_COFFEE_PILOT_TEMPLATE.unverifiedAssumptionsBlocked.map((f) => (
                  <div key={f} className="flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-700 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeView === 'lifecycle' && (
        <div className="overflow-x-auto min-w-0 max-w-full">
          <table className="w-full text-[11px] border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 px-2">{isVi ? 'Giai đoạn' : 'Stage'}</th>
                <th className="py-2 px-2">{isVi ? 'Phân hệ chính' : 'Module'}</th>
                <th className="py-2 px-2">{isVi ? 'Vai trò được phép' : 'Authorized Actors'}</th>
                <th className="py-2 pl-2">{isVi ? 'Bất biến bảo mật' : 'Security Invariant'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {BUSINESS_LIFECYCLE_GATES.map((g) => (
                <tr key={g.key}>
                  <td className="py-2 pr-2 font-mono text-slate-500">{g.step}</td>
                  <td className="py-2 px-2 font-semibold text-[#0F294A]">
                    {isVi ? g.vi : g.en}
                  </td>
                  <td className="py-2 px-2 font-mono text-slate-600">{g.primaryModule}</td>
                  <td className="py-2 px-2 text-slate-700">{g.authorizedActors}</td>
                  <td className="py-2 pl-2 text-emerald-800">{g.securityInvariant}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeView === 'safety' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {[
            { label: 'Environment', value: APP_ENV_INFO.env, safe: true },
            { label: 'Real Payments', value: String(APP_ENV_INFO.flags.realPaymentsEnabled), safe: !APP_ENV_INFO.flags.realPaymentsEnabled },
            { label: 'Real Escrow', value: String(APP_ENV_INFO.flags.realEscrowEnabled), safe: !APP_ENV_INFO.flags.realEscrowEnabled },
            { label: 'Real Factoring', value: String(APP_ENV_INFO.flags.realFactoringEnabled), safe: !APP_ENV_INFO.flags.realFactoringEnabled },
            { label: 'Real Credit Underwriting', value: String(APP_ENV_INFO.flags.realCreditUnderwritingEnabled), safe: !APP_ENV_INFO.flags.realCreditUnderwritingEnabled },
            { label: 'Demo Watermark', value: String(APP_ENV_INFO.flags.showDemoWatermark), safe: APP_ENV_INFO.flags.showDemoWatermark },
          ].map((item) => (
            <div
              key={item.label}
              className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                item.safe ? 'bg-emerald-50/70 border-emerald-200' : 'bg-amber-50 border-amber-200'
              }`}
            >
              <span className="font-semibold text-[#0F294A] inline-flex items-center gap-1.5 min-w-0">
                {item.safe ? (
                  <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                )}
                <span className="truncate">{item.label}</span>
              </span>
              <code className="font-mono font-bold text-[#0F294A] shrink-0">{item.value}</code>
            </div>
          ))}
        </div>
      )}

      {activeView === 'adapters' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="space-y-0.5">
              <div className="font-bold text-[#0F294A]">
                {isVi
                  ? `Kiểm tra Cấu hình & Sức khỏe (${allServiceAdapters.length} dịch vụ)`
                  : `Service Readiness & Health Matrix (${allServiceAdapters.length} services)`}
              </div>
              <p className="text-[11px] text-slate-600">
                {isVi
                  ? 'Chỉ hiển thị trạng thái và tên khóa còn thiếu — tuyệt đối không hiển thị giá trị secret. Khóa thương mại được kiểm soát ở phía máy chủ.'
                  : 'Displays lifecycle state and missing key names only — zero secret values exposed. Commercial locks are enforced server-side.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'core', 'pilot', 'commercial', 'ecosystem'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setServiceCategoryFilter(cat)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border capitalize ${
                    serviceCategoryFilter === cat
                      ? 'bg-[#0F294A] text-white border-[#0F294A]'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {healthMsg && (
            <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900 break-words">
              {healthMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredServiceAdapters.map((svc) => {
              const report =
                serviceReports[svc.id] ?? evaluateServiceAdapter(svc.id, clientEnvSnapshot);
              const badge = SERVICE_LIFECYCLE_LABELS[report.state];
              const isLockedCommercial = Boolean(svc.commercialLockFlag && !report.commercialLockEnabled);
              return (
                <div
                  key={svc.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2 text-xs min-w-0"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-[#0F294A] inline-flex items-center gap-1.5 min-w-0 max-w-full">
                        <Activity className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                        <span className="truncate">{svc.displayName}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        {svc.category} · retry:{svc.retryPolicy.maxRetries}
                        {svc.supportsIdempotency ? ' · idempotent' : ''}
                      </div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border shrink-0 whitespace-nowrap ${badge.tone}`}
                    >
                      {isVi ? badge.vi : badge.en}
                    </span>
                  </div>

                  {isLockedCommercial && (
                    <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded px-1.5 py-0.5">
                      <Lock className="w-3 h-3 shrink-0" />
                      {isVi ? `Khóa server: ${svc.commercialLockFlag}` : `Server lock: ${svc.commercialLockFlag}`}
                    </div>
                  )}

                  {report.missingRequired.length > 0 && (
                    <div className="text-[10px] text-slate-600 font-mono break-all">
                      {isVi ? 'Thiếu biến:' : 'Missing:'} {report.missingRequired.join(', ')}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const checked = evaluateServiceAdapter(
                          svc.id,
                          clientEnvSnapshot,
                          svc.commercialLockFlag ? 'operational' : undefined,
                        );
                        setServiceReports((prev) => ({ ...prev, [svc.id]: checked }));
                        setServiceAuditLog(getServiceAuditLog());
                        setHealthMsg(checked.message);
                      }}
                      className="flex-1 px-2 py-1 text-[11px] font-semibold bg-white border border-slate-300 rounded-lg hover:border-[#1D4ED8] whitespace-nowrap"
                    >
                      <RefreshCw className="w-3 h-3 inline mr-1" />
                      {isVi ? 'Kiểm tra cấu hình' : 'Probe Config'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const exec = getExecutableAdapter(svc.id);
                        const res = await exec.execute(clientEnvSnapshot, {
                          operation: 'health_ping',
                          entityType: 'service',
                          entityId: 'pilot_check',
                        });
                        setServiceAuditLog(getServiceAuditLog());
                        setHealthMsg(
                          res.replayed
                            ? `[Idempotent Replay] ${res.idempotencyKey}`
                            : `[${res.mode.toUpperCase()}] ${res.message}`,
                        );
                      }}
                      className="flex-1 px-2 py-1 text-[11px] font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] whitespace-nowrap"
                    >
                      {isVi ? 'Test Sandbox' : 'Sandbox Op'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ecosystem Sandbox Sync Controls */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <div className="text-xs font-bold text-[#0F294A]">
              {isVi
                ? 'Đồng bộ Idempotent Hệ sinh thái (Sandbox Only — liveSyncEnabled: false)'
                : 'Ecosystem Idempotent Sync (Sandbox Only — liveSyncEnabled: false)'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {adapters.map((a) => (
                <div
                  key={a.id}
                  className="p-2.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F294A] truncate">{a.displayName}</div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {isVi ? a.scopeSummaryVi : a.scopeSummaryEn}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = a.simulateSync('product', 'pilot_check');
                      setSyncHistory(getEcosystemSyncHistory());
                      setHealthMsg(res.replayed ? `[Idempotent Replay] ${res.externalRefId}` : res.message);
                    }}
                    className="px-2 py-1 text-[10px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] shrink-0"
                  >
                    {isVi ? 'Sync' : 'Sync'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {(serviceAuditLog.length > 0 || syncHistory.length > 0) && (
            <div className="text-[11px] space-y-1 pt-2 border-t border-slate-100">
              <div className="font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {isVi
                  ? `Nhật ký Kiểm tra & Đồng bộ đã che secret (${serviceAuditLog.length + syncHistory.length})`
                  : `Redacted Service & Sync Audit Log (${serviceAuditLog.length + syncHistory.length})`}
              </div>
              {serviceAuditLog.slice(0, 6).map((ev) => (
                <div key={ev.id} className="font-mono text-[10px] text-slate-600 break-all">
                  {ev.atIso.slice(11, 19)} · {ev.adapterId} · {ev.action} · {ev.state}
                </div>
              ))}
              {syncHistory.slice(0, 4).map((ev) => (
                <div key={ev.idempotencyKey} className="font-mono text-[10px] text-slate-500 break-all">
                  {ev.timestampIso.slice(11, 19)} · {ev.adapterId} · {ev.externalRefId}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeView === 'feedback' && (
        <div className="space-y-3 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <span>
              {isSignedIn
                ? isVi
                  ? 'Đã kết nối Firestore (/pilot_feedback) — phân quyền theo người gửi & Admin.'
                  : 'Connected to Firestore (/pilot_feedback) — tenant-isolated to reporter & Admin.'
                : isVi
                  ? 'Chế độ xem trước: đăng nhập để lưu phản hồi bền vững lên Firestore.'
                  : 'Preview mode: sign in to persist feedback records to Firestore.'}
            </span>
            {isSignedIn && (
              <button
                type="button"
                onClick={() => void refreshFeedback()}
                className="font-semibold text-[#1D4ED8] hover:underline"
              >
                {isVi ? 'Tải lại' : 'Reload'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <select
              value={fbCategory}
              onChange={(e) => setFbCategory(e.target.value as PilotFeedbackEntry['category'])}
              className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="workflow">Workflow</option>
              <option value="ux">UX / Mobile</option>
              <option value="data_quality">Data Quality</option>
              <option value="bug">Bug</option>
              <option value="security">Security</option>
            </select>
            <select
              value={fbSeverity}
              onChange={(e) => setFbSeverity(e.target.value as PilotFeedbackEntry['severity'])}
              className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
            <input
              type="text"
              value={fbModule}
              onChange={(e) => setFbModule(e.target.value)}
              placeholder="Affected module..."
              className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
            />
            <input
              type="url"
              value={fbAttachmentUrl}
              onChange={(e) => setFbAttachmentUrl(e.target.value)}
              placeholder="Optional HTTPS screenshot URL"
              className="px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
            />
          </div>
          <textarea
            value={fbSummary}
            onChange={(e) => setFbSummary(e.target.value)}
            rows={2}
            placeholder={
              isVi
                ? 'Mô tả lỗi hoặc góp ý nghiệm thu thí điểm (tối thiểu 8 ký tự)...'
                : 'Describe issue or pilot acceptance feedback (min 8 chars)...'
            }
            className="w-full p-2.5 border border-slate-300 rounded-lg bg-white"
          />
          {fbError && <div className="text-rose-700 font-medium">{fbError}</div>}
          {fbNotice && <div className="text-emerald-800 font-medium">{fbNotice}</div>}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={fbBusy}
              onClick={() => void handleSubmitFeedback()}
              className="px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1E3A5F] inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              {isVi ? 'Ghi nhận phản hồi' : 'Record Feedback'}
            </button>
            {feedbackList.length > 0 && (
              <button
                type="button"
                onClick={handleExportFeedback}
                className="px-3 py-1.5 font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-lg inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {isVi ? 'Xuất JSON' : 'Export JSON'}
              </button>
            )}
          </div>
          {feedbackList.length > 0 && (
            <div className="space-y-2">
              {feedbackList.map((f) => {
                const allowedNext = PILOT_FEEDBACK_TRANSITIONS[f.status] || [];
                return (
                  <div key={f.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-bold text-[#0F294A]">
                          [{f.category}/{f.severity}] {f.module}:
                        </span>{' '}
                        <span className="text-slate-700 break-words">{f.summary}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${FEEDBACK_STATUS_CLS[f.status]}`}>
                          {f.status}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {f.persisted ? 'saved' : 'draft'}
                        </span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 flex flex-wrap gap-3">
                      <span className="font-mono">{f.id}</span>
                      <span>org: {f.orgId}</span>
                      <span>audit: {f.auditHistory.length} event(s)</span>
                      {f.resolution && <span className="text-emerald-800">resolution: {f.resolution}</span>}
                    </div>
                    {isAdmin && f.persisted && allowedNext.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200">
                        <input
                          type="text"
                          value={resolutionDrafts[f.id] || ''}
                          onChange={(e) =>
                            setResolutionDrafts((prev) => ({ ...prev, [f.id]: e.target.value }))
                          }
                          placeholder={isVi ? 'Ghi chú xử lý / giải pháp...' : 'Operator note / resolution...'}
                          className="flex-1 min-w-[160px] px-2 py-1 text-[11px] border border-slate-300 rounded-md bg-white"
                        />
                        {allowedNext.map((next) => (
                          <button
                            key={next}
                            type="button"
                            disabled={fbBusy}
                            onClick={() => void handleTransitionStatus(f, next)}
                            className="px-2 py-1 text-[10px] font-semibold rounded-md bg-white border border-slate-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-50"
                          >
                            → {next}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeView === 'setup' && (
        isAdmin ? (
          <ProductionSetupWizard lang={lang} adminScopeKey={currentUid || 'admin'} />
        ) : (
          <div className="p-6 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {isVi
              ? 'Trình hướng dẫn Cấu hình Production (10 bước) chỉ dành cho Quản trị viên Hệ thống (Admin).'
              : 'The 10-step Production Setup Wizard is restricted to verified Platform Administrators.'}
          </div>
        )
      )}
    </section>
  );
}
