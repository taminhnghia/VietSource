import { useEffect, useState } from 'react';
import { CheckCircle2, DollarSign, Send, X } from 'lucide-react';
import { CurrencyCode, InquiryMessage, LangCode, TradeInquiry } from '../types';
import { formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  createEscrowOrder,
  sendInquiryMessage,
  subscribeToInquiryMessages,
} from '../services/tradeService';

interface TradeChatDrawerProps {
  inquiry: TradeInquiry;
  lang: LangCode;
  currency: CurrencyCode;
  onClose: () => void;
  onOrderCreated: (msg: string) => void;
}

export function TradeChatDrawer({
  inquiry,
  lang,
  currency,
  onClose,
  onOrderCreated,
}: TradeChatDrawerProps) {
  const { user, profile, isAdmin } = useAuth();
  const isVi = lang === 'vi';
  const [messages, setMessages] = useState<InquiryMessage[]>([]);
  const [body, setBody] = useState('');
  const [showOfferFields, setShowOfferFields] = useState(false);
  const [offerPrice, setOfferPrice] = useState(10);
  const [offerQty, setOfferQty] = useState(500);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');

  const quickPhrases = isVi
    ? [
        {
          label: 'Hỏi C/O ưu đãi thuế',
          text: 'Xác nhận giúp nhà máy có cấp được Chứng nhận xuất xứ C/O Form EUR.1 / CPTPP để hưởng thuế suất 0% không?',
        },
        {
          label: 'Chốt ký quỹ 30/70',
          text: 'Chúng ta tiến hành cọc sản xuất 30% và thanh toán 70% theo vận đơn qua Kho Ký Quỹ VietSource nhé?',
        },
        {
          label: 'Yêu cầu kiểm định trước xuất',
          text: 'Bên tôi cần đặt kiểm định độc lập SGS / Intertek trước khi niêm phong container.',
        },
        {
          label: 'Gửi đề nghị chốt giá',
          text: 'Gửi kèm thẻ báo giá chính thức bên dưới — sẵn sàng mở đơn ký quỹ ngay khi xác nhận.',
        },
      ]
    : [
        {
          label: 'Request C/O Form EUR.1 / CPTPP',
          text: 'Please confirm you can issue C/O Form EUR.1 / CPTPP for preferential 0% Vietnam FTA duty.',
        },
        {
          label: 'Confirm 30/70 Split Escrow',
          text: 'Can we proceed with 30% production deposit and 70% balance against Bill of Lading via VietSource Escrow?',
        },
        {
          label: 'Request Pre-Shipment SGS QC',
          text: 'We require pre-shipment SGS / Intertek QC inspection photos prior to container sealing.',
        },
        {
          label: 'Send Formal Counter-Offer',
          text: 'Sharing our formal unit price and MOQ offer below — ready to lock Escrow upon confirmation.',
        },
      ];

  const isSupplierSide = user?.uid === inquiry.supplierOwnerUid;
  const senderRole: 'buyer' | 'supplier' | 'admin' = isSupplierSide
    ? 'supplier'
    : user?.uid === inquiry.buyerUid
      ? 'buyer'
      : isAdmin
        ? 'admin'
        : 'buyer';

  const roleLabel = (role: InquiryMessage['senderRole']) => {
    if (!isVi) return role.toUpperCase();
    if (role === 'supplier') return 'NHÀ MÁY';
    if (role === 'admin') return 'QUẢN TRỊ';
    return 'NGƯỜI MUA';
  };

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToInquiryMessages(inquiry.id, setMessages);
    return unsub;
  }, [inquiry.id, user]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !body.trim()) return;
    setSending(true);
    setNotice('');
    try {
      await sendInquiryMessage({
        inquiryId: inquiry.id,
        senderName: profile?.displayName || user.displayName || (isVi ? 'Thành viên' : 'Trade Member'),
        senderRole,
        body,
        offerUnitPriceUsd: showOfferFields ? offerPrice : 0,
        offerQty: showOfferFields ? offerQty : 0,
      });
      setBody('');
      setShowOfferFields(false);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : isVi ? 'Không gửi được tin nhắn.' : 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleAcceptInChatOffer = async (msg: InquiryMessage) => {
    if (!user) return;
    setSending(true);
    try {
      const order = await createEscrowOrder({
        orderType: 'b2b_wholesale',
        paymentPlan: 'split_30_70',
        buyerName: profile?.displayName || user.displayName || inquiry.buyerName,
        buyerCountry: profile?.country || (isVi ? 'Việt Nam' : 'International'),
        shippingAddress: `${profile?.companyName || inquiry.buyerName}, ${profile?.country || (isVi ? 'Cảng đích' : 'Destination Port')}`,
        supplierId: inquiry.supplierId,
        supplierOwnerUid: inquiry.supplierOwnerUid,
        supplierName: inquiry.supplierName,
        productId: inquiry.productId || inquiry.id,
        productTitle: inquiry.productTitle || inquiry.subject,
        quantity: Math.max(1, msg.offerQty),
        unitPriceUsd: msg.offerUnitPriceUsd,
        freightUsd: 0,
        incoterm: 'FOB',
      });
      onOrderCreated(
        isVi
          ? `Đã chấp nhận báo giá trong phòng đàm phán và tạo đơn ký quỹ 30/70 ${order.orderCode}!`
          : `Accepted in-chat offer and created 30/70 Escrow Order ${order.orderCode}!`,
      );
      onClose();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : isVi ? 'Không tạo được đơn hàng.' : 'Could not convert offer to Escrow order.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`${isVi ? 'Phòng Đàm phán trực tiếp' : 'Live Trade Room'}: ${inquiry.subject}`}
    >
      <div className="w-full max-w-xl bg-white h-full flex flex-col border-l border-slate-200">
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[#C2410C] font-semibold truncate">
              {isVi ? 'Phòng Đàm phán trực tiếp' : 'Live Trade Negotiation Room'} · {inquiry.supplierName}
            </p>
            <h2 className="text-sm font-bold text-slate-900 truncate">{inquiry.subject}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close chat'}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5 bg-slate-50">
          <div className="p-3.5 sm:p-4 bg-white border border-slate-200 rounded-xl space-y-1">
            <div className="flex justify-between gap-2 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-900">
                {inquiry.buyerName} ({isVi ? 'Yêu cầu ban đầu' : 'Opening Inquiry'})
              </span>
              <span className="truncate">{inquiry.productTitle}</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">{inquiry.message}</p>
          </div>

          {inquiry.supplierReply && (
            <div className="p-3.5 sm:p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
              <div className="text-[11px] font-semibold text-emerald-900">
                {inquiry.supplierName} ({isVi ? 'Phản hồi ban đầu' : 'Initial Reply'})
              </div>
              <p className="text-xs text-emerald-950 leading-relaxed">{inquiry.supplierReply}</p>
            </div>
          )}

          {messages.map((m) => {
            const mine = m.senderUid === user?.uid;
            const hasOffer = m.offerUnitPriceUsd > 0 && m.offerQty > 0;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] rounded-xl p-3.5 border space-y-2 ${
                    mine
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-900 border-slate-200'
                  }`}
                >
                  <div
                    className={`text-[11px] font-semibold ${
                      mine ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {m.senderName} · {roleLabel(m.senderRole)}
                  </div>
                  <p className="text-xs leading-relaxed">{m.body}</p>

                  {hasOffer && (
                    <div
                      className={`p-3 rounded-lg border text-xs space-y-2 ${
                        mine
                          ? 'bg-slate-800 border-slate-700 text-white'
                          : 'bg-orange-50 border-orange-200 text-slate-900'
                      }`}
                    >
                      <div className="font-semibold flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5" />
                        {isVi ? 'Thẻ báo giá chốt đơn (FOB Việt Nam)' : 'Structured Trade Offer (FOB Vietnam)'}
                      </div>
                      <div className="font-mono-num text-sm font-bold">
                        {formatMoney(m.offerUnitPriceUsd, currency)} × {m.offerQty.toLocaleString()} ={' '}
                        {formatMoney(m.offerUnitPriceUsd * m.offerQty, currency)}
                      </div>
                      {user?.uid === inquiry.buyerUid && (
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() => handleAcceptInChatOffer(m)}
                          className="w-full py-2 px-3 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 inline-flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isVi ? 'Chấp nhận & Mở đơn ký quỹ 30/70' : 'Accept Offer & Open 30/70 Escrow Order'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="p-3.5 sm:p-4 border-t border-slate-200 bg-white space-y-2.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {quickPhrases.map((qp) => (
              <button
                key={qp.label}
                type="button"
                onClick={() => setBody(qp.text)}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 whitespace-nowrap shrink-0"
              >
                {qp.label}
              </button>
            ))}
          </div>

          {showOfferFields && (
            <div className="grid grid-cols-2 gap-2.5 p-3 bg-orange-50 border border-orange-200 rounded-lg text-xs">
              <label>
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Đơn giá đề nghị (USD)' : 'Offer Unit Price (USD)'}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min={0.01}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-mono-num"
                />
              </label>
              <label>
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Số lượng đề nghị' : 'Offer Quantity'}
                </span>
                <input
                  type="number"
                  min={1}
                  value={offerQty}
                  onChange={(e) => setOfferQty(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-mono-num"
                />
              </label>
            </div>
          )}

          {notice && <p className="text-xs text-red-700">{notice}</p>}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOfferFields((v) => !v)}
              className={`px-2.5 sm:px-3 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                showOfferFields
                  ? 'bg-orange-50 border-[#C2410C] text-[#C2410C]'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isVi ? '+ Thẻ giá' : '+ Quote Card'}
            </button>
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={isVi ? 'Nhập nội dung trao đổi, quy cách, điều kiện giao...' : 'Write message, specs, or Incoterms negotiation...'}
              className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            />
            <button
              type="submit"
              disabled={sending || !body.trim()}
              className="px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-40 inline-flex items-center gap-1.5 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {isVi ? 'Gửi' : 'Send'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
