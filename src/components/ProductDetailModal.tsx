import { useMemo, useState } from 'react';
import {
  Anchor,
  Box,
  Calculator,
  CheckCircle2,
  FileText,
  Landmark,
  Lock,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  EscrowOrder,
  Incoterm,
  LangCode,
  PaymentPlan,
  ProductListing,
  SettlementMethod,
  TradeCreditLine,
} from '../types';
import { CATEGORY_LABELS, CURRENCY_RATES, Dictionary, formatMoney } from '../i18n/translations';
import { calculateContainerLoad, VIETNAM_FTA_MARKETS } from '../lib/tradeCalculators';
import { SafeImage } from './SafeImage';
import { CompanyLogoBadge } from './CompanyLogoBadge';
import { useAuth } from '../context/AuthContext';
import { createEscrowOrder, createTradeInquiry, drawTradeCredit } from '../services/tradeService';
import { ProformaInvoiceModal } from './ProformaInvoiceModal';

interface ProductDetailModalProps {
  product: ProductListing;
  lang: LangCode;
  currency: CurrencyCode;
  t: Dictionary;
  myBuyerOrders?: EscrowOrder[];
  myCreditLine?: TradeCreditLine | null;
  onClose: () => void;
  onOpenRetail: () => void;
  onOpenWorkspace?: () => void;
  onAddToRetailCart: (product: ProductListing, qty: number) => void;
  onAddToSampleBasket?: (product: ProductListing) => void;
  onOrderCreated: (message: string) => void;
  onViewSupplier: (supplierId: string) => void;
}

export function ProductDetailModal({
  product,
  lang,
  currency,
  t,
  myBuyerOrders = [],
  myCreditLine = null,
  onClose,
  onOpenRetail,
  onOpenWorkspace,
  onAddToRetailCart,
  onAddToSampleBasket,
  onOrderCreated,
  onViewSupplier,
}: ProductDetailModalProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [quantity, setQuantity] = useState(product.moq);
  const [incoterm, setIncoterm] = useState<Incoterm>('FOB');
  const [marketIdx, setMarketIdx] = useState(0);
  const [shipMode, setShipMode] = useState<'sea' | 'air'>('sea');
  const [settlementMethod, setSettlementMethod] = useState<SettlementMethod>('escrow_30_70');
  const [lockFxRate, setLockFxRate] = useState(true);
  const [shippingAddress, setShippingAddress] = useState(
    profile?.country ? `${profile.companyName || profile.displayName}, ${profile.country}` : '',
  );
  const [showInquiry, setShowInquiry] = useState(false);
  const [showDraftPi, setShowDraftPi] = useState(false);
  const [inquirySubject, setInquirySubject] = useState(
    isVi
      ? `Hỏi giá sỉ & gia công: ${product.title.slice(0, 60)}`
      : `OEM / Wholesale Inquiry: ${product.title.slice(0, 60)}`,
  );
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const paymentPlan: PaymentPlan = settlementMethod === 'escrow_30_70' ? 'split_30_70' : 'full_100';
  const lockedCurrency: CurrencyCode = lockFxRate ? currency : 'USD';
  const lockedRate = CURRENCY_RATES[lockedCurrency].rate;

  const activeUnitPrice = useMemo(() => {
    if (quantity >= product.tier3Qty) return product.tier3PriceUsd;
    if (quantity >= product.tier2Qty) return product.tier2PriceUsd;
    return product.tier1PriceUsd;
  }, [quantity, product]);

  const market = VIETNAM_FTA_MARKETS[marketIdx];
  const mfnRate = market.mfnRates[product.category];
  const ftaRate = market.ftaRates[product.category];

  const containerLoad = useMemo(
    () => calculateContainerLoad(quantity, product.category),
    [quantity, product.category],
  );

  const freightUsd = useMemo(() => {
    if (incoterm === 'EXW' || incoterm === 'FOB') return 0;
    if (shipMode === 'sea') {
      if (containerLoad.totalCbm >= 55) return 2450;
      if (containerLoad.totalCbm >= 28) return 1550;
      return Number(Math.max(180, containerLoad.totalCbm * 88).toFixed(2));
    }
    return Number(Math.max(140, containerLoad.totalWeightKg * 3.8).toFixed(2));
  }, [incoterm, shipMode, containerLoad]);

  const subtotalUsd = Number((quantity * activeUnitPrice).toFixed(2));
  const mfnDutyUsd = Number(((subtotalUsd * mfnRate) / 100).toFixed(2));
  const ftaDutyUsd = Number(((subtotalUsd * ftaRate) / 100).toFixed(2));
  const ftaSavingsUsd = Number((mfnDutyUsd - ftaDutyUsd).toFixed(2));
  const escrowFeeUsd = Number((subtotalUsd * 0.015).toFixed(2));

  // Automatic Sample-Fee Deduction if buyer already ordered sample from this factory
  const eligibleSampleOrders = useMemo(
    () =>
      myBuyerOrders.filter(
        (o) =>
          o.orderType === 'sample' &&
          o.supplierId === product.supplierId &&
          o.status !== 'refunded' &&
          o.status !== 'disputed',
      ),
    [myBuyerOrders, product.supplierId],
  );
  const sampleCreditUsd = useMemo(() => {
    if (quantity < product.moq || eligibleSampleOrders.length === 0) return 0;
    const rawCredit = eligibleSampleOrders.reduce((s, o) => s + o.unitPriceUsd * o.quantity, 0);
    return Number(Math.min(subtotalUsd * 0.25, rawCredit).toFixed(2));
  }, [eligibleSampleOrders, quantity, product.moq, subtotalUsd]);

  const grandTotalUsd = Number(Math.max(0, subtotalUsd - sampleCreditUsd + freightUsd + escrowFeeUsd).toFixed(2));
  const deposit30Usd = Number((grandTotalUsd * 0.3).toFixed(2));

  const availableCreditUsd =
    myCreditLine && myCreditLine.status === 'approved'
      ? Math.max(0, Number((myCreditLine.approvedLimitUsd - myCreditLine.usedLimitUsd).toFixed(2)))
      : 0;
  const isNetCreditMethod = settlementMethod === 'net_30' || settlementMethod === 'net_60';
  const creditDeferredUsd = Number((grandTotalUsd * 0.8).toFixed(2));

  const handlePlaceOrder = async (mode: 'b2b_wholesale' | 'sample') => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (product.isDemo) {
      setFeedback({
        type: 'err',
        text: isVi
          ? 'Sản phẩm đang ở dữ liệu mẫu. Quản trị viên hãy vào Quản trị Hệ thống nhấn "Đồng bộ dữ liệu mẫu lên hệ thống" để giao dịch trực tiếp.'
          : 'This showcase listing is not yet synced to Firestore. Sign in as Admin and click "Sync Catalog to Live Firestore" in Admin CMS first.',
      });
      return;
    }
    if (mode === 'b2b_wholesale' && isNetCreditMethod) {
      if (!myCreditLine || myCreditLine.status !== 'approved') {
        setFeedback({
          type: 'err',
          text: isVi
            ? 'Tài khoản chưa có hạn mức công nợ trả chậm được duyệt. Hãy đăng ký tại Quản trị -> Tài khoản Người mua.'
            : 'No approved Net-30/60 credit line found. Apply in Console -> Buyer Account.',
        });
        return;
      }
      if (creditDeferredUsd > availableCreditUsd) {
        setFeedback({
          type: 'err',
          text: isVi
            ? `Phần trả chậm (${formatMoney(creditDeferredUsd, currency)}) vượt quá hạn mức khả dụng (${formatMoney(availableCreditUsd, currency)}).`
            : `Deferred amount (${formatMoney(creditDeferredUsd, currency)}) exceeds available credit (${formatMoney(availableCreditUsd, currency)}).`,
        });
        return;
      }
    }

    const addr = shippingAddress.trim() || market.marketLabel;
    setSubmitting(true);
    setFeedback(null);
    try {
      const orderQty = mode === 'sample' ? 1 : Math.max(product.moq, quantity);
      const unitP = mode === 'sample' ? product.samplePriceUsd : activeUnitPrice;
      const fUsd = mode === 'sample' ? 18 : freightUsd;
      const effSettlement: SettlementMethod = mode === 'sample' ? 'escrow_vault' : settlementMethod;
      const effPlan: PaymentPlan =
        effSettlement === 'escrow_30_70' || effSettlement === 'net_30' || effSettlement === 'net_60'
          ? 'split_30_70'
          : 'full_100';
      const dueDays = effSettlement === 'net_60' ? 60 : effSettlement === 'net_30' ? 30 : 0;
      const creditDueDate =
        dueDays > 0
          ? new Date(Date.now() + dueDays * 86400000).toISOString().slice(0, 10)
          : '';

      const created = await createEscrowOrder({
        orderType: mode,
        paymentPlan: effPlan,
        settlementMethod: effSettlement,
        fxLockedCurrency: lockedCurrency,
        fxLockedRate: lockedRate,
        sampleCreditDeductedUsd: mode === 'b2b_wholesale' ? sampleCreditUsd : 0,
        creditDueDate,
        buyerName: profile?.displayName || user.displayName || (isVi ? 'Khách mua hàng' : 'Global Buyer'),
        buyerCountry: profile?.country || market.marketLabel.split('(')[0].trim(),
        shippingAddress: addr,
        supplierId: product.supplierId,
        supplierOwnerUid: product.supplierOwnerUid,
        supplierName: product.supplierName,
        productId: product.id,
        productTitle: product.title,
        quantity: orderQty,
        unitPriceUsd: unitP,
        freightUsd: fUsd,
        incoterm: mode === 'sample' ? 'AIR_EXPRESS' : incoterm,
      });

      if (mode === 'b2b_wholesale' && isNetCreditMethod && myCreditLine) {
        await drawTradeCredit(myCreditLine, creditDeferredUsd);
      }

      const methodLabel =
        effSettlement === 'net_60'
          ? isVi
            ? 'Công nợ trả chậm 60 ngày'
            : 'Net-60 Trade Credit'
          : effSettlement === 'net_30'
            ? isVi
              ? 'Công nợ trả chậm 30 ngày'
              : 'Net-30 Trade Credit'
            : effSettlement === 'lc_sight'
              ? isVi
                ? 'Thư Tín Dụng L/C trả ngay'
                : 'L/C at Sight'
              : effSettlement === 'escrow_30_70'
                ? isVi
                  ? 'Cọc 30% / 70% theo vận đơn'
                  : '30/70 Split Escrow'
                : isVi
                  ? 'Ký quỹ toàn bộ 100%'
                  : '100% Escrow Vault';
      onOrderCreated(
        isVi
          ? `Đã tạo đơn ${created.orderCode} (${methodLabel}${sampleCreditUsd > 0 && mode === 'b2b_wholesale' ? ` · Đã trừ phí mẫu ${formatMoney(sampleCreditUsd, currency)}` : ''}). Mở mục Quản trị để theo dõi & tải hóa đơn hợp đồng.`
          : `Order ${created.orderCode} created (${methodLabel}). Open Console to manage Escrow and Proforma Invoice.`,
      );
      onClose();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : isVi ? 'Không tạo được đơn hàng.' : 'Failed to create escrow order.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendInquiry = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (product.isDemo) {
      setFeedback({
        type: 'err',
        text: isVi
          ? 'Cần đồng bộ dữ liệu mẫu lên hệ thống trong Quản trị Hệ thống trước khi mở Phòng Đàm phán.'
          : 'Sync showcase data to Firestore in Admin CMS before opening live negotiation rooms.',
      });
      return;
    }
    if (inquiryMessage.trim().length < 5) {
      setFeedback({
        type: 'err',
        text: isVi ? 'Vui lòng nhập nội dung chi tiết hơn.' : 'Please enter at least 5 characters.',
      });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await createTradeInquiry({
        buyerName: profile?.displayName || user.displayName || (isVi ? 'Khách mua hàng' : 'Global Buyer'),
        supplierId: product.supplierId,
        supplierOwnerUid: product.supplierOwnerUid,
        supplierName: product.supplierName,
        productId: product.id,
        productTitle: product.title,
        subject: inquirySubject,
        message: inquiryMessage,
      });
      setFeedback({
        type: 'ok',
        text: isVi
          ? 'Đã mở Phòng Đàm phán trực tiếp với nhà máy! Xem trong Quản trị -> Tài khoản Người mua.'
          : 'Live negotiation room opened! View in Console -> Buyer Account.',
      });
      setInquiryMessage('');
      setShowInquiry(false);
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : isVi ? 'Gửi yêu cầu thất bại.' : 'Failed to send inquiry.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-6xl max-h-[94vh] sm:max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">
              {CATEGORY_LABELS[lang][product.category]} · {isVi ? 'Mã HS' : 'HS'} {product.hsCode} · {product.fobPort}
            </p>
            <h2 className="text-sm sm:text-lg font-semibold text-slate-900 truncate">{product.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 p-4 sm:p-6">
          {/* Left Column: Product Imagery + Container CBM Optimizer + Retail Bridge */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-5">
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              <SafeImage
                src={product.imageUrl}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewSupplier(product.supplierId);
                  }}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 hover:text-[#C2410C] text-left"
                >
                  <CompanyLogoBadge
                    supplierId={product.supplierId}
                    companyName={product.supplierName}
                    size="sm"
                  />
                  <span>{product.supplierName}</span>
                </button>
                <span className="text-[11px] sm:text-xs font-medium text-emerald-700 whitespace-nowrap">
                  {isVi ? 'Nhà máy VN đã kiểm định' : 'Verified Vietnam Factory'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {product.supplierProvince}, {isVi ? 'Việt Nam' : 'Vietnam'} · {product.certifications.join(' · ')}
              </p>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1">{product.specsSummary}</p>
            </div>

            {/* Container 20ft / 40HQ CBM Load Optimizer */}
            <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                  <Box className="w-4 h-4 text-[#C2410C]" />
                  {isVi ? 'Tối ưu xếp hàng Container' : 'Container CBM Load Optimizer'}
                </span>
                <span className="text-[11px] font-semibold text-slate-600">
                  {containerLoad.recommendedContainer}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-mono-num">
                <div>
                  <span className="text-[11px] text-slate-500 block font-sans">
                    {isVi ? 'Số thùng' : 'Cartons'}
                  </span>
                  <span className="font-semibold text-slate-900">{containerLoad.cartons}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block font-sans">
                    {isVi ? 'Thể tích' : 'Volume'}
                  </span>
                  <span className="font-semibold text-slate-900">{containerLoad.totalCbm} m³</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block font-sans">
                    {isVi ? 'Trọng lượng' : 'Gross Wt'}
                  </span>
                  <span className="font-semibold text-slate-900">{containerLoad.totalWeightKg} kg</span>
                </div>
              </div>

              <div className="space-y-2 text-[11px]">
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>{isVi ? 'Container 20 feet (28 m³)' : '20ft GP Container (28 CBM)'}</span>
                    <span className="font-mono-num font-semibold">{containerLoad.fill20ftPct}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-900 rounded-full transition-all"
                      style={{ width: `${containerLoad.fill20ftPct}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-600 mb-1">
                    <span>{isVi ? 'Container 40 feet cao (68 m³)' : '40ft High Cube (68 CBM)'}</span>
                    <span className="font-mono-num font-semibold">{containerLoad.fill40hqPct}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#C2410C] rounded-full transition-all"
                      style={{ width: `${containerLoad.fill40hqPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(product.stockQty, containerLoad.maxUnits20ft))}
                  className="flex-1 py-1.5 px-2 text-[11px] font-semibold bg-white border border-slate-300 rounded hover:bg-slate-100"
                >
                  {isVi ? 'Đầy cont 20ft' : 'Fill 20ft'} ({Math.min(product.stockQty, containerLoad.maxUnits20ft).toLocaleString()})
                </button>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(product.stockQty, containerLoad.maxUnits40hq))}
                  className="flex-1 py-1.5 px-2 text-[11px] font-semibold bg-white border border-slate-300 rounded hover:bg-slate-100"
                >
                  {isVi ? 'Đầy cont 40HQ' : 'Fill 40HQ'} ({Math.min(product.stockQty, containerLoad.maxUnits40hq).toLocaleString()})
                </button>
              </div>
            </div>

            {/* Linked VietExpress Retail Bridge */}
            {product.channel !== 'b2b' && (
              <div className="p-3.5 sm:p-4 bg-white border border-slate-200 rounded-lg space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {isVi ? 'Mua lẻ trực tiếp VietExpress' : 'VietExpress Direct Retail'}
                  </span>
                  <span className="font-mono-num text-sm font-semibold text-[#C2410C]">
                    {formatMoney(product.retailPriceUsd, currency)} / 1 {product.unit}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onAddToRetailCart(product, 1);
                      onClose();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {t.addToCart}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRetail();
                    }}
                    className="px-3 py-2 text-xs font-medium text-[#C2410C] hover:underline whitespace-nowrap"
                  >
                    {t.shopRetailLink}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Tiered Pricing + Vietnam FTA Tariff Engine + Settlement & FX Lock */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            {/* Tiered Wholesale Table */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  {isVi ? 'Bảng giá sỉ xuất khẩu theo sản lượng' : 'B2B Wholesale Price Tiers'}
                </h3>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <ShieldCheck className="w-4 h-4" />
                  {t.escrowProtected}
                </span>
              </div>
              <div className="grid grid-cols-3 border border-slate-200 rounded-lg divide-x divide-slate-200 bg-slate-50/70">
                {[
                  { min: product.tier1Qty, max: product.tier2Qty - 1, price: product.tier1PriceUsd },
                  { min: product.tier2Qty, max: product.tier3Qty - 1, price: product.tier2PriceUsd },
                  { min: product.tier3Qty, max: null, price: product.tier3PriceUsd },
                ].map((tier, idx) => {
                  const isActive = activeUnitPrice === tier.price;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setQuantity(tier.min)}
                      className={`p-2.5 sm:p-3.5 text-left transition-colors ${
                        isActive ? 'bg-white ring-1 ring-inset ring-[#C2410C]' : 'hover:bg-white'
                      }`}
                    >
                      <div className="text-[11px] sm:text-xs text-slate-500 font-mono-num">
                        {tier.max ? `${tier.min}–${tier.max}` : `${tier.min}+`} {product.unit}
                      </div>
                      <div className="mt-0.5 text-sm sm:text-lg font-bold font-mono-num text-slate-900">
                        {formatMoney(tier.price, currency)}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-slate-500">
                        / {product.unit}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vietnam FTA Tariff Advantage Panel */}
            <div className="p-3.5 sm:p-4 bg-emerald-50/60 border border-emerald-200 rounded-lg space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-950 inline-flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 text-emerald-700" />
                  {isVi ? 'Ưu đãi thuế xuất khẩu theo Hiệp định thương mại VN' : 'Vietnam FTA Preferential Tariff Engine'}
                </span>
                <span className="text-xs font-semibold text-emerald-800">{market.agreement}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label>
                  <span className="text-emerald-900 font-medium block mb-1">
                    {isVi ? 'Thị trường nhập khẩu đích' : 'Import Market / Trade Bloc'}
                  </span>
                  <select
                    value={marketIdx}
                    onChange={(e) => setMarketIdx(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-slate-900"
                  >
                    {VIETNAM_FTA_MARKETS.map((m, i) => (
                      <option key={m.id} value={i}>
                        {m.marketLabel}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-3 gap-2 items-center bg-white border border-emerald-200 rounded-lg p-2.5">
                  <div>
                    <span className="text-[10px] text-slate-500 block">
                      {isVi ? 'Thuế thường' : 'Standard MFN'}
                    </span>
                    <span className="font-mono-num font-semibold text-slate-500 line-through">
                      {mfnRate}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-700 block font-semibold">
                      {isVi ? 'Thuế ưu đãi' : 'VN FTA Duty'}
                    </span>
                    <span className="font-mono-num font-bold text-emerald-700 text-sm">
                      {ftaRate}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">
                      {isVi ? 'Tiết kiệm' : 'Est. Saved'}
                    </span>
                    <span className="font-mono-num font-bold text-emerald-800">
                      {formatMoney(ftaSavingsUsd, currency)}
                    </span>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-emerald-900">
                {isVi ? 'Chứng nhận xuất xứ cần kèm:' : 'Required Origin Document:'}{' '}
                <strong>{market.coForm}</strong> · {isVi ? 'Mã HS' : 'HS'} {product.hsCode}
              </p>
            </div>

            {/* Order Terms, Settlement Method (30/70, 100%, L/C Sight) & FX Rate Lock */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Calculator className="w-4 h-4 text-slate-500" />
                {t.landedCostTitle}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                <label className="block text-xs">
                  <span className="text-slate-600 font-medium block mb-1">
                    {isVi ? `Số lượng (${product.unit})` : `Quantity (${product.unit})`}
                  </span>
                  <input
                    type="number"
                    min={product.moq}
                    max={product.stockQty}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || product.moq))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono-num text-sm text-slate-900"
                  />
                </label>

                <label className="block text-xs">
                  <span className="text-slate-600 font-medium block mb-1">
                    {isVi ? 'Điều kiện giao hàng' : 'Incoterms 2020'}
                  </span>
                  <select
                    value={incoterm}
                    onChange={(e) => setIncoterm(e.target.value as Incoterm)}
                    className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs sm:text-sm text-slate-900"
                  >
                    <option value="FOB">FOB ({product.fobPort})</option>
                    <option value="CIF">{isVi ? 'CIF (Gồm bảo hiểm & cước)' : 'CIF (Cost + Insurance + Freight)'}</option>
                    <option value="DDP">{isVi ? 'DDP (Giao tận kho đã nộp thuế)' : 'DDP (Delivered Duty Paid)'}</option>
                    <option value="EXW">{isVi ? 'EXW (Nhận tại xưởng VN)' : 'EXW (Ex-Factory Vietnam)'}</option>
                  </select>
                </label>

                <div className="block text-xs col-span-2 sm:col-span-1">
                  <span className="text-slate-600 font-medium block mb-1">
                    {isVi ? 'Phương thức vận chuyển' : 'Freight Mode'}
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setShipMode('sea')}
                      className={`py-1.5 text-xs font-medium rounded-md ${
                        shipMode === 'sea' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {isVi ? 'Đường biển' : 'Sea FCL/LCL'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShipMode('air')}
                      className={`py-1.5 text-xs font-medium rounded-md ${
                        shipMode === 'air' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {isVi ? 'Hàng không' : 'Air Cargo'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Settlement Method Selector: 30/70 | 100% | L/C Sight | Net-30/60 Credit */}
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-600 font-medium">
                    {isVi ? 'Phương thức thanh toán bảo đảm' : 'Settlement & Trade Finance Method'}
                  </span>
                  {myCreditLine?.status === 'approved' ? (
                    <span className="font-mono-num text-[11px] font-semibold text-emerald-700">
                      {isVi ? 'Hạn mức trả chậm khả dụng:' : 'Available Credit:'}{' '}
                      {formatMoney(availableCreditUsd, currency)} ({myCreditLine.termDays} {isVi ? 'ngày' : 'days'})
                    </span>
                  ) : (
                    onOpenWorkspace && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenWorkspace();
                        }}
                        className="text-[11px] font-semibold text-[#C2410C] hover:underline"
                      >
                        {isVi ? 'Đăng ký hạn mức trả chậm 30–60 ngày' : 'Apply for Net-30/60 Credit'}
                      </button>
                    )
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setSettlementMethod('escrow_30_70')}
                    className={`py-2 px-2 text-xs rounded-md transition-colors ${
                      settlementMethod === 'escrow_30_70'
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600'
                    }`}
                  >
                    {isVi ? 'Ký quỹ 30/70' : '30/70 Escrow'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettlementMethod('escrow_vault')}
                    className={`py-2 px-2 text-xs rounded-md transition-colors ${
                      settlementMethod === 'escrow_vault'
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600'
                    }`}
                  >
                    {isVi ? 'Ký quỹ 100%' : '100% Vault'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettlementMethod('lc_sight')}
                    className={`py-2 px-2 text-xs rounded-md transition-colors ${
                      settlementMethod === 'lc_sight'
                        ? 'bg-white text-[#C2410C] shadow-xs font-semibold'
                        : 'text-slate-600'
                    }`}
                  >
                    {isVi ? 'L/C trả ngay' : 'L/C at Sight'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSettlementMethod(myCreditLine?.termDays === 60 ? 'net_60' : 'net_30')
                    }
                    className={`py-2 px-2 text-xs rounded-md transition-colors ${
                      isNetCreditMethod
                        ? 'bg-white text-emerald-800 shadow-xs font-semibold'
                        : 'text-slate-600'
                    }`}
                  >
                    {isVi
                      ? `Trả chậm ${myCreditLine?.termDays || 30} ngày`
                      : `Net-${myCreditLine?.termDays || 30} Credit`}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <label className="block text-xs">
                  <span className="text-slate-600 font-medium block mb-1">
                    {isVi ? 'Địa chỉ kho nhận / Cảng đích' : 'Consignee / Port Address'}
                  </span>
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder={isVi ? 'Nhập tên cảng đích hoặc kho nhận...' : 'Warehouse or destination port...'}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                    <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>
                      {isVi ? 'Khóa tỷ giá bảo vệ' : 'FX Rate Lock'}{' '}
                      <span className="font-mono-num text-emerald-700 font-semibold">
                        ({currency} {CURRENCY_RATES[currency].rate.toLocaleString()})
                      </span>
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={lockFxRate}
                    onChange={(e) => setLockFxRate(e.target.checked)}
                    className="w-4 h-4 accent-[#C2410C]"
                  />
                </label>
              </div>

              {/* Financial Breakdown */}
              <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>
                    {isVi ? 'Tiền hàng' : 'Goods Subtotal'} ({quantity.toLocaleString()} × {formatMoney(activeUnitPrice, currency)})
                  </span>
                  <span className="font-mono-num text-slate-900">{formatMoney(subtotalUsd, currency)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Anchor className="w-3.5 h-3.5" />
                    {isVi ? 'Vận chuyển' : 'Logistics'} ({incoterm})
                  </span>
                  <span className="font-mono-num text-slate-900">
                    {freightUsd === 0 ? (isVi ? 'Người mua chịu theo FOB/EXW' : 'Buyer FOB/EXW') : formatMoney(freightUsd, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{isVi ? 'Phí bảo đảm giao dịch ký quỹ (1,5%)' : 'VietSource Escrow Trade Assurance (1.5%)'}</span>
                  <span className="font-mono-num text-slate-900">{formatMoney(escrowFeeUsd, currency)}</span>
                </div>
                {sampleCreditUsd > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>
                      {isVi
                        ? 'Tự động khấu trừ phí hàng mẫu đã đặt tại xưởng'
                        : 'Auto-Deducted Prior Sample Fee Credit'}
                    </span>
                    <span className="font-mono-num">-{formatMoney(sampleCreditUsd, currency)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                  <span>{isVi ? 'Tổng giá trị hợp đồng' : 'Contract Total'}</span>
                  <span className="font-mono-num text-[#C2410C]">{formatMoney(grandTotalUsd, currency)}</span>
                </div>
                {settlementMethod === 'escrow_30_70' && (
                  <div className="flex justify-between text-xs text-emerald-800 font-medium">
                    <span>{isVi ? 'Đợt 1: Cọc sản xuất 30% (70% thanh toán khi có vận đơn)' : 'Initial 30% Production Deposit (70% against B/L)'}</span>
                    <span className="font-mono-num font-bold">{formatMoney(deposit30Usd, currency)}</span>
                  </div>
                )}
                {isNetCreditMethod && (
                  <div className="text-[11px] text-emerald-900 font-medium">
                    {isVi
                      ? `Đặt cọc 20% (${formatMoney(grandTotalUsd * 0.2, currency)}), 80% còn lại (${formatMoney(creditDeferredUsd, currency)}) thanh toán trả chậm sau ${settlementMethod === 'net_60' ? 60 : 30} ngày kể từ khi nhận hàng.`
                      : `20% deposit (${formatMoney(grandTotalUsd * 0.2, currency)}), remaining 80% (${formatMoney(creditDeferredUsd, currency)}) deferred Net-${settlementMethod === 'net_60' ? 60 : 30}.`}
                  </div>
                )}
                {settlementMethod === 'lc_sight' && (
                  <div className="text-[11px] text-slate-700 font-medium">
                    {isVi
                      ? 'Thanh toán qua Thư Tín Dụng ngân hàng (L/C trả ngay) khi nhà máy xuất trình đủ bộ chứng từ: Vận đơn gốc, C/O và Biên bản kiểm định.'
                      : 'Settled via Bank Irrevocable L/C at Sight upon exporter presenting original B/L, C/O, and QC Pass certificate.'}
                  </div>
                )}
              </div>
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-lg text-xs font-medium flex items-start gap-2 ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Primary Action Controls */}
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handlePlaceOrder('b2b_wholesale')}
                className="sm:flex-1 sm:min-w-[190px] px-5 py-3 text-sm font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {t.buyWholesaleEscrow}
              </button>

              <div className="grid grid-cols-2 sm:flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowDraftPi(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-3 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <FileText className="w-4 h-4" />
                  {isVi ? 'Xem hợp đồng PDF' : 'Draft PI / PDF'}
                </button>

                {product.sampleAvailable && onAddToSampleBasket && (
                  <button
                    type="button"
                    onClick={() => {
                      onAddToSampleBasket(product);
                      onClose();
                    }}
                    className="px-3 py-2.5 sm:py-3 text-xs font-semibold text-[#C2410C] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 whitespace-nowrap"
                  >
                    {isVi ? 'Gom khay mẫu' : 'Add to Sample Hub'} ({formatMoney(product.samplePriceUsd, currency)})
                  </button>
                )}

                {product.sampleAvailable && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handlePlaceOrder('sample')}
                    className="px-3 py-2.5 sm:py-3 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                  >
                    {t.orderSample} ({formatMoney(product.samplePriceUsd, currency)})
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowInquiry((v) => !v)}
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-3 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap"
                >
                  <MessageSquare className="w-4 h-4" />
                  {t.sendInquiry}
                </button>
              </div>
            </div>

            {/* Expandable Direct Negotiation Inquiry Form */}
            {showInquiry && (
              <div className="p-4 border border-slate-200 rounded-lg space-y-3 bg-white">
                <h4 className="text-sm font-semibold text-slate-900">
                  {isVi
                    ? `Mở Phòng Đàm phán trực tiếp với ${product.supplierName}`
                    : `Open Live Negotiation Room with ${product.supplierName}`}
                </h4>
                <input
                  type="text"
                  value={inquirySubject}
                  onChange={(e) => setInquirySubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  value={inquiryMessage}
                  onChange={(e) => setInquiryMessage(e.target.value)}
                  placeholder={
                    isVi
                      ? 'Chia sẻ số lượng dự kiến, yêu cầu chứng nhận xuất xứ C/O, quy cách đóng gói nhãn riêng...'
                      : 'Share target volume, C/O Form EUR.1/CPTPP requirement, OEM packaging specs...'
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowInquiry(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600"
                  >
                    {isVi ? 'Hủy' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSendInquiry}
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                  >
                    {isVi ? 'Mở phòng đàm phán' : 'Start Negotiation Room'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Instant Draft Proforma Invoice Preview */}
      {showDraftPi && (
        <ProformaInvoiceModal
          lang={lang}
          currency={currency}
          onClose={() => setShowDraftPi(false)}
          order={{
            id: 'draft_pi',
            orderCode: `NHAP-${product.hsCode.replace(/\./g, '').slice(0, 6)}`,
            orderType: 'b2b_wholesale',
            paymentPlan,
            settlementMethod,
            fxLockedCurrency: lockedCurrency,
            fxLockedRate: lockedRate,
            tradeDocs: [`${market.coForm} (${isVi ? 'Dự kiến cấp' : 'Scheduled'})`],
            depositPaidUsd: 0,
            balancePaidUsd: 0,
            buyerUid: user?.uid || 'guest',
            buyerName: profile?.displayName || user?.displayName || (isVi ? 'Doanh nghiệp nhập khẩu' : 'International Importer'),
            buyerCountry: market.marketLabel,
            shippingAddress: shippingAddress.trim() || market.marketLabel,
            supplierId: product.supplierId,
            supplierOwnerUid: product.supplierOwnerUid,
            supplierName: product.supplierName,
            productId: product.id,
            productTitle: product.title,
            quantity,
            unitPriceUsd: activeUnitPrice,
            freightUsd,
            escrowFeeUsd,
            totalUsd: grandTotalUsd,
            incoterm,
            status: 'pending_deposit',
            escrowStatus: 'awaiting_funds',
            trackingNumber: '',
            disputeReason: '',
          }}
        />
      )}
    </div>
  );
}
