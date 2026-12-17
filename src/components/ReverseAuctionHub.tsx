import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Gavel,
  Plus,
  ShieldCheck,
  TrendingDown,
  Trophy,
} from 'lucide-react';
import {
  CurrencyCode,
  Incoterm,
  LangCode,
  ProductCategory,
  ReverseAuction,
  ReverseAuctionBid,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  awardReverseAuction,
  createEscrowOrder,
  createReverseAuction,
  getDemoReverseAuctions,
  placeReverseAuctionBid,
  subscribeToAuctionBids,
  subscribeToReverseAuctions,
} from '../services/tradeService';

interface ReverseAuctionHubProps {
  mySuppliers: SupplierStorefront[];
  lang: LangCode;
  currency: CurrencyCode;
  onOrderCreated: (msg: string) => void;
}

const CATEGORIES: ProductCategory[] = [
  'agri_coffee',
  'wood_furniture',
  'garment_textile',
  'cnc_electronics',
  'ceramics_craft',
  'packaging_logistics',
];

function formatCountdown(remainingMs: number, isVi: boolean): string {
  if (remainingMs <= 0) return isVi ? 'Đã kết thúc' : 'Ended';
  const totalSec = Math.floor(remainingMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function ReverseAuctionHub({
  mySuppliers,
  lang,
  currency,
  onOrderCreated,
}: ReverseAuctionHubProps) {
  const { user, profile, isAdmin, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';

  const [liveAuctions, setLiveAuctions] = useState<ReverseAuction[]>([]);
  const [demoAuctions] = useState<ReverseAuction[]>(() => getDemoReverseAuctions());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeAuctionId, setActiveAuctionId] = useState<string | null>(null);
  const [bids, setBids] = useState<ReverseAuctionBid[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create auction form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('agri_coffee');
  const [targetQty, setTargetQty] = useState(5000);
  const [unit, setUnit] = useState('kg');
  const [incoterm, setIncoterm] = useState<Incoterm>('FOB');
  const [destinationPort, setDestinationPort] = useState('Cảng Rotterdam, Hà Lan');
  const [startCeilingUsd, setStartCeilingUsd] = useState(6.2);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [specsSummary, setSpecsSummary] = useState('');

  // Bid form state
  const [selectedSupplierId, setSelectedSupplierId] = useState(mySuppliers[0]?.id || '');
  const [bidPriceInput, setBidPriceInput] = useState<Record<string, number>>({});
  const [bidLeadDays, setBidLeadDays] = useState(14);
  const [bidNote, setBidNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Ticking countdown every second
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Subscribe to live Firestore reverse auctions
  useEffect(() => {
    const unsub = subscribeToReverseAuctions((items) => setLiveAuctions(items));
    return () => unsub();
  }, []);

  const auctions = useMemo(
    () => [...liveAuctions, ...demoAuctions],
    [liveAuctions, demoAuctions],
  );

  // Subscribe to bid history for expanded live auction
  useEffect(() => {
    if (!activeAuctionId) {
      setBids([]);
      return;
    }
    const target = auctions.find((a) => a.id === activeAuctionId);
    if (!target || target.isDemo) {
      setBids([]);
      return;
    }
    const unsub = subscribeToAuctionBids(activeAuctionId, setBids);
    return () => unsub();
  }, [activeAuctionId, auctions]);

  const handleCreateAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const created = await createReverseAuction({
        buyerName: profile?.companyName || profile?.displayName || user.displayName || (isVi ? 'Doanh nghiệp mua sỉ' : 'Global Buyer'),
        buyerCountry: profile?.country || (isVi ? 'Việt Nam' : 'International'),
        title,
        category,
        targetQty,
        unit,
        incoterm,
        destinationPort,
        startCeilingUsd,
        durationMinutes,
        specsSummary,
      });
      setTitle('');
      setSpecsSummary('');
      setShowCreateForm(false);
      setActiveAuctionId(created.id);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã mở phiên đấu giá ngược ${durationMinutes} phút cho "${created.title}"! Các nhà máy Việt Nam đã có thể hạ giá cạnh tranh trực tiếp.`
          : `Launched ${durationMinutes}-minute live reverse auction! Qualified factories can now bid down in real time.`,
      });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Failed to create auction.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePlaceBid = async (auction: ReverseAuction, customPriceUsd?: number) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (auction.isDemo) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Đây là phiên minh họa. Hãy nhấn "Mở phiên Đấu giá ngược" ở trên để chạy phiên đấu giá trực tiếp thực tế trên dữ liệu hệ thống.'
          : 'This is a showcase session. Click "Launch Live Reverse Auction" above to run a live Firestore auction.',
      });
      return;
    }
    const sup = mySuppliers.find((s) => s.id === (selectedSupplierId || mySuppliers[0]?.id));
    if (!sup) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Bạn cần tạo Gian hàng Nhà máy trong trang Quản trị trước khi tham gia chào giá hạ thầu.'
          : 'Open a Factory Storefront in Console first to participate in reverse bidding.',
      });
      return;
    }
    const nextPrice = Number(
      (customPriceUsd ?? bidPriceInput[auction.id] ?? Number((auction.currentBestUsd * 0.98).toFixed(2))).toFixed(2),
    );
    if (nextPrice >= auction.currentBestUsd || nextPrice <= 0) {
      setNotice({
        ok: false,
        text: isVi
          ? `Giá chào mới phải thấp hơn giá dẫn đầu hiện tại (${formatMoney(auction.currentBestUsd, currency)}).`
          : `Your bid must be strictly lower than current best (${formatMoney(auction.currentBestUsd, currency)}).`,
      });
      return;
    }

    setBusy(true);
    setNotice(null);
    try {
      await placeReverseAuctionBid({
        auction,
        supplier: sup,
        bidPriceUsd: nextPrice,
        leadTimeDays: bidLeadDays,
        notes: bidNote || (isVi ? 'Cam kết giao đúng hạn, đạt kiểm định AQL 2.5' : 'Guaranteed on-time FOB delivery, AQL 2.5 pass'),
      });
      setBidNote('');
      setNotice({
        ok: true,
        text: isVi
          ? `${sup.companyName} đã dẫn đầu phiên với mức giá mới ${formatMoney(nextPrice, currency)}/${auction.unit}!`
          : `${sup.companyName} now leads the auction at ${formatMoney(nextPrice, currency)}/${auction.unit}!`,
      });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Bid failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleAwardWinner = async (auction: ReverseAuction) => {
    if (!user || auction.isDemo || !auction.leadingSupplierId) return;
    setBusy(true);
    setNotice(null);
    try {
      await awardReverseAuction(auction.id);
      const order = await createEscrowOrder({
        buyerName: auction.buyerName,
        buyerCountry: auction.buyerCountry,
        supplierId: auction.leadingSupplierId,
        supplierOwnerUid: auction.leadingSupplierOwnerUid,
        supplierName: auction.leadingSupplierName,
        productId: auction.id,
        productTitle: `[Đấu giá ngược] ${auction.title}`,
        orderType: 'b2b_wholesale',
        quantity: auction.targetQty,
        unitPriceUsd: auction.currentBestUsd,
        freightUsd: auction.incoterm === 'FOB' || auction.incoterm === 'EXW' ? 0 : 450,
        incoterm: auction.incoterm,
        paymentPlan: 'split_30_70',
        settlementMethod: 'escrow_30_70',
        shippingAddress: auction.destinationPort,
      });
      onOrderCreated(
        isVi
          ? `Đã chốt nhà máy thắng thầu ${auction.leadingSupplierName} với giá ${formatMoney(auction.currentBestUsd, currency)}/${auction.unit} và lập đơn Ký quỹ ${order.orderCode}!`
          : `Awarded auction to ${auction.leadingSupplierName} at ${formatMoney(auction.currentBestUsd, currency)} and created Escrow Order ${order.orderCode}!`,
      );
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Failed to award auction.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner in Imperial Jade Obsidian + Gold Accent */}
      <div className="bg-[#0F294A] text-[#F8FAFC] border border-[#234770] rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7DD3FC]">
            <Gavel className="w-4 h-4" />
            <span>{isVi ? 'Phiên Đấu giá Ngược Trực tiếp Theo Khung giờ' : 'Live Timed B2B Reverse Auctions'}</span>
          </div>
          <h2 className="text-lg sm:text-2xl font-bold text-[#F8FAFC]">
            {isVi
              ? 'Nhà máy Việt Nam cùng hạ giá FOB trực tiếp trong 30 phút'
              : 'Verified Vietnamese Factories Bid Down FOB Prices Live'}
          </h2>
          <p className="text-xs sm:text-sm text-[#CBD5E1]">
            {isVi
              ? 'Người mua đặt giá trần mở phiên; các xưởng đủ điều kiện lần lượt chào mức giá thấp hơn theo thời gian thực. Hết giờ chọn ngay nhà máy thắng thầu lập đơn Ký quỹ.'
              : 'Buyers set a starting ceiling price; qualified factories compete by lowering unit FOB price in real time. Convert the winning bid directly into an Escrow contract.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0F294A] bg-[#7DD3FC] rounded-lg hover:bg-[#38BDF8] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {isVi ? 'Mở phiên Đấu giá ngược' : 'Launch Reverse Auction'}
        </button>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 border ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Create Reverse Auction Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateAuction}
          className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-6 space-y-4"
        >
          <h3 className="text-sm sm:text-base font-bold text-[#0F294A]">
            {isVi ? 'Thiết lập phiên Đấu giá ngược mới' : 'Configure New Timed Reverse Auction'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <label className="md:col-span-2 block">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Tên lô hàng cần đấu giá' : 'Lot Title'}
              </span>
              <input
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isVi ? 'VD: 10.000 kg Cà phê Robusta rang mộc đóng bao xuất khẩu EU' : 'e.g. 10,000 kg Fine Robusta Green Beans EU Spec'}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Ngành hàng' : 'Industry'}
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[lang][c]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
            <label className="block">
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Số lượng' : 'Quantity'}</span>
              <input
                type="number"
                required
                min={1}
                value={targetQty}
                onChange={(e) => setTargetQty(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Đơn vị' : 'Unit'}</span>
              <input
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Giá trần mở phiên (USD)' : 'Ceiling Price (USD)'}</span>
              <input
                type="number"
                required
                step="0.01"
                min={0.01}
                value={startCeilingUsd}
                onChange={(e) => setStartCeilingUsd(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#CBD5E1] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Thời lượng phiên' : 'Session Window'}</span>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value={30}>{isVi ? '30 phút (Nhanh)' : '30 Minutes'}</option>
                <option value={60}>{isVi ? '60 phút (Tiêu chuẩn)' : '60 Minutes'}</option>
                <option value={120}>{isVi ? '120 phút (Lô lớn)' : '120 Minutes'}</option>
              </select>
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Điều kiện giao' : 'Incoterm'}</span>
              <select
                value={incoterm}
                onChange={(e) => setIncoterm(e.target.value as Incoterm)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg bg-white"
              >
                <option value="FOB">FOB</option>
                <option value="CIF">CIF</option>
                <option value="DDP">DDP</option>
                <option value="EXW">EXW</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Cảng đích' : 'Destination Port'}</span>
              <input
                required
                value={destinationPort}
                onChange={(e) => setDestinationPort(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Yêu cầu chất lượng & Chứng chỉ' : 'Quality Specs & Certs'}</span>
              <input
                value={specsSummary}
                onChange={(e) => setSpecsSummary(e.target.value)}
                placeholder={isVi ? 'VD: Chứng chỉ HACCP/ISO, kiểm định SGS trước khi đóng container' : 'e.g. HACCP/ISO certified, SGS pre-shipment QC'}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 text-xs text-slate-600"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isVi ? 'Phát phiên Đấu giá ngược ngay' : 'Start Live Reverse Auction'}
            </button>
          </div>
        </form>
      )}

      {/* Auction Session Cards */}
      <div className="space-y-4">
        {auctions.map((auc) => {
          const remainingMs = auc.endsAtMs - nowMs;
          const isLive = auc.status === 'live' && remainingMs > 0;
          const savingsPct =
            auc.startCeilingUsd > 0
              ? Math.max(0, ((auc.startCeilingUsd - auc.currentBestUsd) / auc.startCeilingUsd) * 100)
              : 0;
          const totalSavingsUsd = Math.max(0, (auc.startCeilingUsd - auc.currentBestUsd) * auc.targetQty);
          const isOpen = activeAuctionId === auc.id;
          const isOwnerOrAdmin = user?.uid === auc.buyerUid || isAdmin;
          const suggestedMinus2 = Number((auc.currentBestUsd * 0.98).toFixed(2));
          const suggestedMinus5 = Number((auc.currentBestUsd * 0.95).toFixed(2));
          const draftBid = bidPriceInput[auc.id] ?? suggestedMinus2;

          return (
            <article
              key={auc.id}
              className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-6 space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#0F294A]">
                      {CATEGORY_LABELS[lang][auc.category]}
                    </span>
                    <span>·</span>
                    <span>
                      {auc.buyerName} ({auc.buyerCountry})
                    </span>
                    <span>·</span>
                    <span>
                      {auc.incoterm} {auc.destinationPort}
                    </span>
                    {auc.isDemo && (
                      <>
                        <span>·</span>
                        <span className="text-slate-400">{isVi ? 'Phiên mẫu' : 'Showcase'}</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#0F294A]">{auc.title}</h3>
                  {auc.specsSummary && (
                    <p className="text-xs text-slate-600 leading-relaxed">{auc.specsSummary}</p>
                  )}
                </div>

                {/* Live Countdown + Current Best Price */}
                <div className="grid grid-cols-3 lg:flex lg:items-center gap-3 sm:gap-5 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#EFEAE0] shrink-0">
                  <div>
                    <div className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#1D4ED8]" />
                      {isVi ? 'Còn lại' : 'Time Left'}
                    </div>
                    <div className="text-sm sm:text-base font-bold font-mono-num text-[#0F294A]">
                      {auc.status === 'awarded'
                        ? isVi
                          ? 'Đã chốt thầu'
                          : 'Awarded'
                        : formatCountdown(remainingMs, isVi)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">{isVi ? 'Giá trần' : 'Ceiling'}</div>
                    <div className="text-sm font-mono-num text-slate-500 line-through">
                      {formatMoney(auc.startCeilingUsd, currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-[#1D4ED8] inline-flex items-center gap-1">
                      <TrendingDown className="w-3 h-3" />
                      {isVi ? 'Giá thấp nhất' : 'Best FOB'}
                    </div>
                    <div className="text-base sm:text-lg font-bold font-mono-num text-[#1D4ED8]">
                      {formatMoney(auc.currentBestUsd, currency)}
                      <span className="text-[11px] font-normal text-slate-500">/{auc.unit}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Leading Factory & Savings Bar */}
              <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span className="text-slate-600">
                    {auc.leadingSupplierName ? (
                      <>
                        {isVi ? 'Đang dẫn đầu:' : 'Leading factory:'}{' '}
                        <strong className="text-[#0F294A]">{auc.leadingSupplierName}</strong> ·{' '}
                        <span className="font-mono-num">{auc.bidCount}</span>{' '}
                        {isVi ? 'lượt hạ giá' : 'bids'}
                      </>
                    ) : isVi ? (
                      'Chưa có nhà máy chào giá — hãy là xưởng đầu tiên hạ giá!'
                    ) : (
                      'No bids yet — be the first factory to bid!'
                    )}
                  </span>
                </div>
                {savingsPct > 0 && (
                  <div className="font-mono-num font-bold text-emerald-800">
                    {isVi
                      ? `Giảm ${savingsPct.toFixed(1)}% (Tiết kiệm ${formatMoney(totalSavingsUsd, currency)})`
                      : `-${savingsPct.toFixed(1)}% (Saved ${formatMoney(totalSavingsUsd, currency)})`}
                  </div>
                )}
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="text-xs text-slate-600 font-mono-num">
                  {isVi ? 'Khối lượng:' : 'Volume:'}{' '}
                  <strong className="text-[#0F294A]">
                    {auc.targetQty.toLocaleString()} {auc.unit}
                  </strong>{' '}
                  · {isVi ? 'Tổng giá trị hiện tại:' : 'Current lot total:'}{' '}
                  <strong className="text-[#0F294A]">
                    {formatMoney(auc.currentBestUsd * auc.targetQty, currency)}
                  </strong>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isOwnerOrAdmin && !auc.isDemo && auc.status === 'live' && auc.leadingSupplierId && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAwardWinner(auc)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-800 rounded-lg hover:bg-emerald-900 disabled:opacity-50 whitespace-nowrap"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {isVi ? 'Chốt nhà máy thắng thầu & Lập đơn Ký quỹ' : 'Award Winner & Open Escrow'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveAuctionId(isOpen ? null : auc.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] bg-[#0F294A] rounded-lg hover:bg-[#1E3A5F] transition-colors whitespace-nowrap"
                  >
                    <Gavel className="w-3.5 h-3.5 text-[#7DD3FC]" />
                    {isOpen
                      ? isVi
                        ? 'Thu gọn phòng đấu giá'
                        : 'Hide Bidding Room'
                      : isLive
                        ? isVi
                          ? 'Vào phòng Hạ giá ngay'
                          : 'Enter Live Bidding Room'
                        : isVi
                          ? 'Xem lịch sử hạ giá'
                          : 'View Bid Log'}
                  </button>
                </div>
              </div>

              {/* Expanded Live Bidding Panel */}
              {isOpen && (
                <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
                  {isLive && (
                    <div className="p-4 bg-[#EFF6FF] border border-[#EBD5A7] rounded-xl space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F294A]">
                          {isVi ? 'Đặt mức giá FOB thấp hơn để dẫn đầu phiên' : 'Submit Lower Competitive FOB Bid'}
                        </span>
                        {mySuppliers.length > 0 && (
                          <select
                            value={selectedSupplierId || mySuppliers[0]?.id}
                            onChange={(e) => setSelectedSupplierId(e.target.value)}
                            className="px-2.5 py-1 text-xs border border-[#CBD5E1] rounded-lg bg-white font-semibold"
                          >
                            {mySuppliers.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.companyName}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePlaceBid(auc, suggestedMinus2)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-lg hover:border-[#1D4ED8] font-mono-num"
                        >
                          -2% ({formatMoney(suggestedMinus2, currency)})
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePlaceBid(auc, suggestedMinus5)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-lg hover:border-[#1D4ED8] font-mono-num"
                        >
                          -5% ({formatMoney(suggestedMinus5, currency)})
                        </button>
                        <input
                          type="number"
                          step="0.01"
                          min={0.01}
                          value={draftBid}
                          onChange={(e) =>
                            setBidPriceInput((prev) => ({ ...prev, [auc.id]: Number(e.target.value) }))
                          }
                          aria-label={isVi ? 'Giá chào mới (USD)' : 'New Bid Price (USD)'}
                          className="w-28 px-2.5 py-1.5 text-xs font-mono-num bg-white border border-[#CBD5E1] rounded-lg"
                        />
                        <input
                          type="number"
                          min={1}
                          max={180}
                          value={bidLeadDays}
                          onChange={(e) => setBidLeadDays(Number(e.target.value))}
                          aria-label={isVi ? 'Ngày giao hàng' : 'Lead days'}
                          className="w-20 px-2.5 py-1.5 text-xs font-mono-num bg-white border border-[#CBD5E1] rounded-lg"
                          title={isVi ? 'Số ngày sản xuất' : 'Lead time days'}
                        />
                        <input
                          type="text"
                          value={bidNote}
                          onChange={(e) => setBidNote(e.target.value)}
                          placeholder={isVi ? 'Ghi chú (VD: Đã gồm kiểm định SGS)...' : 'Note (e.g. SGS included)...'}
                          className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handlePlaceBid(auc, draftBid)}
                          className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap"
                        >
                          {isVi ? 'Hạ giá ngay' : 'Place Lower Bid'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Bid Log */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#0F294A]">
                      {isVi ? 'Diễn biến hạ giá trực tiếp' : 'Live Descending Bid Log'}
                    </div>
                    {bids.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {auc.isDemo
                          ? isVi
                            ? `Phiên mẫu hiện ghi nhận ${auc.bidCount} lượt hạ giá, dẫn đầu bởi ${auc.leadingSupplierName} ở mức ${formatMoney(auc.currentBestUsd, currency)}/${auc.unit}.`
                            : `Showcase session has ${auc.bidCount} bids, led by ${auc.leadingSupplierName}.`
                          : isVi
                            ? 'Chưa có lượt hạ giá nào được ghi nhận.'
                            : 'No bids recorded yet.'}
                      </p>
                    ) : (
                      <div className="divide-y divide-[#EFEAE0] border border-[#E2E8F0] rounded-lg overflow-hidden">
                        {bids.map((b, idx) => (
                          <div
                            key={b.id}
                            className={`px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${
                              idx === 0 ? 'bg-[#EFF6FF]' : 'bg-white'
                            }`}
                          >
                            <div>
                              <span className="font-bold text-[#0F294A]">{b.supplierName}</span>
                              {idx === 0 && (
                                <span className="ml-2 text-[11px] font-bold text-[#1D4ED8]">
                                  {isVi ? '· Dẫn đầu' : '· Leading'}
                                </span>
                              )}
                              <div className="text-[11px] text-slate-500">
                                {isVi ? `Giao hàng ${b.leadTimeDays} ngày` : `${b.leadTimeDays}d lead`}
                                {b.notes ? ` · ${b.notes}` : ''}
                              </div>
                            </div>
                            <div className="font-mono-num font-bold text-[#1D4ED8] text-sm shrink-0">
                              {formatMoney(b.bidPriceUsd, currency)}/{auc.unit}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
