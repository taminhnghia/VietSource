import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  History,
  MessageSquare,
  Send,
  ShieldAlert,
  Truck,
  Users,
} from 'lucide-react';
import type { CurrencyCode, EscrowOrder, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface SmartTradeRoomProps {
  orders: EscrowOrder[];
  lang: LangCode;
  currency: CurrencyCode;
  roleView: 'buyer' | 'supplier' | 'admin';
}

const TRADE_STAGES = [
  { key: 'rfq', vi: '1. RFQ', en: '1. RFQ' },
  { key: 'quotation', vi: '2. Báo giá', en: '2. Quotation' },
  { key: 'negotiation', vi: '3. Đàm phán', en: '3. Negotiation' },
  { key: 'sample', vi: '4. Hàng mẫu', en: '4. Sample' },
  { key: 'contract', vi: '5. Hợp đồng', en: '5. Contract' },
  { key: 'payment', vi: '6. Thanh toán (Sandbox)', en: '6. Payment (Sandbox)' },
  { key: 'production', vi: '7. Sản xuất', en: '7. Production' },
  { key: 'inspection', vi: '8. Kiểm định QC', en: '8. Inspection' },
  { key: 'shipping', vi: '9. Vận chuyển', en: '9. Shipping' },
  { key: 'delivery', vi: '10. Giao hàng', en: '10. Delivery' },
  { key: 'completion', vi: '11. Hoàn tất', en: '11. Completion' },
  { key: 'review', vi: '12. Đánh giá', en: '12. Review' },
] as const;

interface RoomMessage {
  id: string;
  sender: string;
  role: 'buyer' | 'supplier' | 'admin';
  text: string;
  at: string;
}

interface QuoteRevision {
  version: string;
  unitPriceUsd: number;
  incoterm: string;
  leadDays: number;
  note: string;
  at: string;
}

function deriveActiveStageIndex(order: EscrowOrder | undefined): number {
  if (!order) return 2;
  switch (order.status) {
    case 'pending_deposit':
      return 5;
    case 'escrow_funded':
      return 6;
    case 'in_production':
      return 6;
    case 'shipped':
      return 8;
    case 'completed':
      return 10;
    case 'disputed':
      return 7;
    case 'refunded':
      return 10;
    default:
      return 2;
  }
}

export function SmartTradeRoom({ orders, lang, currency, roleView }: SmartTradeRoomProps) {
  const isVi = lang === 'vi';
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || 'demo_room');
  const activeOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || orders[0],
    [orders, selectedOrderId],
  );

  const stageIdx = deriveActiveStageIndex(activeOrder);
  const [chatInput, setChatInput] = useState('');
  const [disputeNote, setDisputeNote] = useState('');
  const [messages, setMessages] = useState<RoomMessage[]>([
    {
      id: 'm1',
      sender: activeOrder?.buyerName || 'Global Buyer',
      role: 'buyer',
      text: isVi
        ? 'Đề nghị xác nhận lịch sản xuất, tiêu chuẩn đóng gói xuất khẩu và mẫu nhãn riêng.'
        : 'Please confirm production schedule, export packing specs, and private-label artwork.',
      at: '09:15',
    },
    {
      id: 'm2',
      sender: activeOrder?.supplierName || 'Vietnam Factory',
      role: 'supplier',
      text: isVi
        ? 'Đã tiếp nhận thông số. Xưởng sẽ gửi ảnh mẫu Pre-Production trước khi chạy hàng loạt.'
        : 'Specs received. Factory will send Pre-Production sample photos prior to mass run.',
      at: '10:02',
    },
  ]);
  const [auditEvents, setAuditEvents] = useState<string[]>([
    isVi ? 'Khởi tạo Phòng Giao dịch Thông minh · Ghi nhận quyền theo vai trò' : 'Smart Trade Room initialized · Role-based view applied',
    isVi ? 'Trạng thái tài chính: Chế độ Sandbox (không thực hiện chuyển tiền thật)' : 'Financial state: Sandbox Mode (no real fund transfer)',
  ]);

  const quoteVersions: QuoteRevision[] = [
    {
      version: 'v1.0',
      unitPriceUsd: activeOrder ? Number((activeOrder.unitPriceUsd * 1.06).toFixed(2)) : 12.5,
      incoterm: activeOrder?.incoterm || 'FOB',
      leadDays: 28,
      note: isVi ? 'Báo giá sơ bộ ban đầu' : 'Initial baseline quote',
      at: 'Day 1',
    },
    {
      version: 'v2.0',
      unitPriceUsd: activeOrder?.unitPriceUsd || 11.8,
      incoterm: activeOrder?.incoterm || 'FOB',
      leadDays: 21,
      note: isVi ? 'Phiên bản chốt sau đàm phán MOQ' : 'Revised after MOQ negotiation',
      at: 'Day 3',
    },
  ];

  const handleSend = () => {
    const clean = chatInput.trim();
    if (!clean) return;
    const now = new Date().toLocaleTimeString(isVi ? 'vi-VN' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setMessages((prev) => [
      ...prev,
      {
        id: `m_${Date.now()}`,
        sender:
          roleView === 'admin'
            ? isVi
              ? 'Điều phối viên Sàn'
              : 'Platform Moderator'
            : roleView === 'supplier'
              ? activeOrder?.supplierName || 'Supplier'
              : activeOrder?.buyerName || 'Buyer',
        role: roleView,
        text: clean,
        at: now,
      },
    ]);
    setAuditEvents((prev) => [
      `${now} — ${isVi ? 'Tin nhắn mới trong phòng giao dịch' : 'New trade room message'} (${roleView})`,
      ...prev,
    ]);
    setChatInput('');
  };

  const handleRaiseDisputePreview = () => {
    const clean = disputeNote.trim();
    if (!clean) return;
    const now = new Date().toLocaleTimeString(isVi ? 'vi-VN' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setAuditEvents((prev) => [
      `${now} — ${isVi ? '[Sandbox] Đã ghi nhận khiếu nại thử nghiệm:' : '[Sandbox] Test dispute logged:'} ${clean}`,
      ...prev,
    ]);
    setDisputeNote('');
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold text-[#0F294A] inline-flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-[#1D4ED8]" />
              {isVi ? 'Phòng Giao dịch Thông minh (Smart Trade Room)' : 'Smart Trade Room'}
            </h3>
            <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
          </div>
          <p className="text-xs text-slate-600">
            {isVi
              ? 'Không gian làm việc thống nhất 12 giai đoạn từ RFQ đến đánh giá sau giao hàng. Các bước thanh toán/ký quỹ đang chạy ở chế độ Sandbox.'
              : 'Unified 12-stage transaction workspace from RFQ to post-delivery review. Payment/escrow transitions run in Sandbox mode.'}
          </p>
        </div>

        {orders.length > 0 && (
          <select
            aria-label={isVi ? 'Chọn đơn hàng' : 'Select order'}
            value={activeOrder?.id || ''}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            className="px-3 py-1.5 text-xs font-mono-num font-semibold border border-slate-300 rounded-lg bg-slate-50"
          >
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.orderCode} · {o.productTitle.slice(0, 32)}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* 12-Stage Unified Pipeline */}
      <div className="overflow-x-auto pb-2">
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 min-w-[680px]">
          {TRADE_STAGES.map((stage, idx) => {
            const done = idx < stageIdx;
            const current = idx === stageIdx;
            return (
              <div
                key={stage.key}
                className={`p-2 rounded-lg border text-[10px] font-semibold leading-tight text-center ${
                  current
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : done
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                {isVi ? stage.vi : stage.en}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Conversation & Counter-offer History */}
        <div className="lg:col-span-5 border border-slate-200 rounded-xl p-3.5 space-y-3 bg-slate-50/40">
          <div className="flex items-center justify-between text-xs font-bold text-[#0F294A]">
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {isVi ? 'Trao đổi & đàm phán' : 'Negotiation Thread'}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-normal text-slate-500">
              <Users className="w-3 h-3" />
              {isVi ? `Quyền: ${roleView}` : `Role: ${roleView}`}
            </span>
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {messages.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 mb-0.5">
                  <span className="font-semibold text-[#0F294A]">{m.sender}</span>
                  <span className="font-mono-num">{m.at}</span>
                </div>
                <p className="text-slate-700 leading-relaxed">{m.text}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={isVi ? 'Ghi chú / phản hồi trong phòng...' : 'Send a trade room message...'}
              className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <button
              type="button"
              onClick={handleSend}
              className="px-3 py-1.5 bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF]"
              aria-label={isVi ? 'Gửi' : 'Send'}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quote Version History & Docs */}
        <div className="lg:col-span-4 border border-slate-200 rounded-xl p-3.5 space-y-3">
          <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-[#0284C7]" />
            {isVi ? 'Lịch sử phiên bản báo giá' : 'Quotation Version History'}
          </div>
          <div className="space-y-2">
            {quoteVersions.map((q) => (
              <div key={q.version} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <div className="flex items-center justify-between font-mono-num">
                  <span className="font-bold text-[#1D4ED8]">{q.version}</span>
                  <span className="font-semibold text-[#0F294A]">{formatMoney(q.unitPriceUsd, currency)}</span>
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  {q.incoterm} · {q.leadDays} {isVi ? 'ngày' : 'days'} · {q.note}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              {isVi ? 'Chứng từ & vận đơn' : 'Documents & Tracking'}
            </div>
            <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
              <Truck className="w-3 h-3 text-slate-400" />
              {activeOrder?.trackingNumber
                ? `B/L: ${activeOrder.trackingNumber}`
                : isVi
                  ? 'Chưa cập nhật số vận đơn'
                  : 'Tracking number pending'}
            </div>
            <div className="flex flex-wrap gap-1">
              {(activeOrder?.tradeDocs && activeOrder.tradeDocs.length > 0
                ? activeOrder.tradeDocs
                : ['Proforma Invoice', 'Packing List (Draft)', 'C/O Checklist']
              ).map((docName) => (
                <span
                  key={docName}
                  className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800"
                >
                  <CheckCircle2 className="w-2.5 h-2.5 inline mr-1" />
                  {docName}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Dispute & Audit Timeline */}
        <div className="lg:col-span-3 border border-slate-200 rounded-xl p-3.5 space-y-3">
          <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            {isVi ? 'Nhật ký kiểm toán (Audit)' : 'Audit Timeline'}
          </div>
          <ul className="space-y-1.5 max-h-36 overflow-y-auto text-[11px] text-slate-600">
            {auditEvents.map((ev, i) => (
              <li key={i} className="p-2 rounded bg-slate-50 border border-slate-100 leading-snug">
                {ev}
              </li>
            ))}
          </ul>

          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <div className="text-[11px] font-bold text-amber-800 inline-flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" />
              {isVi ? 'Ghi nhận tranh chấp (Sandbox)' : 'Log Dispute (Sandbox)'}
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={disputeNote}
                onChange={(e) => setDisputeNote(e.target.value)}
                placeholder={isVi ? 'Lý do...' : 'Reason...'}
                className="flex-1 min-w-0 px-2 py-1 text-[11px] border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={handleRaiseDisputePreview}
                className="px-2 py-1 text-[11px] font-semibold bg-amber-100 text-amber-900 rounded-lg hover:bg-amber-200"
              >
                <AlertTriangle className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
