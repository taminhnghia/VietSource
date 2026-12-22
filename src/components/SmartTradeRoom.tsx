import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  History,
  Lock,
  MessageSquare,
  Plus,
  Send,
  ShieldAlert,
  Truck,
  Users,
} from 'lucide-react';
import type { CurrencyCode, EscrowOrder, Incoterm, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';
import { DataProvenanceBadge } from './DataProvenanceBadge';
import { useAuth } from '../context/AuthContext';
import {
  addTradeRoomQuoteRevision,
  appendTradeRoomAudit,
  deriveRoomIdForOrder,
  deriveStageFromOrder,
  ensureTradeRoom,
  postTradeRoomMessage,
  subscribeTradeRoom,
  subscribeTradeRoomAudits,
  subscribeTradeRoomMessages,
  subscribeTradeRoomQuotes,
  TRADE_ROOM_STAGES,
  TradeRoomAuditEvent,
  TradeRoomMessage,
  TradeRoomQuoteRevision,
  TradeRoomRecord,
  TradeRoomStage,
  updateTradeRoomMeta,
} from '../services/tradeRoomService';

interface SmartTradeRoomProps {
  orders: EscrowOrder[];
  lang: LangCode;
  currency: CurrencyCode;
  roleView: 'buyer' | 'supplier' | 'admin';
}

export function SmartTradeRoom({ orders, lang, currency, roleView }: SmartTradeRoomProps) {
  const { user } = useAuth();
  const isVi = lang === 'vi';
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || 'demo_room');
  const activeOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || orders[0],
    [orders, selectedOrderId],
  );

  // Room-scoped state (explicitly reset on order change to eliminate cross-order leakage)
  const [roomDoc, setRoomDoc] = useState<TradeRoomRecord | null>(null);
  const [messages, setMessages] = useState<TradeRoomMessage[]>([]);
  const [quotes, setQuotes] = useState<TradeRoomQuoteRevision[]>([]);
  const [audits, setAudits] = useState<TradeRoomAuditEvent[]>([]);
  const [syncMode, setSyncMode] = useState<'firestore' | 'sandbox'>('sandbox');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [chatInput, setChatInput] = useState('');
  const [disputeNote, setDisputeNote] = useState('');
  const [splitTag, setSplitTag] = useState('');
  const [partialNote, setPartialNote] = useState('');
  const [newQuotePrice, setNewQuotePrice] = useState('');
  const [newQuoteDays, setNewQuoteDays] = useState('21');
  const [newQuoteIncoterm, setNewQuoteIncoterm] = useState<Incoterm>('FOB');
  const [showQuoteForm, setShowQuoteForm] = useState(false);

  const isParticipant = Boolean(
    user &&
      activeOrder &&
      (roleView === 'admin' ||
        activeOrder.buyerUid === user.uid ||
        activeOrder.supplierOwnerUid === user.uid),
  );

  // Reset room state cleanly whenever selected order changes
  useEffect(() => {
    setRoomDoc(null);
    setMessages([]);
    setQuotes([]);
    setAudits([]);
    setStatusNotice(null);
    setShowQuoteForm(false);

    if (!activeOrder || !user || !isParticipant) {
      setSyncMode('sandbox');
      return;
    }

    const roomId = deriveRoomIdForOrder(activeOrder.id);
    const unsubRoom = subscribeTradeRoom(
      roomId,
      (r) => {
        setRoomDoc(r);
        setSyncMode(r ? 'firestore' : 'sandbox');
        if (r) {
          setSplitTag(r.splitOrderTag || '');
          setPartialNote(r.partialShipmentNote || '');
        }
      },
      () => setSyncMode('sandbox'),
    );
    const unsubMsgs = subscribeTradeRoomMessages(roomId, setMessages, () => undefined);
    const unsubQuotes = subscribeTradeRoomQuotes(roomId, setQuotes, () => undefined);
    const unsubAudits = subscribeTradeRoomAudits(roomId, setAudits, () => undefined);

    return () => {
      unsubRoom();
      unsubMsgs();
      unsubQuotes();
      unsubAudits();
    };
  }, [activeOrder?.id, user?.uid, isParticipant]);

  const currentStage: TradeRoomStage = roomDoc?.stage || deriveStageFromOrder(activeOrder);
  const stageIdx = Math.max(0, TRADE_ROOM_STAGES.findIndex((s) => s.key === currentStage));

  const displayMessages: TradeRoomMessage[] =
    messages.length > 0
      ? messages
      : [
          {
            id: `preview_1_${activeOrder?.id || 'demo'}`,
            senderUid: 'preview_buyer',
            senderRole: 'buyer',
            senderName: activeOrder?.buyerName || 'Global Buyer',
            text: isVi
              ? 'Đề nghị xác nhận lịch sản xuất, tiêu chuẩn đóng gói xuất khẩu và mẫu nhãn riêng.'
              : 'Please confirm production schedule, export packing specs, and private-label artwork.',
          },
        ];

  const displayQuotes: TradeRoomQuoteRevision[] =
    quotes.length > 0
      ? quotes
      : [
          {
            id: `preview_q1_${activeOrder?.id || 'demo'}`,
            createdByUid: 'preview',
            version: 'v1.0',
            unitPriceUsd: activeOrder ? Number((activeOrder.unitPriceUsd * 1.05).toFixed(2)) : 12.5,
            incoterm: (activeOrder?.incoterm === 'AIR_EXPRESS' ? 'FOB' : activeOrder?.incoterm) || 'FOB',
            leadDays: 28,
            note: isVi ? 'Báo giá cơ sở (Mẫu tham khảo)' : 'Baseline quote (Sample)',
          },
        ];

  const handleInitRoom = async () => {
    if (!activeOrder || !user) return;
    setBusy(true);
    try {
      await ensureTradeRoom(activeOrder, user.uid);
      setStatusNotice(
        isVi
          ? 'Đã khởi tạo Phòng Giao dịch bền vững trên Firestore (Chế độ tài chính: Sandbox).'
          : 'Persistent Firestore Trade Room initialized (Financial mode: Sandbox).',
      );
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Unable to create trade room.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceStage = async (stage: TradeRoomStage) => {
    if (!roomDoc || !user) return;
    setBusy(true);
    try {
      await updateTradeRoomMeta(
        roomDoc.id,
        { stage },
        user.uid,
        `Stage transitioned to ${stage} by ${roleView}`,
      );
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Stage update denied.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async () => {
    const clean = chatInput.trim();
    if (!clean) return;
    if (roomDoc && user) {
      try {
        await postTradeRoomMessage(roomDoc.id, user.uid, roleView, clean);
        setChatInput('');
      } catch (err) {
        setStatusNotice(err instanceof Error ? err.message : 'Send failed.');
      }
      return;
    }
    setMessages((prev) => [
      ...prev,
      { id: `local_${Date.now()}`, senderUid: user?.uid || 'demo', senderRole: roleView, text: clean },
    ]);
    setAudits((prev) => [
      { id: `ev_${Date.now()}`, actorUid: user?.uid || 'demo', eventType: 'sandbox_msg', summary: `[Sandbox] ${clean.slice(0, 80)}` },
      ...prev,
    ]);
    setChatInput('');
  };

  const handleAddQuote = async () => {
    const price = Number(newQuotePrice);
    if (!price || price <= 0) return;
    const nextVersion = `v${displayQuotes.length + 1}.0`;
    if (roomDoc && user) {
      try {
        await addTradeRoomQuoteRevision(roomDoc.id, user.uid, {
          version: nextVersion,
          unitPriceUsd: price,
          incoterm: newQuoteIncoterm,
          leadDays: Number(newQuoteDays) || 21,
          note: isVi ? `Điều chỉnh bởi ${roleView}` : `Updated by ${roleView}`,
        });
        setNewQuotePrice('');
        setShowQuoteForm(false);
      } catch (err) {
        setStatusNotice(err instanceof Error ? err.message : 'Failed to save quote revision.');
      }
      return;
    }
    setQuotes((prev) => [
      {
        id: `local_q_${Date.now()}`,
        createdByUid: 'demo',
        version: nextVersion,
        unitPriceUsd: price,
        incoterm: newQuoteIncoterm,
        leadDays: Number(newQuoteDays) || 21,
        note: isVi ? 'Phiên bản thử nghiệm Sandbox' : 'Sandbox draft revision',
      },
      ...prev,
    ]);
    setNewQuotePrice('');
    setShowQuoteForm(false);
  };

  const handleSaveSplitShipping = async () => {
    if (!roomDoc || !user) return;
    setBusy(true);
    try {
      await updateTradeRoomMeta(
        roomDoc.id,
        { splitOrderTag: splitTag.slice(0, 60), partialShipmentNote: partialNote.slice(0, 300) },
        user.uid,
        `Updated split order / partial shipment schedule`,
      );
      setStatusNotice(isVi ? 'Đã lưu kế hoạch tách đơn & giao hàng từng phần.' : 'Saved split-order & partial shipment schedule.');
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogDispute = async () => {
    const clean = disputeNote.trim();
    if (!clean) return;
    if (roomDoc && user) {
      try {
        await updateTradeRoomMeta(roomDoc.id, { disputeStatus: 'opened_sandbox' }, user.uid, `[Sandbox Dispute] ${clean}`);
        await appendTradeRoomAudit(roomDoc.id, user.uid, 'dispute_sandbox', clean);
        setDisputeNote('');
      } catch (err) {
        setStatusNotice(err instanceof Error ? err.message : 'Unable to log dispute.');
      }
      return;
    }
    setAudits((prev) => [
      { id: `d_${Date.now()}`, actorUid: 'demo', eventType: 'dispute_sandbox', summary: `[Sandbox] ${clean}` },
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
            <DataProvenanceBadge
              provenance={syncMode === 'firestore' ? 'live_verified' : 'sandbox'}
              lang={lang}
              compact
            />
          </div>
          <p className="text-xs text-slate-600">
            {isVi
              ? 'Không gian giao dịch 12 giai đoạn có phân quyền theo từng phòng riêng biệt, lịch sử báo giá bất biến và nhật ký kiểm toán. Thanh toán giữ ở chế độ Sandbox.'
              : 'Permission-isolated 12-stage transaction workspace with immutable quote revisions and audit events. Financial settlements remain Sandbox.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {orders.length > 0 && (
            <select
              aria-label={isVi ? 'Chọn đơn hàng' : 'Select order'}
              value={activeOrder?.id || ''}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="px-3 py-1.5 text-xs font-mono-num font-semibold border border-slate-300 rounded-lg bg-slate-50"
            >
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderCode} · {o.productTitle.slice(0, 28)}
                </option>
              ))}
            </select>
          )}
          {activeOrder && isParticipant && !roomDoc && (
            <button
              type="button"
              disabled={busy}
              onClick={handleInitRoom}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {isVi ? 'Kích hoạt lưu trữ Firestore' : 'Persist Room to Firestore'}
            </button>
          )}
        </div>
      </div>

      {statusNotice && (
        <div className="px-3 py-2 text-xs rounded-lg bg-blue-50 border border-blue-200 text-blue-900">
          {statusNotice}
        </div>
      )}

      {/* 12-Stage Interactive Pipeline */}
      <div className="overflow-x-auto pb-2">
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5 min-w-[700px]">
          {TRADE_ROOM_STAGES.map((stage, idx) => {
            const done = idx < stageIdx;
            const current = idx === stageIdx;
            return (
              <button
                key={stage.key}
                type="button"
                disabled={!roomDoc || busy}
                onClick={() => handleAdvanceStage(stage.key)}
                className={`p-2 rounded-lg border text-[10px] font-semibold leading-tight text-center transition-colors ${
                  current
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : done
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:border-emerald-400'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                } disabled:cursor-default`}
                title={roomDoc ? (isVi ? 'Chuyển giai đoạn' : 'Set stage') : undefined}
              >
                {isVi ? stage.vi : stage.en}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Conversation */}
        <div className="lg:col-span-5 border border-slate-200 rounded-xl p-3.5 space-y-3 bg-slate-50/40">
          <div className="flex items-center justify-between text-xs font-bold text-[#0F294A]">
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {isVi ? 'Trao đổi & đàm phán (Bất biến)' : 'Negotiation Thread (Immutable)'}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-normal text-slate-500">
              <Users className="w-3 h-3" />
              {roleView} · <Lock className="w-2.5 h-2.5" />
            </span>
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {displayMessages.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 mb-0.5">
                  <span className="font-semibold text-[#0F294A]">
                    {m.senderName || m.senderRole}
                  </span>
                  <span className="font-mono-num">{m.senderRole}</span>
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
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder={isVi ? 'Gửi phản hồi trong phòng...' : 'Send a room message...'}
              className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            />
            <button
              type="button"
              onClick={handleSendMessage}
              className="px-3 py-1.5 bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF]"
              aria-label={isVi ? 'Gửi' : 'Send'}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quote Revisions + Split Order & Partial Shipments */}
        <div className="lg:col-span-4 border border-slate-200 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-[#0284C7]" />
              {isVi ? 'Lịch sử phiên bản báo giá' : 'Quotation Revisions'}
            </div>
            <button
              type="button"
              onClick={() => setShowQuoteForm((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8]"
            >
              <Plus className="w-3 h-3" />
              {isVi ? 'Thêm' : 'Revise'}
            </button>
          </div>

          {showQuoteForm && (
            <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200 space-y-2 text-xs">
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="number"
                  step="0.01"
                  value={newQuotePrice}
                  onChange={(e) => setNewQuotePrice(e.target.value)}
                  placeholder="USD"
                  className="px-2 py-1 border border-slate-300 rounded bg-white"
                />
                <input
                  type="number"
                  value={newQuoteDays}
                  onChange={(e) => setNewQuoteDays(e.target.value)}
                  placeholder={isVi ? 'Ngày' : 'Days'}
                  className="px-2 py-1 border border-slate-300 rounded bg-white"
                />
                <select
                  value={newQuoteIncoterm}
                  onChange={(e) => setNewQuoteIncoterm(e.target.value as Incoterm)}
                  className="px-1 py-1 border border-slate-300 rounded bg-white"
                >
                  <option value="FOB">FOB</option>
                  <option value="CIF">CIF</option>
                  <option value="DDP">DDP</option>
                  <option value="EXW">EXW</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleAddQuote}
                className="w-full py-1.5 text-[11px] font-semibold bg-[#1D4ED8] text-white rounded"
              >
                {isVi ? 'Lưu phiên bản báo giá mới' : 'Save Quote Revision'}
              </button>
            </div>
          )}

          <div className="space-y-2 max-h-36 overflow-y-auto">
            {displayQuotes.map((q) => (
              <div key={q.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <div className="flex items-center justify-between font-mono-num">
                  <span className="font-bold text-[#1D4ED8]">{q.version}</span>
                  <span className="font-semibold text-[#0F294A]">{formatMoney(q.unitPriceUsd, currency)}</span>
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  {q.incoterm} · {q.leadDays} {isVi ? 'ngày' : 'days'} {q.note ? `· ${q.note}` : ''}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-emerald-600" />
              {isVi ? 'Tách đơn & giao hàng từng phần' : 'Split Order & Partial Shipments'}
            </div>
            <input
              type="text"
              value={splitTag}
              onChange={(e) => setSplitTag(e.target.value)}
              placeholder={isVi ? 'Mã lô tách đơn (VD: SPLIT-A1)' : 'Split tag (e.g. SPLIT-A1)'}
              className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded"
            />
            <input
              type="text"
              value={partialNote}
              onChange={(e) => setPartialNote(e.target.value)}
              placeholder={isVi ? 'Lịch giao đợt 1 / đợt 2...' : 'Batch 1 / Batch 2 schedule...'}
              className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded"
            />
            {roomDoc && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveSplitShipping}
                className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
              >
                {isVi ? 'Lưu lịch giao từng phần' : 'Save Schedule'}
              </button>
            )}
            <div className="flex items-center gap-1.5 text-[11px] text-slate-600 pt-1">
              <FileText className="w-3 h-3 text-emerald-600" />
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>
                {activeOrder?.tradeDocs?.length
                  ? activeOrder.tradeDocs.join(' · ')
                  : 'Proforma Invoice · Packing List · C/O Checklist'}
              </span>
            </div>
          </div>
        </div>

        {/* Immutable Audit Trail & Dispute */}
        <div className="lg:col-span-3 border border-slate-200 rounded-xl p-3.5 space-y-3">
          <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            {isVi ? 'Nhật ký kiểm toán (Bất biến)' : 'Immutable Audit Trail'}
          </div>
          <ul className="space-y-1.5 max-h-40 overflow-y-auto text-[11px] text-slate-600">
            {audits.length > 0 ? (
              audits.map((ev) => (
                <li key={ev.id} className="p-2 rounded bg-slate-50 border border-slate-100 leading-snug">
                  <div className="font-mono-num text-[10px] text-slate-400">{ev.eventType}</div>
                  <div>{ev.summary}</div>
                </li>
              ))
            ) : (
              <li className="p-2 rounded bg-slate-50 border border-slate-100">
                {isVi
                  ? 'Phòng đang chạy chế độ xem trước Sandbox. Thanh toán thực tế bị khóa.'
                  : 'Room running in Sandbox preview mode. Real payments locked.'}
              </li>
            )}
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
                onClick={handleLogDispute}
                className="px-2 py-1 text-[11px] font-semibold bg-amber-100 text-amber-900 rounded-lg hover:bg-amber-200"
                aria-label={isVi ? 'Ghi nhận tranh chấp' : 'Log dispute'}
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
