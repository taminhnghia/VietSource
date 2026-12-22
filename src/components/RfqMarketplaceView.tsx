import { useEffect, useMemo, useState } from 'react';
import { Banknote, BellRing, Calculator, CheckCircle2, FileSignature, FileText, Gavel, Plane, Plus, Radar, Scale, Send, Sparkles, TrendingUp } from 'lucide-react';
import {
  CurrencyCode,
  EscrowOrder,
  Incoterm,
  LangCode,
  ProductCategory,
  ProductListing,
  RfqQuote,
  RfqRequest,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS, Dictionary, formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  acceptRfqQuote,
  createEscrowOrder,
  createRfqRequest,
  dispatchRfqMatchesToSuppliers,
  fetchQuotesForRfq,
  submitRfqQuote,
} from '../services/tradeService';
import { matchesGlobalQuery } from '../lib/globalSearch';
import { matchQualifiedSuppliersForRfq } from '../lib/rfqMatcher';
import { ReverseAuctionHub } from './ReverseAuctionHub';
import { RfqQuoteMatrixModal } from './RfqQuoteMatrixModal';
import { HsTariffRadar } from './HsTariffRadar';
import { InvoiceFactoringHub } from './InvoiceFactoringHub';
import { BlanketContractHub } from './BlanketContractHub';
import { MultimodalFreightHub } from './MultimodalFreightHub';
import { MarketPulseHub } from './MarketPulseHub';
import { LandedCostCalculatorHub } from './LandedCostCalculatorHub';
import { AiSourcingHub } from './AiSourcingHub';

export type RfqSubView =
  | 'rfq'
  | 'ai_sourcing'
  | 'auction'
  | 'hs_radar'
  | 'market_pulse'
  | 'landed_cost'
  | 'factoring'
  | 'blanket_po'
  | 'multimodal';

interface RfqMarketplaceViewProps {
  rfqs: RfqRequest[];
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  mySuppliers: SupplierStorefront[];
  orders?: EscrowOrder[];
  lang: LangCode;
  currency: CurrencyCode;
  t: Dictionary;
  searchQuery?: string;
  focusRfqId?: string | null;
  requestedSubView?: RfqSubView;
  onClearFocusRfq?: () => void;
  onAddToSourcingBoard?: (product: ProductListing, qty: number, targetUsd: number, note: string) => void;
  onRefreshCatalog: () => Promise<void>;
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

export function RfqMarketplaceView({
  rfqs,
  suppliers,
  products,
  mySuppliers,
  orders = [],
  lang,
  currency,
  t,
  searchQuery = '',
  focusRfqId = null,
  requestedSubView,
  onClearFocusRfq,
  onAddToSourcingBoard,
  onRefreshCatalog,
  onOrderCreated,
}: RfqMarketplaceViewProps) {
  const { user, profile, isAdmin, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [showPostForm, setShowPostForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('agri_coffee');
  const [targetQty, setTargetQty] = useState(1000);
  const [unit, setUnit] = useState('kg');
  const [targetPriceUsd, setTargetPriceUsd] = useState(8.5);
  const [incoterm, setIncoterm] = useState<Incoterm>('FOB');
  const [destinationPort, setDestinationPort] = useState('Cảng Rotterdam, Hà Lan');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Quoting & Quote Inspection state
  const [quotingRfq, setQuotingRfq] = useState<RfqRequest | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState(mySuppliers[0]?.id || '');
  const [quoteUnitPrice, setQuoteUnitPrice] = useState(8);
  const [quoteMoq, setQuoteMoq] = useState(200);
  const [quoteLeadDays, setQuoteLeadDays] = useState(14);
  const [quoteIncoterm, setQuoteIncoterm] = useState<Incoterm>('FOB');
  const [quoteNotes, setQuoteNotes] = useState('');

  const [activeSubView, setActiveSubView] = useState<RfqSubView>(requestedSubView || 'rfq');
  const [expandedRfqId, setExpandedRfqId] = useState<string | null>(null);
  const [expandedMatchRfqId, setExpandedMatchRfqId] = useState<string | null>(null);
  const [matrixRfq, setMatrixRfq] = useState<RfqRequest | null>(null);
  const [quotesMap, setQuotesMap] = useState<Record<string, RfqQuote[]>>({});
  const [dispatchedRfqIds, setDispatchedRfqIds] = useState<Record<string, number>>({});

  useEffect(() => {
    if (requestedSubView) {
      setActiveSubView(requestedSubView);
    }
  }, [requestedSubView]);

  // Live preview of qualified Vietnamese factories while composing a new RFQ
  const draftQualifiedFactories = useMemo(
    () =>
      matchQualifiedSuppliersForRfq(
        {
          title: title || CATEGORY_LABELS.vi[category],
          category,
          targetQty,
          targetPriceUsd,
          details,
          incoterm,
          destinationPort,
        },
        suppliers,
        products,
      ),
    [title, category, targetQty, targetPriceUsd, details, incoterm, destinationPort, suppliers, products],
  );

  // When jumped from a Push Notification alert, open the quote modal for that RFQ automatically
  useEffect(() => {
    if (!focusRfqId) return;
    setActiveSubView('rfq');
    const found = rfqs.find((r) => r.id === focusRfqId);
    if (found) {
      setExpandedMatchRfqId(found.id);
      if (found.status === 'open') {
        setQuotingRfq(found);
        setQuoteUnitPrice(found.targetPriceUsd);
        setQuoteMoq(Math.min(found.targetQty, 100));
        setQuoteIncoterm(found.incoterm);
      }
      onClearFocusRfq?.();
    }
  }, [focusRfqId, rfqs, onClearFocusRfq]);

  const statusText = (s: RfqRequest['status']) => {
    if (!isVi) return s.toUpperCase();
    if (s === 'open') return 'Đang nhận báo giá';
    if (s === 'awarded') return 'Đã chọn nhà cung cấp';
    return 'Đã đóng';
  };

  const quoteStatusText = (s: RfqQuote['status']) => {
    if (!isVi) return s.toUpperCase();
    if (s === 'submitted') return 'Chờ duyệt';
    if (s === 'accepted') return 'Đã chấp nhận';
    return 'Từ chối';
  };

  const handleDispatchExistingRfq = async (rfq: RfqRequest) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    const candidates = matchQualifiedSuppliersForRfq(rfq, suppliers, products);
    if (candidates.length === 0) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Chưa có gian hàng nhà máy nào đạt điểm tương thích tối thiểu cho yêu cầu này.'
          : 'No eligible factory storefronts met the qualification threshold yet.',
      });
      return;
    }
    setSubmitting(true);
    setNotice(null);
    try {
      const pushed = await dispatchRfqMatchesToSuppliers(
        rfq,
        candidates.map((c) => ({
          supplier: c.supplier,
          score: c.score,
          reasons: isVi ? c.reasonsVi : c.reasonsEn,
        })),
      );
      setDispatchedRfqIds((prev) => ({ ...prev, [rfq.id]: pushed.length }));
      setNotice({
        ok: true,
        text: isVi
          ? `Đã đẩy thông báo tức thời tới ${pushed.length} gian hàng nhà máy Việt Nam đủ điều kiện cho "${rfq.title}"!`
          : `Instantly pushed "${rfq.title}" to ${pushed.length} qualified Vietnamese factory storefronts!`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to push notifications.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePostRfq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setSubmitting(true);
    setNotice(null);
    try {
      const created = await createRfqRequest({
        buyerName: profile?.companyName || profile?.displayName || user.displayName || (isVi ? 'Doanh nghiệp mua hàng' : 'Global Buyer'),
        buyerCountry: profile?.country || (isVi ? 'Việt Nam' : 'International'),
        title,
        category,
        targetQty,
        unit,
        targetPriceUsd,
        incoterm,
        destinationPort,
        details,
      });

      // Automatically match & push live alerts to every qualified Vietnamese storefront!
      const qualified = matchQualifiedSuppliersForRfq(created, suppliers, products);
      let pushedCount = 0;
      if (qualified.length > 0) {
        const pushed = await dispatchRfqMatchesToSuppliers(
          created,
          qualified.map((c) => ({
            supplier: c.supplier,
            score: c.score,
            reasons: isVi ? c.reasonsVi : c.reasonsEn,
          })),
        );
        pushedCount = pushed.length;
        setDispatchedRfqIds((prev) => ({ ...prev, [created.id]: pushedCount }));
        setExpandedMatchRfqId(created.id);
      }

      setTitle('');
      setDetails('');
      setShowPostForm(false);
      setNotice({
        ok: true,
        text: isVi
          ? pushedCount > 0
            ? `Đã đăng yêu cầu báo giá và tự động đẩy thông báo tức thời tới ${pushedCount} gian hàng nhà máy Việt Nam đủ điều kiện!`
            : 'Đã đăng yêu cầu báo giá lên sàn giao thương toàn cầu!'
          : pushedCount > 0
            ? `RFQ published and automatically pushed to ${pushedCount} qualified Vietnamese factories in real time!`
            : 'RFQ published to verified Vietnamese manufacturers!',
      });
      await onRefreshCatalog();
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Failed to post RFQ.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !quotingRfq) return;
    if (quotingRfq.isDemo) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Yêu cầu mẫu chưa đồng bộ lên hệ thống. Hãy đồng bộ trong Quản trị Hệ thống hoặc báo giá cho yêu cầu mới đăng.'
          : 'Sync showcase data in Admin CMS first, or quote on a live buyer RFQ.',
      });
      return;
    }
    const sup = mySuppliers.find((s) => s.id === (selectedSupplierId || mySuppliers[0]?.id));
    if (!sup) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Bạn cần mở Gian hàng Nhà máy trong mục Quản trị trước khi gửi báo giá.'
          : 'Register your Vietnam Factory Storefront in Console before submitting quotes.',
      });
      return;
    }
    setSubmitting(true);
    setNotice(null);
    try {
      await submitRfqQuote({
        rfqId: quotingRfq.id,
        supplier: sup,
        unitPriceUsd: quoteUnitPrice,
        moq: quoteMoq,
        leadTimeDays: quoteLeadDays,
        incoterm: quoteIncoterm,
        notes: quoteNotes,
      });
      setQuotingRfq(null);
      setQuoteNotes('');
      setNotice({
        ok: true,
        text: isVi ? 'Đã gửi báo giá cạnh tranh tới người mua!' : 'Factory quote submitted!',
      });
      const updated = await fetchQuotesForRfq(quotingRfq.id);
      setQuotesMap((prev) => ({ ...prev, [quotingRfq.id]: updated }));
      setExpandedRfqId(quotingRfq.id);
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Quote submission failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleQuotes = async (rfq: RfqRequest) => {
    if (expandedRfqId === rfq.id) {
      setExpandedRfqId(null);
      return;
    }
    setExpandedRfqId(rfq.id);
    if (!rfq.isDemo && user) {
      const list = await fetchQuotesForRfq(rfq.id);
      setQuotesMap((prev) => ({ ...prev, [rfq.id]: list }));
    }
  };

  const handleOpenMatrix = async (rfq: RfqRequest) => {
    setMatrixRfq(rfq);
    if (!rfq.isDemo && user && !quotesMap[rfq.id]) {
      try {
        const list = await fetchQuotesForRfq(rfq.id);
        setQuotesMap((prev) => ({ ...prev, [rfq.id]: list }));
      } catch (err) {
        console.error('Could not load quotes for matrix:', err);
      }
    }
  };

  const handleAcceptQuote = async (rfq: RfqRequest, quote: RfqQuote) => {
    if (!user) return;
    setSubmitting(true);
    try {
      await acceptRfqQuote(rfq.id, quote.id);
      const order = await createEscrowOrder({
        orderType: 'b2b_wholesale',
        buyerName: profile?.displayName || user.displayName || (isVi ? 'Khách mua hàng' : 'Global Buyer'),
        buyerCountry: rfq.buyerCountry,
        shippingAddress: rfq.destinationPort,
        supplierId: quote.supplierId,
        supplierOwnerUid: quote.supplierOwnerUid,
        supplierName: quote.supplierName,
        productId: rfq.id,
        productTitle: rfq.title,
        quantity: rfq.targetQty,
        unitPriceUsd: quote.unitPriceUsd,
        freightUsd: quote.incoterm === 'FOB' || quote.incoterm === 'EXW' ? 0 : 450,
        incoterm: quote.incoterm,
      });
      onOrderCreated(
        isVi
          ? `Đã chấp nhận báo giá từ ${quote.supplierName} và khởi tạo đơn ký quỹ ${order.orderCode}!`
          : `Accepted quote from ${quote.supplierName} and created Escrow Order ${order.orderCode}!`,
      );
      await onRefreshCatalog();
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Could not award quote.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 4-Tab Trade Intelligence & Finance Sub-Navigation */}
      <div className="bg-white border border-slate-200 rounded-xl p-1.5 inline-flex flex-wrap items-center gap-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveSubView('rfq')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeSubView === 'rfq'
              ? 'bg-[#1D4ED8] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileText className={`w-3.5 h-3.5 ${activeSubView === 'rfq' ? 'text-sky-200' : 'text-[#1D4ED8]'}`} />
          {isVi ? 'Sàn Báo giá (RFQ)' : 'RFQ Exchange'}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('ai_sourcing')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeSubView === 'ai_sourcing'
              ? 'bg-[#1D4ED8] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Sparkles className={`w-3.5 h-3.5 ${activeSubView === 'ai_sourcing' ? 'text-sky-200' : 'text-[#1D4ED8]'}`} />
          {isVi ? 'AI Tìm nguồn' : 'AI Sourcing'}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('auction')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeSubView === 'auction'
              ? 'bg-[#1D4ED8] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Gavel className={`w-3.5 h-3.5 ${activeSubView === 'auction' ? 'text-sky-200' : 'text-[#0284C7]'}`} />
          {isVi ? 'Đấu giá ngược (Trực tiếp)' : 'Live Reverse Auction'}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('hs_radar')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeSubView === 'hs_radar'
              ? 'bg-[#1D4ED8] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Radar className={`w-3.5 h-3.5 ${activeSubView === 'hs_radar' ? 'text-sky-200' : 'text-[#1D4ED8]'}`} />
          {isVi ? 'Radar Thuế HS & Hạn ngạch' : 'HS Tariff & Quota Radar'}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('factoring')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeSubView === 'factoring'
              ? 'bg-[#1D4ED8] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Banknote className={`w-3.5 h-3.5 ${activeSubView === 'factoring' ? 'text-sky-200' : 'text-[#0284C7]'}`} />
          {isVi ? 'Ứng vốn Hóa đơn (80%)' : 'Invoice Factoring (80%)'}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('blanket_po')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeSubView === 'blanket_po'
              ? 'bg-[#1D4ED8] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileSignature className={`w-3.5 h-3.5 ${activeSubView === 'blanket_po' ? 'text-sky-200' : 'text-[#1D4ED8]'}`} />
          {isVi ? 'Hợp đồng Khung (PO)' : 'Blanket PO'}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('multimodal')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeSubView === 'multimodal'
              ? 'bg-[#1D4ED8] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Plane className={`w-3.5 h-3.5 ${activeSubView === 'multimodal' ? 'text-sky-200' : 'text-[#0284C7]'}`} />
          {isVi ? 'Cước Đa Phương thức & BH' : 'Freight & 110% Insurance'}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('market_pulse')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeSubView === 'market_pulse'
              ? 'bg-[#1D4ED8] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className={`w-3.5 h-3.5 ${activeSubView === 'market_pulse' ? 'text-sky-200' : 'text-emerald-600'}`} />
          {isVi ? 'Bản tin Giá & Mùa vụ' : 'Market Pulse'}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubView('landed_cost')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            activeSubView === 'landed_cost'
              ? 'bg-[#1D4ED8] text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Calculator className={`w-3.5 h-3.5 ${activeSubView === 'landed_cost' ? 'text-sky-200' : 'text-[#1D4ED8]'}`} />
          {isVi ? 'Giá vốn Về kho & Lãi' : 'Landed Cost'}
        </button>
      </div>

      {activeSubView === 'ai_sourcing' ? (
        <AiSourcingHub
          suppliers={suppliers}
          products={products}
          lang={lang}
          currency={currency}
          onCreateRfqFromAnalysis={(prefill) => {
            if (prefill.category !== 'unknown') setCategory(prefill.category);
            if (prefill.quantity > 0) setTargetQty(prefill.quantity);
            if (prefill.unit) setUnit(prefill.unit);
            if (prefill.targetPriceUsd > 0) setTargetPriceUsd(prefill.targetPriceUsd);
            setIncoterm(prefill.preferredIncoterm);
            if (prefill.destinationCountry) setDestinationPort(prefill.destinationCountry);
            setTitle(
              prefill.productKeywords.slice(0, 4).join(' ') ||
                (isVi ? 'Yêu cầu tìm nguồn từ AI' : 'AI-Assisted Sourcing RFQ'),
            );
            setDetails(prefill.specifications);
            setActiveSubView('rfq');
            setShowPostForm(true);
          }}
        />
      ) : activeSubView === 'auction' ? (
        <ReverseAuctionHub
          mySuppliers={mySuppliers}
          lang={lang}
          currency={currency}
          onOrderCreated={onOrderCreated}
        />
      ) : activeSubView === 'hs_radar' ? (
        <HsTariffRadar
          lang={lang}
          currency={currency}
          onStartRfqWithHs={(preset) => {
            setTitle(preset.title);
            setCategory(preset.category);
            setDestinationPort(preset.destinationPort);
            setDetails(preset.details);
            setActiveSubView('rfq');
            setShowPostForm(true);
          }}
        />
      ) : activeSubView === 'factoring' ? (
        <InvoiceFactoringHub
          orders={orders}
          mySuppliers={mySuppliers}
          lang={lang}
          currency={currency}
        />
      ) : activeSubView === 'blanket_po' ? (
        <BlanketContractHub
          suppliers={suppliers}
          lang={lang}
          currency={currency}
          onOrderCreated={onOrderCreated}
        />
      ) : activeSubView === 'multimodal' ? (
        <MultimodalFreightHub
          lang={lang}
          currency={currency}
          onStartRfqWithRoute={(preset) => {
            setTitle(preset.title);
            setCategory(preset.category);
            setDestinationPort(preset.destinationPort);
            setDetails(preset.details);
            setActiveSubView('rfq');
            setShowPostForm(true);
          }}
        />
      ) : activeSubView === 'market_pulse' ? (
        <MarketPulseHub
          lang={lang}
          currency={currency}
          onStartRfq={(preset) => {
            setTitle(preset.title);
            setCategory(preset.category);
            setDestinationPort(preset.destinationPort);
            setDetails(preset.details);
            setActiveSubView('rfq');
            setShowPostForm(true);
          }}
        />
      ) : activeSubView === 'landed_cost' ? (
        <LandedCostCalculatorHub
          products={products}
          lang={lang}
          currency={currency}
          onAddToSourcingBoard={onAddToSourcingBoard}
          onStartRfq={(preset) => {
            setTitle(preset.title);
            setCategory(preset.category);
            setDestinationPort(preset.destinationPort);
            setDetails(preset.details);
            setActiveSubView('rfq');
            setShowPostForm(true);
          }}
        />
      ) : (
        <>
          <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-semibold text-[#1D4ED8]">
                {isVi ? 'Sàn kết nối thu mua xuất khẩu toàn cầu' : 'Global Sourcing Exchange'}
              </p>
              <h1 className="text-xl sm:text-3xl font-bold text-[#0F294A]">{t.rfqHeroTitle}</h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.rfqHeroSub}</p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!user) {
                  signInWithGoogle();
                  return;
                }
                setShowPostForm((v) => !v);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors whitespace-nowrap self-start md:self-auto shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {t.postRfq}
            </button>
          </section>

      {notice && (
        <div
          className={`p-3.5 sm:p-4 rounded-xl text-xs font-medium flex items-center gap-2 border ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Post New RFQ Form */}
      {showPostForm && (
        <form
          onSubmit={handlePostRfq}
          className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
        >
          <h2 className="text-sm sm:text-base font-bold text-slate-900">{t.postRfq}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Tiêu đề nhu cầu thu mua' : 'Sourcing Request Title'}
              </span>
              <input
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isVi
                    ? 'VD: Cần mua 5.000 kg Cà phê Arabica Sơn La đóng túi 1kg nhãn riêng'
                    : 'e.g. 5,000 kg Washed Arabica Coffee Beans in 1kg OEM Valve Bags'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Ngành hàng' : 'Industry Category'}
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[lang][c]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Số lượng cần mua' : 'Target Qty'}
              </span>
              <input
                type="number"
                min={1}
                required
                value={targetQty}
                onChange={(e) => setTargetQty(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Đơn vị tính' : 'Unit'}
              </span>
              <input
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Giá mục tiêu (USD)' : 'Target Price (USD)'}
              </span>
              <input
                type="number"
                step="0.01"
                min={0.01}
                required
                value={targetPriceUsd}
                onChange={(e) => setTargetPriceUsd(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Điều kiện giao' : 'Incoterms'}
              </span>
              <select
                value={incoterm}
                onChange={(e) => setIncoterm(e.target.value as Incoterm)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="FOB">FOB</option>
                <option value="CIF">CIF</option>
                <option value="DDP">DDP</option>
                <option value="EXW">EXW</option>
              </select>
            </label>
            <label className="block text-xs col-span-2 md:col-span-1">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Cảng nhận hàng' : 'Destination Port'}
              </span>
              <input
                required
                value={destinationPort}
                onChange={(e) => setDestinationPort(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-medium text-slate-700 block mb-1">
              {isVi
                ? 'Yêu cầu kỹ thuật, chứng chỉ & quy cách đóng gói'
                : 'Technical Specs, Certifications & Packaging Notes'}
            </span>
            <textarea
              rows={3}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                isVi
                  ? 'Mô tả tiêu chuẩn chất lượng, chứng chỉ (ISO/HACCP/FSC), thời gian gửi hàng mẫu...'
                  : 'Include quality standards, certifications (ISO/HACCP/FSC/OEKO-TEX), sample timeline...'
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>

          {/* Real-Time Qualified Factory Routing Preview */}
          <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-emerald-950 inline-flex items-center gap-1.5">
                <BellRing className="w-4 h-4 text-emerald-700" />
                {isVi
                  ? `Định tuyến tức thời: tìm thấy ${draftQualifiedFactories.length} gian hàng Việt Nam đủ điều kiện nhận thông báo đẩy`
                  : `Instant Auto-Routing: ${draftQualifiedFactories.length} qualified Vietnamese factories ready for live push`}
              </span>
            </div>
            {draftQualifiedFactories.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {draftQualifiedFactories.slice(0, 4).map((cand) => (
                  <div
                    key={cand.supplier.id}
                    className="p-2 bg-white border border-emerald-200/80 rounded-lg flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{cand.supplier.companyName}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {(isVi ? cand.reasonsVi : cand.reasonsEn).slice(0, 2).join(' · ')}
                      </div>
                    </div>
                    <span className="font-mono-num text-[11px] font-bold text-emerald-800 shrink-0">
                      {cand.score}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowPostForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
            >
              {isVi ? 'Đăng & Đẩy thông báo tới nhà máy phù hợp' : 'Publish & Push to Matched Factories'}
            </button>
          </div>
        </form>
      )}

      {/* RFQ List */}
      <div className="space-y-4">
        {rfqs
          .filter((rfq) =>
            searchQuery.trim()
              ? matchesGlobalQuery(searchQuery, [
                  rfq.title,
                  rfq.buyerName,
                  rfq.buyerCountry,
                  rfq.destinationPort,
                  rfq.details,
                  rfq.incoterm,
                  CATEGORY_LABELS.vi[rfq.category],
                  CATEGORY_LABELS.en[rfq.category],
                ])
              : true,
          )
          .map((rfq) => {
          const isOwner = user?.uid === rfq.buyerUid;
          const quotes = quotesMap[rfq.id] || [];
          const isExpanded = expandedRfqId === rfq.id;
          const isMatchExpanded = expandedMatchRfqId === rfq.id;
          const qualifiedList = matchQualifiedSuppliersForRfq(rfq, suppliers, products);
          const pushedNum = dispatchedRfqIds[rfq.id];
          return (
            <article
              key={rfq.id}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-3 sm:space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <p className="text-[11px] sm:text-xs text-slate-500">
                    {CATEGORY_LABELS[lang][rfq.category]} · {rfq.buyerName} ({rfq.buyerCountry}) ·{' '}
                    {rfq.incoterm} {rfq.destinationPort}
                  </p>
                  <h2 className="text-sm sm:text-lg font-bold text-slate-900">{rfq.title}</h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{rfq.details}</p>
                </div>

                <div className="lg:text-right shrink-0 space-y-0.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  <div className="text-[11px] text-slate-500">
                    {isVi ? 'Sản lượng & Giá mục tiêu' : 'Target Volume & Price'}
                  </div>
                  <div className="text-sm sm:text-base font-bold font-mono-num text-slate-900">
                    {rfq.targetQty.toLocaleString()} {rfq.unit} ·{' '}
                    {formatMoney(rfq.targetPriceUsd, currency)}
                  </div>
                  <div className="text-xs font-medium text-emerald-700">
                    {statusText(rfq.status)}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleQuotes(rfq)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#0F294A]"
                  >
                    <FileText className="w-4 h-4" />
                    {isExpanded
                      ? isVi
                        ? 'Ẩn danh sách báo giá'
                        : 'Hide Quotes'
                      : isVi
                        ? 'Xem báo giá nhà máy'
                        : 'View Factory Quotes'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedMatchRfqId(isMatchExpanded ? null : rfq.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7] hover:text-[#0369A1]"
                  >
                    <Sparkles className="w-4 h-4" />
                    {isVi
                      ? `Ghép nối nhà máy phù hợp (${qualifiedList.length})`
                      : `Matched Factories (${qualifiedList.length})`}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenMatrix(rfq)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] transition-colors whitespace-nowrap"
                  >
                    <Scale className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    {isVi ? 'So sánh tổng chi phí về kho' : 'Landed-Cost Matrix'}
                  </button>
                </div>

                {rfq.status === 'open' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        signInWithGoogle();
                        return;
                      }
                      setQuotingRfq(rfq);
                      setQuoteUnitPrice(rfq.targetPriceUsd);
                      setQuoteMoq(Math.min(rfq.targetQty, 100));
                      setQuoteIncoterm(rfq.incoterm);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] transition-colors whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {t.submitQuote}
                  </button>
                )}
              </div>

              {/* Smart Matched Qualified Factories & Instant Push Panel */}
              {isMatchExpanded && (
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                      <BellRing className="w-3.5 h-3.5 text-[#C2410C]" />
                      {isVi
                        ? `Danh sách ${qualifiedList.length} gian hàng Việt Nam đủ điều kiện & tương thích`
                        : `${qualifiedList.length} Qualified & Matched Vietnamese Storefronts`}
                      {pushedNum ? (
                        <span className="text-emerald-700 font-semibold">
                          · {isVi ? `Đã đẩy thông báo (${pushedNum})` : `Pushed (${pushedNum})`}
                        </span>
                      ) : null}
                    </div>
                    {(isOwner || isAdmin) && !rfq.isDemo && qualifiedList.length > 0 && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDispatchExistingRfq(rfq)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50 whitespace-nowrap"
                      >
                        <BellRing className="w-3 h-3" />
                        {isVi ? 'Đẩy thông báo tức thời tới tất cả' : 'Push Instant Alerts to All'}
                      </button>
                    )}
                  </div>

                  {qualifiedList.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isVi
                        ? 'Chưa có nhà máy nào đạt chuẩn tương thích ngành hàng này.'
                        : 'No factories matched this category threshold yet.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {qualifiedList.slice(0, 6).map((cand) => (
                        <div
                          key={cand.supplier.id}
                          className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="font-bold text-slate-900 truncate">
                              {cand.supplier.companyName}
                            </div>
                            <div className="text-[11px] text-slate-600">
                              {cand.supplier.province} · {cand.supplier.industrialZone}
                            </div>
                            <div className="text-[11px] text-emerald-800">
                              {(isVi ? cand.reasonsVi : cand.reasonsEn).join(' · ')}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono-num text-sm font-bold text-[#C2410C]">
                              {cand.score}/100
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {isVi ? 'Độ phù hợp' : 'Fit Score'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {isExpanded && (
                <div className="pt-3 border-t border-slate-200 space-y-3">
                  {quotes.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {rfq.isDemo
                        ? isVi
                          ? 'Đây là yêu cầu mẫu minh họa. Hãy đăng yêu cầu mới hoặc đồng bộ hệ thống trong Quản trị để nhận báo giá trực tiếp.'
                          : 'Showcase RFQ. Post a new live RFQ or sync Firestore in Admin CMS to submit & award live quotes.'
                        : isVi
                          ? 'Chưa có nhà máy nào gửi báo giá cho yêu cầu này.'
                          : 'No factory quotes submitted yet for this RFQ.'}
                    </p>
                  ) : (
                    quotes.map((q) => (
                      <div
                        key={q.id}
                        className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="text-sm font-semibold text-slate-900">
                            {q.supplierName}
                          </div>
                          <div className="text-xs font-mono-num text-slate-700">
                            {formatMoney(q.unitPriceUsd, currency)} / {rfq.unit} · {isVi ? 'Tối thiểu' : 'MOQ'} {q.moq} ·{' '}
                            {q.leadTimeDays} {t.daysUnit} · {q.incoterm}
                          </div>
                          <p className="text-xs text-slate-600">{q.notes}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-semibold text-slate-600">
                            {quoteStatusText(q.status)}
                          </span>
                          {isOwner && rfq.status === 'open' && q.status === 'submitted' && (
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleAcceptQuote(rfq, q)}
                              className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap"
                            >
                              {isVi ? 'Chốt đơn & Mở ký quỹ' : 'Award & Start Escrow'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Submit Quote Modal */}
      {quotingRfq && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleSubmitQuote}
            className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-lg p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              {t.submitQuote}: {quotingRfq.title}
            </h3>

            {mySuppliers.length === 0 ? (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-lg">
                {isVi
                  ? 'Bạn chưa có gian hàng nhà máy. Hãy vào mục Quản trị -> Quản trị Gian hàng Nhà máy để đăng ký xưởng Việt Nam.'
                  : 'You need a registered Vietnam Factory Storefront in Console -> Supplier Storefront Admin to submit quotes.'}
              </p>
            ) : (
              <label className="block text-xs">
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Nhà máy gửi báo giá' : 'Quoting Factory'}
                </span>
                <select
                  value={selectedSupplierId || mySuppliers[0].id}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {mySuppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.companyName} ({s.province})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <label className="block text-xs">
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Đơn giá (USD)' : 'Unit Price (USD)'}
                </span>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={quoteUnitPrice}
                  onChange={(e) => setQuoteUnitPrice(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </label>
              <label className="block text-xs">
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Tối thiểu' : 'MOQ'}
                </span>
                <input
                  type="number"
                  min={1}
                  required
                  value={quoteMoq}
                  onChange={(e) => setQuoteMoq(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </label>
              <label className="block text-xs">
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Số ngày giao' : 'Lead Days'}
                </span>
                <input
                  type="number"
                  min={1}
                  required
                  value={quoteLeadDays}
                  onChange={(e) => setQuoteLeadDays(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </label>
            </div>

            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Ghi chú sản xuất & xuất khẩu' : 'Production & Export Notes'}
              </span>
              <textarea
                rows={3}
                required
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                placeholder={
                  isVi
                    ? 'Ghi rõ cảng xuất, chứng chỉ chất lượng, khả năng gửi mẫu và quy cách đóng gói...'
                    : 'Include FOB port, certifications, sample availability, and packaging details...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuotingRfq(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting || mySuppliers.length === 0}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
              >
                {isVi ? 'Gửi báo giá' : 'Submit Quote'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Multi-Factory Landed-Cost Comparison Matrix Modal */}
      {matrixRfq && (
        <RfqQuoteMatrixModal
          rfq={matrixRfq}
          quotes={quotesMap[matrixRfq.id] || []}
          suppliers={suppliers}
          products={products}
          lang={lang}
          currency={currency}
          canAccept={user?.uid === matrixRfq.buyerUid || isAdmin}
          busy={submitting}
          onAcceptQuote={async (q) => {
            await handleAcceptQuote(matrixRfq, q);
            setMatrixRfq(null);
          }}
          onClose={() => setMatrixRfq(null)}
        />
      )}
        </>
      )}
    </div>
  );
}
