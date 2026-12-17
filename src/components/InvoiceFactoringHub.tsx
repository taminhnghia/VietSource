import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Banknote,
  CheckCircle2,
  Clock,
  FileCheck2,
  Landmark,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  CurrencyCode,
  EscrowOrder,
  FactoringStatus,
  InvoiceFactoringRequest,
  LangCode,
  SupplierStorefront,
} from '../types';
import { formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  createInvoiceFactoringRequest,
  getDemoFactoringRequests,
  reviewInvoiceFactoringAsAdmin,
  subscribeToInvoiceFactorings,
} from '../services/tradeService';

interface InvoiceFactoringHubProps {
  orders: EscrowOrder[];
  mySuppliers: SupplierStorefront[];
  lang: LangCode;
  currency: CurrencyCode;
}

export function InvoiceFactoringHub({
  orders,
  mySuppliers,
  lang,
  currency,
}: InvoiceFactoringHubProps) {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';

  const [liveRequests, setLiveRequests] = useState<InvoiceFactoringRequest[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('custom');
  const [orderCode, setOrderCode] = useState('VS-2026-9120');
  const [buyerName, setBuyerName] = useState('EuroFoods Import B.V. (Hà Lan)');
  const [invoiceTotalUsd, setInvoiceTotalUsd] = useState(42000);
  const [advancePct, setAdvancePct] = useState(80);
  const [termDays, setTermDays] = useState<30 | 60>(30);
  const [blTrackingRef, setBlTrackingRef] = useState('MAEU-2612-CATLAI-7712');
  const [qcPassed, setQcPassed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!user) {
      setLiveRequests([]);
      return;
    }
    return subscribeToInvoiceFactorings(user.uid, isAdmin, setLiveRequests);
  }, [user, isAdmin]);

  const displayedRequests = useMemo(() => {
    const demos = getDemoFactoringRequests();
    return [...liveRequests, ...demos];
  }, [liveRequests]);

  const eligibleOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === 'escrow_funded' ||
          o.status === 'in_production' ||
          o.status === 'shipped' ||
          o.status === 'completed',
      ),
    [orders],
  );

  const handleSelectOrder = (nextOrderId: string) => {
    setSelectedOrderId(nextOrderId);
    const found = eligibleOrders.find((o) => o.id === nextOrderId);
    if (found) {
      setOrderCode(found.orderCode);
      setBuyerName(found.buyerName);
      setInvoiceTotalUsd(found.totalUsd);
      setBlTrackingRef(found.trackingNumber || `BL-${found.orderCode}`);
    }
  };

  const feePct = termDays === 60 ? 2.1 : 1.2;
  const advanceAmountUsd = Number(((invoiceTotalUsd * advancePct) / 100).toFixed(2));
  const feeUsd = Number(((advanceAmountUsd * feePct) / 100).toFixed(2));
  const netDisbursementUsd = Math.max(0, Number((advanceAmountUsd - feeUsd).toFixed(2)));

  const handleApplyFactoring = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    const activeSup = mySuppliers[0];
    setSubmitting(true);
    setNotice(null);
    try {
      const created = await createInvoiceFactoringRequest({
        orderId: selectedOrderId === 'custom' ? `ord_${Date.now().toString(36)}` : selectedOrderId,
        orderCode: orderCode.trim() || 'VS-2026-EXP',
        supplierId: activeSup?.id || 'sup_direct_factory',
        supplierName:
          activeSup?.companyName ||
          user.displayName ||
          (isVi ? 'Nhà máy Xuất khẩu Việt Nam' : 'Vietnam Export Factory'),
        buyerName: buyerName.trim() || 'Global Importer',
        invoiceTotalUsd,
        advancePct,
        termDays,
        blTrackingRef: blTrackingRef.trim(),
        qcPassed,
      });
      setNotice({
        ok: true,
        text: isVi
          ? `Đã nộp hồ sơ chiết khấu hóa đơn ${created.orderCode} — Dự kiến giải ngân ${formatMoney(created.netDisbursementUsd, currency)} trong 24 giờ!`
          : `Submitted factoring application for ${created.orderCode} — Net advance ${formatMoney(created.netDisbursementUsd, currency)} within 24h!`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Factoring submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminAction = async (
    req: InvoiceFactoringRequest,
    nextStatus: 'approved' | 'disbursed' | 'settled' | 'rejected',
  ) => {
    if (req.isDemo) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Đây là hồ sơ minh họa. Hãy nộp hồ sơ mới ở biểu mẫu bên trái để thẩm định trực tiếp.'
          : 'This is a showcase record. Submit a live application on the left to review in Firestore.',
      });
      return;
    }
    setSubmitting(true);
    setNotice(null);
    try {
      const noteMap: Record<typeof nextStatus, string> = {
        approved: isVi
          ? 'Đã duyệt hạn mức chiết khấu sau đối chiếu B/L & chứng thư QC.'
          : 'Approved after B/L and QC certificate verification.',
        disbursed: isVi
          ? 'Đã giải ngân chuyển khoản về tài khoản nhà máy trong 24 giờ.'
          : 'Funds disbursed to factory bank account within 24h.',
        settled: isVi
          ? 'Đã tất toán hoàn tất khi đơn hàng ký quỹ Escrow thanh toán.'
          : 'Settled automatically upon Escrow release.',
        rejected: isVi
          ? 'Cần bổ sung vận đơn B/L bản gốc hoặc chứng nhận kiểm định QC.'
          : 'Additional original B/L or QC certificate required.',
      };
      await reviewInvoiceFactoringAsAdmin(req.id, nextStatus, noteMap[nextStatus]);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã cập nhật trạng thái hồ sơ ${req.orderCode}.`
          : `Updated status for ${req.orderCode}.`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Status update failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const statusMeta = (status: FactoringStatus) => {
    if (status === 'disbursed') {
      return {
        label: isVi ? 'Đã giải ngân 24h' : 'Disbursed (24h)',
        color: 'text-emerald-700',
        bg: 'bg-emerald-50 border-emerald-200',
      };
    }
    if (status === 'approved') {
      return {
        label: isVi ? 'Đã duyệt hạn mức' : 'Approved',
        color: 'text-[#1D4ED8]',
        bg: 'bg-[#EFF6FF] border-[#BFDBFE]',
      };
    }
    if (status === 'settled') {
      return {
        label: isVi ? 'Đã tất toán' : 'Settled',
        color: 'text-slate-700',
        bg: 'bg-slate-100 border-slate-200',
      };
    }
    if (status === 'rejected') {
      return {
        label: isVi ? 'Cần bổ sung hồ sơ' : 'Action Required',
        color: 'text-red-700',
        bg: 'bg-red-50 border-red-200',
      };
    }
    return {
      label: isVi ? 'Chờ thẩm định B/L' : 'Under B/L Review',
      color: 'text-amber-700',
      bg: 'bg-amber-50 border-amber-200',
    };
  };

  return (
    <div className="space-y-6">
      {/* Executive Banner & 3-Metric Strip */}
      <div className="bg-gradient-to-br from-white via-[#F9FBFF] to-[#EEF5FF] border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
              <Landmark className="w-3.5 h-3.5" />
              {isVi
                ? 'Tài trợ Chuỗi cung ứng & Chiết khấu Hóa đơn Xuất khẩu'
                : 'Export Invoice Factoring & Working Capital Hub'}
            </div>
            <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
              {isVi
                ? 'Ứng vốn tức thời tới 80% giá trị đơn hàng ký quỹ ngay khi giao tàu'
                : 'Unlock Up to 80% Working Capital Within 24h After QC & Shipment'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              {isVi
                ? 'Giải quyết nút thắt dòng tiền cho nhà máy Việt Nam trên các đơn hàng Net-30 / Net-60 hoặc L/C trả chậm. Tự động đối soát đơn hàng ký quỹ Escrow & vận đơn B/L, không cần tài sản thế chấp.'
                : 'Turn 30–60 day export receivables into instant factory cash flow backed by verified VietSource Escrow orders and Bill of Lading.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white border border-slate-200/90 rounded-xl p-4">
            <div className="text-[11px] font-medium text-slate-500">
              {isVi ? 'Tỷ lệ ứng vốn tối đa' : 'Maximum Advance Ratio'}
            </div>
            <div className="mt-1 text-xl font-bold font-mono-num text-[#0F294A]">
              80% <span className="text-xs font-normal text-slate-500">{isVi ? 'giá trị hóa đơn' : 'of invoice'}</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-xl p-4">
            <div className="text-[11px] font-medium text-slate-500">
              {isVi ? 'Biểu phí chiết khấu minh bạch' : 'Transparent Flat Factoring Fee'}
            </div>
            <div className="mt-1 text-xl font-bold font-mono-num text-[#1D4ED8]">
              1.2% <span className="text-xs font-normal text-slate-500">/ 30 {isVi ? 'ngày' : 'days'} · 2.1% / 60 {isVi ? 'ngày' : 'days'}</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-xl p-4">
            <div className="text-[11px] font-medium text-slate-500">
              {isVi ? 'Tốc độ giải ngân' : 'Disbursement SLA'}
            </div>
            <div className="mt-1 text-xl font-bold font-mono-num text-[#0284C7]">
              24 {isVi ? 'giờ' : 'hours'}{' '}
              <span className="text-xs font-normal text-slate-500">
                {isVi ? 'sau B/L & chứng thư QC' : 'post B/L & QC pass'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 border ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Main Split: Simulator & Application Form (5 cols) + Live Factoring Ledger (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleApplyFactoring}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_4px_20px_rgba(15,41,74,0.03)]"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F294A] pb-3 border-b border-slate-100">
            <Banknote className="w-4 h-4 text-[#1D4ED8]" />
            {isVi ? 'Nộp hồ sơ Chiết khấu & Ứng vốn' : 'Apply for 80% Invoice Advance'}
          </div>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Chọn đơn hàng ký quỹ Escrow đủ điều kiện' : 'Select Eligible Escrow Order'}
            </span>
            <select
              value={selectedOrderId}
              onChange={(e) => handleSelectOrder(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="custom">
                {isVi ? '— Nhập mã hợp đồng / hóa đơn xuất khẩu mới —' : '— Enter custom export contract / invoice —'}
              </option>
              {eligibleOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderCode} · {o.buyerName} ({formatMoney(o.totalUsd, currency)})
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Mã đơn / Hóa đơn' : 'Invoice / Order Code'}
              </span>
              <input
                type="text"
                required
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Giá trị hóa đơn (USD)' : 'Invoice Value (USD)'}
              </span>
              <input
                type="number"
                min={500}
                step={500}
                required
                value={invoiceTotalUsd}
                onChange={(e) => setInvoiceTotalUsd(Math.max(500, Number(e.target.value) || 500))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Bên nhập khẩu (Buyer)' : 'Importer / Buyer Name'}
            </span>
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Số vận đơn đường biển (Bill of Lading / AWB)' : 'Bill of Lading (B/L) Reference'}
            </span>
            <input
              type="text"
              required
              value={blTrackingRef}
              onChange={(e) => setBlTrackingRef(e.target.value)}
              placeholder="MAEU-2612-CATLAI-..."
              className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
            />
          </label>

          {/* Advance Slider */}
          <label className="block text-xs">
            <div className="flex justify-between mb-1">
              <span className="font-semibold text-slate-700">
                {isVi ? 'Tỷ lệ muốn ứng trước' : 'Advance Percentage'}
              </span>
              <span className="font-mono-num font-bold text-[#1D4ED8]">{advancePct}%</span>
            </div>
            <input
              type="range"
              min={20}
              max={80}
              step={5}
              value={advancePct}
              onChange={(e) => setAdvancePct(Number(e.target.value))}
              className="w-full accent-[#1D4ED8]"
            />
          </label>

          {/* Term Selector */}
          <div className="grid grid-cols-2 gap-2">
            {([30, 60] as const).map((days) => {
              const active = termDays === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => setTermDays(days)}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#0F294A]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold">
                    {isVi ? `Kỳ hạn ${days} ngày` : `${days}-Day Term`}
                  </div>
                  <div className="text-[11px] font-mono-num text-[#1D4ED8]">
                    {isVi ? 'Phí trọn gói' : 'Flat fee'} {days === 30 ? '1.2%' : '2.1%'}
                  </div>
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={qcPassed}
              onChange={(e) => setQcPassed(e.target.checked)}
              className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#2563EB]"
            />
            <span>
              {isVi
                ? 'Đơn hàng đã đạt kiểm định QC trước khi xuất xưởng (SGS / Intertek / VietSource)'
                : 'Shipment has passed pre-shipment QC inspection'}
            </span>
          </label>

          {/* Live Financial Breakdown */}
          <div className="bg-[#F8FAFC] border border-[#DCE7F7] rounded-xl p-4 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>{isVi ? `Số tiền ứng (${advancePct}%)` : `Gross Advance (${advancePct}%)`}</span>
              <span className="font-mono-num font-semibold text-[#0F294A]">
                {formatMoney(advanceAmountUsd, currency)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>
                {isVi ? `Phí chiết khấu (${feePct}% / ${termDays} ngày)` : `Factoring Fee (${feePct}% / ${termDays}d)`}
              </span>
              <span className="font-mono-num text-slate-700">
                -{formatMoney(feeUsd, currency)}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
              <span className="font-bold text-[#0F294A]">
                {isVi ? 'Thực nhận về tài khoản (24h)' : 'Net Cash Disbursed (24h)'}
              </span>
              <span className="text-base font-bold font-mono-num text-[#1D4ED8]">
                {formatMoney(netDisbursementUsd, currency)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors shadow-xs disabled:opacity-50"
          >
            {submitting
              ? isVi
                ? 'Đang gửi hồ sơ thẩm định...'
                : 'Submitting application...'
              : isVi
                ? 'Gửi Hồ sơ Ứng vốn Xuất khẩu ngay'
                : 'Submit Factoring Application'}
          </button>
        </form>

        {/* Right: Factoring Ledger & Admin Approval Queue */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#1D4ED8]" />
              {isVi
                ? `Hồ sơ Chiết khấu Hóa đơn (${displayedRequests.length})`
                : `Factoring Applications (${displayedRequests.length})`}
            </h3>
            {isAdmin && (
              <span className="text-[11px] font-semibold text-[#1D4ED8]">
                {isVi ? 'Chế độ Thẩm định Quản trị' : 'Admin Underwriting Active'}
              </span>
            )}
          </div>

          {displayedRequests.map((req) => {
            const st = statusMeta(req.status);
            return (
              <article
                key={req.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-[0_2px_10px_rgba(15,41,74,0.03)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono-num font-bold text-[#1D4ED8]">
                        {req.orderCode}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-xs font-semibold text-[#0F294A]">
                        {req.supplierName}
                      </span>
                      {req.isDemo && (
                        <span className="text-[10px] font-medium text-slate-400">
                          ({isVi ? 'Mẫu' : 'Sample'})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {isVi ? 'Người mua:' : 'Buyer:'} {req.buyerName} · B/L:{' '}
                      <span className="font-mono-num text-slate-800">{req.blTrackingRef || '—'}</span>
                    </p>
                  </div>

                  <span
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border ${st.bg} ${st.color}`}
                  >
                    {st.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#F8FAFC] border border-slate-100 rounded-xl p-3 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-500">
                      {isVi ? 'Giá trị hóa đơn' : 'Invoice Value'}
                    </div>
                    <div className="font-mono-num font-bold text-[#0F294A]">
                      {formatMoney(req.invoiceTotalUsd, currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">
                      {isVi ? `Ứng (${req.advancePct}%)` : `Advance (${req.advancePct}%)`}
                    </div>
                    <div className="font-mono-num font-bold text-[#0F294A]">
                      {formatMoney(req.advanceAmountUsd, currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">
                      {isVi ? `Phí (${req.feePct}% / ${req.termDays}n)` : `Fee (${req.feePct}% / ${req.termDays}d)`}
                    </div>
                    <div className="font-mono-num text-slate-700">
                      {formatMoney(req.feeUsd, currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">
                      {isVi ? 'Thực giải ngân' : 'Net Payout'}
                    </div>
                    <div className="font-mono-num font-bold text-[#1D4ED8]">
                      {formatMoney(req.netDisbursementUsd, currency)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="inline-flex items-center gap-1.5">
                    {req.qcPassed ? (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                    )}
                    <span>
                      {req.reviewNotes ||
                        (req.qcPassed
                          ? isVi
                            ? 'Đã đính kèm chứng thư QC đạt chuẩn · Chờ đối soát giải ngân.'
                            : 'Pre-shipment QC verified · Ready for underwriting.'
                          : isVi
                            ? 'Đang chờ cập nhật biên bản kiểm định QC.'
                            : 'Awaiting QC pass certificate.')}
                    </span>
                  </div>

                  {isAdmin && !req.isDemo && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {req.status === 'pending' && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleAdminAction(req, 'approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE]"
                        >
                          <BadgeCheck className="w-3.5 h-3.5" />
                          {isVi ? 'Duyệt' : 'Approve'}
                        </button>
                      )}
                      {(req.status === 'pending' || req.status === 'approved') && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleAdminAction(req, 'disbursed')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          {isVi ? 'Giải ngân 24h' : 'Disburse'}
                        </button>
                      )}
                      {req.status === 'disbursed' && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleAdminAction(req, 'settled')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200"
                        >
                          {isVi ? 'Tất toán' : 'Settle'}
                        </button>
                      )}
                      {req.status === 'pending' && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleAdminAction(req, 'rejected')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          {isVi ? 'Từ chối' : 'Reject'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
