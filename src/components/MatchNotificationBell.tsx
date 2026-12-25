import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCheck,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { CurrencyCode, LangCode, RfqSupplierMatch } from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  markRfqMatchStatus,
  subscribeToIncomingRfqMatches,
} from '../services/tradeService';

interface MatchNotificationBellProps {
  lang: LangCode;
  currency: CurrencyCode;
  onJumpToRfq: (rfqId: string) => void;
}

export function MatchNotificationBell({
  lang,
  currency,
  onJumpToRfq,
}: MatchNotificationBellProps) {
  const { user, authReady, isAdmin } = useAuth();
  const isVi = lang === 'vi';
  const containerRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [matches, setMatches] = useState<RfqSupplierMatch[]>([]);
  const [liveToast, setLiveToast] = useState<RfqSupplierMatch | null>(null);
  const [browserPushPermission, setBrowserPushPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });

  // Keep mutable UI props in a ref so parent re-renders never tear down/re-attach the Firestore listener
  const latestUiRef = useRef({ isVi, currency, onJumpToRfq });
  latestUiRef.current = { isVi, currency, onJumpToRfq };

  // Subscribe in real time to matched RFQs routed to this user's factories (or all for Admin)
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) {
      setMatches([]);
      return;
    }

    const unsub = subscribeToIncomingRfqMatches(
      uid,
      isAdmin,
      (items) => setMatches(items),
      (incoming) => {
        setLiveToast(incoming);
        // Trigger free native Browser Push Notification if user opted in
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          window.Notification.permission === 'granted'
        ) {
          try {
            const { isVi: vi, currency: cur, onJumpToRfq: jump } = latestUiRef.current;
            const title = vi
              ? `Yêu cầu báo giá mới khớp ${incoming.matchScore}% · ${incoming.supplierName}`
              : `New ${incoming.matchScore}% RFQ Match · ${incoming.supplierName}`;
            const body = `${incoming.rfqTitle} (${incoming.targetQty.toLocaleString()} ${incoming.unit} · ${formatMoney(incoming.targetPriceUsd, cur)})`;
            const n = new window.Notification(title, {
              body,
              tag: incoming.id,
            });
            n.onclick = () => {
              window.focus();
              jump(incoming.rfqId);
              n.close();
            };
          } catch {
            // Gracefully ignore restricted iframe Notification environments
          }
        }
      },
    );

    return () => unsub();
  }, [authReady, uid, isAdmin]);

  // Auto-dismiss live push toast after 9 seconds
  useEffect(() => {
    if (!liveToast) return;
    const timer = window.setTimeout(() => setLiveToast(null), 9000);
    return () => window.clearTimeout(timer);
  }, [liveToast]);

  // Close dropdown on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const unreadCount = matches.filter((m) => !m.isRead).length;

  const handleEnableBrowserPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await window.Notification.requestPermission();
      setBrowserPushPermission(perm);
    } catch {
      setBrowserPushPermission('denied');
    }
  };

  const handleOpenMatch = async (match: RfqSupplierMatch) => {
    setOpen(false);
    setLiveToast(null);
    if (!match.isRead || match.status === 'pushed') {
      try {
        await markRfqMatchStatus(match.id, match.status === 'quoted' ? 'quoted' : 'viewed', true);
      } catch {
        // Non-blocking
      }
    }
    onJumpToRfq(match.rfqId);
  };

  const handleMarkAllRead = async () => {
    const unread = matches.filter((m) => !m.isRead);
    await Promise.all(
      unread.map((m) =>
        markRfqMatchStatus(m.id, m.status === 'pushed' ? 'viewed' : m.status, true).catch(() => {}),
      ),
    );
  };

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={isVi ? 'Thông báo đẩy báo giá phù hợp' : 'Matched RFQ Push Notifications'}
          className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
            unreadCount > 0
              ? 'text-[#C2410C] bg-orange-50 border-orange-200 hover:bg-orange-100'
              : 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          {unreadCount > 0 ? (
            <BellRing className="w-3.5 h-3.5 text-[#C2410C]" />
          ) : (
            <Bell className="w-3.5 h-3.5 text-slate-600" />
          )}
          <span className="hidden lg:inline">{isVi ? 'Thông báo' : 'Alerts'}</span>
          {unreadCount > 0 && (
            <span className="font-mono-num text-[11px] font-bold text-white bg-[#C2410C] px-1.5 py-0.2 rounded">
              {unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 top-20 sm:top-full sm:mt-2 w-auto sm:w-[400px] max-w-[calc(100vw-1.5rem)] bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden flex flex-col max-h-[75vh]">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  {isVi ? 'Thông báo Đẩy Báo giá Phù hợp' : 'Instant RFQ Match Push Alerts'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {isVi
                    ? 'Tự động định tuyến nhu cầu mua sỉ về gian hàng đủ điều kiện'
                    : 'Auto-routed qualified buyer RFQs in real time'}
                </div>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  {isVi ? 'Đọc hết' : 'Mark read'}
                </button>
              )}
            </div>

            {/* Browser Native Push Opt-in Strip */}
            {browserPushPermission === 'default' && (
              <div className="px-4 py-2.5 bg-orange-50/80 border-b border-orange-200 flex items-center justify-between gap-2 text-xs">
                <span className="text-orange-950 font-medium">
                  {isVi
                    ? 'Bật thông báo đẩy trình duyệt để nhận tin báo giá ngay lập tức'
                    : 'Enable browser push alerts for instant RFQ matches'}
                </span>
                <button
                  type="button"
                  onClick={handleEnableBrowserPush}
                  className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#C2410C] rounded-md hover:bg-[#9A3412] whitespace-nowrap shrink-0"
                >
                  {isVi ? 'Bật ngay' : 'Enable'}
                </button>
              </div>
            )}

            {browserPushPermission === 'granted' && (
              <div className="px-4 py-1.5 bg-emerald-50 border-b border-emerald-200 text-[11px] text-emerald-800 font-medium">
                {isVi
                  ? 'Đã bật thông báo đẩy trình duyệt tức thời (miễn phí).'
                  : 'Real-time browser push alerts are active.'}
              </div>
            )}

            <div className="overflow-y-auto divide-y divide-slate-100">
              {!user ? (
                <div className="p-5 text-center text-xs text-slate-500">
                  {isVi
                    ? 'Đăng nhập tài khoản để nhận thông báo đẩy tức thời khi có yêu cầu báo giá khớp với gian hàng nhà máy của bạn.'
                    : 'Sign in to receive instant real-time push alerts when buyer RFQs match your factory.'}
                </div>
              ) : matches.length === 0 ? (
                <div className="p-5 text-center space-y-1.5">
                  <Sparkles className="w-5 h-5 text-slate-400 mx-auto" />
                  <p className="text-xs font-semibold text-slate-800">
                    {isVi ? 'Chưa có yêu cầu báo giá mới được định tuyến' : 'No matched RFQs routed yet'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {isVi
                      ? 'Khi người mua đăng yêu cầu báo giá phù hợp ngành hàng hoặc chứng chỉ, gian hàng của bạn sẽ nhận thông báo đẩy tại đây.'
                      : 'When a buyer posts an RFQ matching your industry or certifications, it will push here immediately.'}
                  </p>
                </div>
              ) : (
                matches.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 space-y-2 transition-colors ${
                      !m.isRead ? 'bg-orange-50/40' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1">
                          <span className="font-bold text-[#C2410C] font-mono-num">
                            {isVi ? `Khớp ${m.matchScore}%` : `${m.matchScore}% Fit`}
                          </span>
                          <span>·</span>
                          <span>{CATEGORY_LABELS[lang][m.rfqCategory]}</span>
                          <span>·</span>
                          <span className="truncate">{m.supplierName}</span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5 leading-snug">
                          {m.rfqTitle}
                        </div>
                      </div>
                      {!m.isRead && (
                        <span className="text-[10px] font-bold text-[#C2410C] shrink-0">
                          {isVi ? 'Mới' : 'New'}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-600 font-mono-num">
                      {m.targetQty.toLocaleString()} {m.unit} · {formatMoney(m.targetPriceUsd, currency)} ·{' '}
                      {m.incoterm} {m.destinationPort}
                    </div>

                    {m.matchReasons.length > 0 && (
                      <div className="text-[11px] text-emerald-800">
                        {m.matchReasons.slice(0, 2).join(' · ')}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500">
                        {m.buyerName} ({m.buyerCountry})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenMatch(m)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900 rounded-md hover:bg-[#C2410C] transition-colors whitespace-nowrap"
                      >
                        <Send className="w-3 h-3" />
                        {isVi ? 'Chào giá ngay' : 'Quote Now'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Live Slide-In Real-Time Push Notification Toast (Bottom-Right) */}
      {liveToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm bg-slate-900 text-white border border-slate-700 rounded-xl shadow-2xl p-4 space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <BellRing className="w-4 h-4 shrink-0" />
              <span>
                {isVi
                  ? `Định tuyến Báo giá Mới · Khớp ${liveToast.matchScore}%`
                  : `Live RFQ Match Push · ${liveToast.matchScore}% Fit`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              aria-label={isVi ? 'Đóng thông báo' : 'Dismiss'}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold leading-snug">{liveToast.rfqTitle}</div>
            <div className="text-xs text-slate-300">
              {isVi ? 'Gian hàng nhận:' : 'Routed to:'} <span className="font-semibold text-white">{liveToast.supplierName}</span>
            </div>
            <div className="text-xs text-slate-300 font-mono-num">
              {liveToast.targetQty.toLocaleString()} {liveToast.unit} · {formatMoney(liveToast.targetPriceUsd, currency)} · {liveToast.incoterm}
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setLiveToast(null)}
              className="px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
            >
              {isVi ? 'Để sau' : 'Later'}
            </button>
            <button
              type="button"
              onClick={() => handleOpenMatch(liveToast)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412]"
            >
              <Send className="w-3.5 h-3.5" />
              {isVi ? 'Mở & Chào giá ngay' : 'Open & Quote Now'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
