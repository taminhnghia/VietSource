import { useMemo, useState } from 'react';
import {
  Activity,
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
  buildPilotProgressSnapshot,
  BUSINESS_LIFECYCLE_GATES,
  ROAR_COFFEE_PILOT_TEMPLATE,
  validatePilotFeedback,
  type PilotFeedbackEntry,
} from '../lib/pilotGovernance';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface MarketPilotCenterProps {
  lang: LangCode;
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  orders: EscrowOrder[];
  users: UserProfile[];
  rfqsCount?: number;
  currentUid?: string;
}

export function MarketPilotCenter({
  lang,
  suppliers,
  products,
  orders,
  users,
  rfqsCount = 0,
  currentUid = 'demo',
}: MarketPilotCenterProps) {
  const isVi = lang === 'vi';
  const [activeView, setActiveView] = useState<'targets' | 'lifecycle' | 'safety' | 'adapters' | 'feedback'>('targets');
  const [syncHistory, setSyncHistory] = useState<EcosystemSyncResult[]>(() => getEcosystemSyncHistory());
  const [healthMsg, setHealthMsg] = useState<string | null>(null);

  const [fbCategory, setFbCategory] = useState<PilotFeedbackEntry['category']>('workflow');
  const [fbSeverity, setFbSeverity] = useState<PilotFeedbackEntry['severity']>('medium');
  const [fbModule, setFbModule] = useState('SmartTradeRoom');
  const [fbSummary, setFbSummary] = useState('');
  const [fbError, setFbError] = useState<string | null>(null);
  const [feedbackList, setFeedbackList] = useState<PilotFeedbackEntry[]>([]);

  const adapters = useMemo(() => listEcosystemAdapters(), []);

  const progressRows = useMemo(() => {
    const manufacturersCount = suppliers.filter(
      (s) => s.supplierType === 'direct_manufacturer' || s.supplierType === 'oem_odm_factory' || s.oemOdm,
    ).length;
    const completedSandboxWorkflows = orders.filter(
      (o) => o.status === 'completed' || o.status === 'shipped',
    ).length;
    return buildPilotProgressSnapshot({
      suppliersCount: suppliers.length,
      manufacturersCount,
      buyersCount: users.filter((u) => u.role === 'buyer').length,
      serviceProvidersCount: 0,
      sourcingPartnersCount: 0,
      productsCount: products.length,
      rfqsCount,
      completedSandboxWorkflows,
    });
  }, [suppliers, products, orders, users, rfqsCount]);

  const handleSubmitFeedback = () => {
    const res = validatePilotFeedback({
      category: fbCategory,
      severity: fbSeverity,
      module: fbModule,
      summary: fbSummary,
      reporterUid: currentUid,
    });
    if (!res.ok || !res.entry) {
      setFbError(res.error || 'Invalid feedback entry.');
      return;
    }
    setFbError(null);
    setFeedbackList((prev) => [res.entry!, ...prev.slice(0, 19)]);
    setFbSummary('');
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
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm sm:text-base font-bold text-[#0F294A] inline-flex items-center gap-2">
              <Flag className="w-4 h-4 text-[#1D4ED8]" />
              {isVi
                ? 'Trung tâm Kiểm soát, Nghiệm thu Nghiệp vụ & Thí điểm Thị trường (V5.8–V5.9 RC1)'
                : 'Platform Control Center, Business Acceptance & Market Pilot (V5.8–V5.9 RC1)'}
            </h2>
            <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
          </div>
          <p className="text-xs text-slate-600">
            {isVi
              ? 'Tách bạch rõ mục tiêu thí điểm (Target) và số liệu thực lưu trên Firestore. Mọi cổng thanh toán, giải ngân và AI trả phí đang bị khóa an toàn.'
              : 'Explicitly separates pilot target goals from persisted Firestore counts. Live payments, escrow, payouts, and paid AI remain locked.'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
        {(
          [
            { id: 'targets', vi: 'Mục tiêu Pilot', en: 'Pilot Targets' },
            { id: 'lifecycle', vi: '19 bước Nghiệp vụ', en: '19-Stage Lifecycle' },
            { id: 'safety', vi: 'Khóa An toàn & Flags', en: 'Safety & Flags' },
            { id: 'adapters', vi: 'Sức khỏe Hệ sinh thái', en: 'Ecosystem Health' },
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {progressRows.map((m) => (
              <div key={m.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-600">
                  {isVi ? m.labelVi : m.labelEn}
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-base font-bold font-mono-num text-[#0F294A]">
                    {m.actual} / {m.target}
                  </span>
                  <span className="text-[10px] font-semibold text-[#1D4ED8]">{m.pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] transition-all"
                    style={{ width: `${m.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-amber-950 inline-flex items-center gap-1.5">
                <Coffee className="w-4 h-4 text-amber-700" />
                {ROAR_COFFEE_PILOT_TEMPLATE.companyName}
              </div>
              <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
            </div>
            <p className="text-[11px] text-amber-900">
              {isVi ? ROAR_COFFEE_PILOT_TEMPLATE.noteVi : ROAR_COFFEE_PILOT_TEMPLATE.noteEn}
            </p>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-1 text-[11px] text-amber-950">
              {ROAR_COFFEE_PILOT_TEMPLATE.requiredRealDataFields.map((f) => (
                <li key={f} className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeView === 'lifecycle' && (
        <div className="overflow-x-auto">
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
              <span className="font-semibold text-[#0F294A] inline-flex items-center gap-1.5">
                {item.safe ? (
                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                )}
                {item.label}
              </span>
              <code className="font-mono font-bold text-[#0F294A]">{item.value}</code>
            </div>
          ))}
        </div>
      )}

      {activeView === 'adapters' && (
        <div className="space-y-3">
          {healthMsg && (
            <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900">
              {healthMsg}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {adapters.map((a) => (
              <div key={a.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-[#0284C7]" />
                    {a.displayName}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">retry:{a.retryPolicy.maxRetries}</span>
                </div>
                <div className="text-[11px] text-slate-600">{isVi ? a.scopeSummaryVi : a.scopeSummaryEn}</div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const h = a.checkHealth();
                      setHealthMsg(h.detail);
                    }}
                    className="flex-1 px-2 py-1 text-[11px] font-semibold bg-white border border-slate-300 rounded-lg hover:border-[#1D4ED8]"
                  >
                    <RefreshCw className="w-3 h-3 inline mr-1" />
                    {isVi ? 'Kiểm sức khỏe' : 'Health'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const res = a.simulateSync('product', 'pilot_check');
                      setSyncHistory(getEcosystemSyncHistory());
                      setHealthMsg(res.replayed ? `[Idempotent Replay] ${res.externalRefId}` : res.message);
                    }}
                    className="flex-1 px-2 py-1 text-[11px] font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF]"
                  >
                    {isVi ? 'Test Idempotent' : 'Simulate Sync'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          {syncHistory.length > 0 && (
            <div className="text-[11px] space-y-1 pt-2 border-t border-slate-100">
              <div className="font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {isVi ? `Nhật ký đồng bộ Sandbox (${syncHistory.length})` : `Sandbox Event Audit (${syncHistory.length})`}
              </div>
              {syncHistory.slice(0, 5).map((ev) => (
                <div key={ev.idempotencyKey} className="font-mono text-slate-600">
                  {ev.timestampIso.slice(11, 19)} · {ev.adapterId} · {ev.externalRefId}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeView === 'feedback' && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
            </select>
            <input
              type="text"
              value={fbModule}
              onChange={(e) => setFbModule(e.target.value)}
              placeholder="Module..."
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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSubmitFeedback}
              className="px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1E3A5F] inline-flex items-center gap-1.5"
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
            <div className="space-y-1.5">
              {feedbackList.map((f) => (
                <div key={f.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#0F294A]">[{f.category}/{f.severity}] {f.module}:</span>{' '}
                    <span className="text-slate-700">{f.summary}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">{f.id}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
