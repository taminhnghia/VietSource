import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Eye,
  Layers,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash2,
  Truck,
  Users,
} from 'lucide-react';
import {
  CurrencyCode,
  DropshipChannel,
  DropshipListing,
  GroupBuyPool,
  LangCode,
  ProductCategory,
  ProductListing,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS, Dictionary, formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { CompanyLogoBadge } from './CompanyLogoBadge';
import { useAuth } from '../context/AuthContext';
import {
  createGroupBuyPool,
  deleteDropshipListing,
  joinGroupBuyPool,
  saveDropshipListing,
} from '../services/tradeService';
import { RetailProductDetailModal } from './RetailProductDetailModal';
import { BondedWarehouseHub } from './BondedWarehouseHub';
import { matchesGlobalQuery } from '../lib/globalSearch';

interface RetailMallViewProps {
  products: ProductListing[];
  groupBuys: GroupBuyPool[];
  myDropshipListings: DropshipListing[];
  lang: LangCode;
  currency: CurrencyCode;
  t: Dictionary;
  searchQuery: string;
  selectedCategory: ProductCategory | 'all';
  onCategoryChange: (cat: ProductCategory | 'all') => void;
  onAddToCart: (product: ProductListing, qty: number) => void;
  onSwitchToWholesale: (product: ProductListing) => void;
  onViewSupplier: (supplierId: string) => void;
  mySuppliers?: SupplierStorefront[];
  onOpenCart: () => void;
  onRefreshAll: () => Promise<void>;
  onOrderCreated?: (msg: string) => void;
  cartCount: number;
  requestedSubTab?: 'direct' | 'group_buy' | 'dropship' | 'bonded';
}

type RetailSubTab = 'direct' | 'group_buy' | 'dropship' | 'bonded';

const CATEGORIES: ProductCategory[] = [
  'agri_coffee',
  'wood_furniture',
  'garment_textile',
  'cnc_electronics',
  'ceramics_craft',
];

function getQuickMetrics(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 997;
  return {
    sold: 320 + (hash % 1800),
    rating: (4.8 + (hash % 2) * 0.1).toFixed(1),
  };
}

export function RetailMallView({
  products,
  groupBuys,
  myDropshipListings,
  lang,
  currency,
  t,
  searchQuery,
  selectedCategory,
  onCategoryChange,
  onAddToCart,
  onSwitchToWholesale,
  onViewSupplier,
  mySuppliers = [],
  onOpenCart,
  onRefreshAll,
  onOrderCreated,
  cartCount,
  requestedSubTab,
}: RetailMallViewProps) {
  const { user, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [subTab, setSubTab] = useState<RetailSubTab>(requestedSubTab || 'direct');
  const [visibleCount, setVisibleCount] = useState(18);

  useEffect(() => {
    if (requestedSubTab) {
      setSubTab(requestedSubTab);
    }
  }, [requestedSubTab]);

  useEffect(() => {
    setVisibleCount(18);
  }, [selectedCategory, searchQuery, subTab]);

  const [detailProduct, setDetailProduct] = useState<ProductListing | null>(null);
  const [pledgeInputs, setPledgeInputs] = useState<Record<string, number>>({});
  const [markupPct, setMarkupPct] = useState(45);
  const [storeChannel, setStoreChannel] = useState<DropshipChannel>('Shopify');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const retailItems = products.filter((p) => {
    if (p.channel === 'b2b') return false;
    if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      return matchesGlobalQuery(searchQuery, [
        p.title,
        p.supplierName,
        p.supplierProvince,
        p.specsSummary,
        p.hsCode,
        CATEGORY_LABELS.vi[p.category],
        CATEGORY_LABELS.en[p.category],
        ...p.certifications,
      ]);
    }
    return true;
  });

  const handleJoinPool = async (pool: GroupBuyPool) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (pool.isDemo) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Nhóm mua chung đang dùng dữ liệu mẫu. Hãy nhấn "Đồng bộ dữ liệu mẫu" trong Quản trị Hệ thống hoặc tự tạo nhóm gom đơn mới.'
          : 'Sync showcase pools in Admin CMS first, or launch a new live Group-Buy Pool below.',
      });
      return;
    }
    const qty = Math.max(1, pledgeInputs[pool.id] || 5);
    setBusy(true);
    setNotice(null);
    try {
      await joinGroupBuyPool(pool, qty);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã góp ${qty} ${pool.unit} vào nhóm gom đơn ${pool.productTitle} với giá gốc ${formatMoney(pool.groupPriceUsd, currency)}!`
          : `Pledged ${qty} ${pool.unit} into MOQ Group-Buy at wholesale price ${formatMoney(pool.groupPriceUsd, currency)}!`,
      });
      await onRefreshAll();
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Failed to join pool.' });
    } finally {
      setBusy(false);
    }
  };

  const handleStartPool = async (product: ProductListing) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await createGroupBuyPool(product, Math.max(2, Math.round(product.moq * 0.15)));
      setNotice({
        ok: true,
        text: isVi
          ? `Đã mở nhóm mua chung cho "${product.title}"! Mời các người mua khác cùng góp số lượng để hưởng giá sỉ.`
          : `Launched live MOQ Group-Buy pool for ${product.title}!`,
      });
      setSubTab('group_buy');
      await onRefreshAll();
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Could not create pool.' });
    } finally {
      setBusy(false);
    }
  };

  const handleAddDropship = async (product: ProductListing) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await saveDropshipListing(product, markupPct, storeChannel);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã lưu "${product.title}" vào danh mục bán hàng không tồn kho (${storeChannel}, biên lãi +${markupPct}%).`
          : `Synced "${product.title}" to your ${storeChannel} Dropshipping catalog (+${markupPct}% markup).`,
      });
      await onRefreshAll();
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Failed to sync dropship listing.' });
    } finally {
      setBusy(false);
    }
  };

  const handleExportDropshipCsv = () => {
    const header = isVi
      ? ['Mã hàng', 'Tên sản phẩm', 'Nhà máy', 'Kênh bán', 'Giá gốc (USD)', 'Biên lãi %', 'Giá bán lẻ (USD)', 'Lãi dự kiến (USD)']
      : ['Handle', 'Title', 'Vendor', 'Channel', 'Factory Cost USD', 'Markup %', 'Resell Price USD', 'Est Profit USD'];
    const rows = myDropshipListings.map((d) => [
      d.productId,
      d.productTitle,
      d.supplierName,
      d.storeChannel,
      d.factoryCostUsd.toFixed(2),
      String(d.markupPct),
      d.resellPriceUsd.toFixed(2),
      (d.resellPriceUsd - d.factoryCostUsd).toFixed(2),
    ]);
    const csv = '\uFEFF' + [header, ...rows]
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vietexpress_danh_muc_ban_hang.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 sm:space-y-8">
      {/* Retail Channel Header — Compact on Mobile */}
      <section className="bg-slate-900 text-white rounded-xl p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-[11px] sm:text-xs font-semibold text-orange-300">
            {isVi
              ? 'VietExpress · Mua lẻ từ 1 sản phẩm · Gom đơn giá xưởng · Bán hàng không tồn kho'
              : 'VietExpress Retail · Group-Buy MOQ Pools · Dropshipping Bridge'}
          </p>
          <h1 className="text-xl sm:text-3xl font-bold tracking-tight">{t.retailHeroTitle}</h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{t.retailHeroSub}</p>
        </div>

        <button
          type="button"
          onClick={onOpenCart}
          className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] transition-colors whitespace-nowrap self-start lg:self-auto"
        >
          <ShoppingBag className="w-4 h-4" />
          {t.cartTitle} ({cartCount})
        </button>
      </section>

      {/* Channel Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl overflow-x-auto min-w-0 w-full max-w-full shadow-xs">
        <button
          type="button"
          onClick={() => setSubTab('direct')}
          className={`px-3 sm:px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            subTab === 'direct' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
          }`}
        >
          {isVi ? 'Mua lẻ trực tiếp (Từ 1 chiếc)' : 'Direct Retail (MOQ 1)'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('bonded')}
          className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            subTab === 'bonded' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          {isVi ? 'Kho Ngoại quan 48h (Mỹ · EU · Nhật)' : '48h Bonded Hub (US · EU · JP)'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('group_buy')}
          className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            subTab === 'group_buy' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          {isVi ? `Gom đơn mua chung (${groupBuys.length})` : `MOQ Group-Buy (${groupBuys.length})`}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('dropship')}
          className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            subTab === 'dropship' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          {isVi
            ? `Bán hàng không tồn kho (${myDropshipListings.length})`
            : `Dropship Sync (${myDropshipListings.length})`}
        </button>
      </div>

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

      {/* SUB-TAB 1: DIRECT RETAIL — AliExpress/Temu 2-col Mobile Grid + Full Detail Page */}
      {subTab === 'direct' && (
        <>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 min-w-0 max-w-full">
            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              className={`px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t.allCategories}
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {CATEGORY_LABELS[lang][cat]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              {isVi
                ? `Đang hiển thị ${Math.min(visibleCount, retailItems.length)} / ${retailItems.length} sản phẩm bán lẻ trực tiếp từ xưởng`
                : `Showing ${Math.min(visibleCount, retailItems.length)} of ${retailItems.length} factory-direct retail items`}
            </span>
            {retailItems.length > visibleCount && (
              <button
                type="button"
                onClick={() => setVisibleCount(retailItems.length)}
                className="font-semibold text-[#C2410C] hover:underline"
              >
                {isVi ? `Xem tất cả (${retailItems.length})` : `Show all (${retailItems.length})`}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {retailItems.slice(0, visibleCount).map((product) => {
              const m = getQuickMetrics(product.id);
              const refListPrice = product.retailPriceUsd * 1.38;
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => setDetailProduct(product)}
                    className="relative aspect-square sm:aspect-[4/3] w-full bg-slate-100 overflow-hidden text-left block"
                  >
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute top-2 left-2 px-1.5 sm:px-2 py-0.5 bg-[#C2410C] text-white text-[10px] font-bold rounded">
                      -28%
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 absolute bottom-2 right-2 px-2 py-1 bg-slate-900/80 text-white text-[10px] font-semibold rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                      <Eye className="w-3 h-3" />
                      {isVi ? 'Xem chi tiết' : 'Quick View'}
                    </span>
                  </button>

                  <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <CompanyLogoBadge
                          supplierId={product.supplierId}
                          companyName={product.supplierName}
                          size="xs"
                        />
                        <p className="text-[10px] sm:text-xs text-slate-500 truncate">
                          {product.supplierProvince} · {product.supplierName}
                        </p>
                      </div>
                      <h2 className="text-xs sm:text-base font-semibold text-slate-900 line-clamp-2 leading-snug">
                        <button
                          type="button"
                          onClick={() => setDetailProduct(product)}
                          className="text-left hover:text-[#C2410C] transition-colors"
                        >
                          {product.title}
                        </button>
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-1.5 text-[10px] sm:text-xs text-slate-600">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {m.rating}
                        </span>
                        <span className="text-slate-300">|</span>
                        <span className="font-mono-num">
                          {isVi ? `Đã bán ${m.sold}+` : `${m.sold}+ sold`}
                        </span>
                      </div>
                      <p className="hidden sm:inline-flex text-xs text-emerald-700 items-center gap-1 pt-0.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {isVi ? 'Giao nhanh từ xưởng · Ký quỹ 100%' : 'Air Express Worldwide · Escrow Protected'}
                      </p>
                    </div>

                    <div className="space-y-2 sm:space-y-3 pt-2 sm:pt-3 border-t border-slate-100">
                      <div className="flex flex-wrap items-baseline justify-between gap-1">
                        <div className="min-w-0">
                          <span className="text-sm sm:text-lg font-bold font-mono-num text-[#C2410C] block leading-tight">
                            {formatMoney(product.retailPriceUsd, currency)}
                          </span>
                          <span className="text-[10px] sm:text-xs font-mono-num text-slate-400 line-through">
                            {formatMoney(refListPrice, currency)}
                          </span>
                        </div>
                        <span className="text-[10px] sm:text-xs font-mono-num text-slate-500">
                          / 1 {product.unit}
                        </span>
                      </div>

                      <div className="flex gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailProduct(product)}
                          className="flex-1 py-2 px-2 sm:px-3 text-[11px] sm:text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] transition-colors whitespace-nowrap"
                        >
                          {isVi ? 'Xem chi tiết' : 'View Detail'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddToCart(product, 1)}
                          aria-label={t.addToCart}
                          className="inline-flex items-center justify-center p-2 sm:px-3 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] transition-colors shrink-0"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSwitchToWholesale(product)}
                        className="hidden sm:inline-flex w-full items-center justify-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 py-0.5"
                      >
                        {isVi
                          ? `Nhập sỉ giá gốc (${formatMoney(product.fobPriceMinUsd, currency)})`
                          : `${t.switchToWholesale} (${formatMoney(product.fobPriceMinUsd, currency)} FOB)`}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {retailItems.length > visibleCount && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 18)}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-[#C2410C] rounded-xl transition-colors"
              >
                {isVi
                  ? `Xem thêm sản phẩm lẻ (${retailItems.length - visibleCount} còn lại)`
                  : `Load more items (${retailItems.length - visibleCount} remaining)`}
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(retailItems.length)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
              >
                {isVi ? `Hiển thị tất cả ${retailItems.length}` : `Show all ${retailItems.length}`}
              </button>
            </div>
          )}
        </>
      )}

      {/* SUB-TAB 2: MOQ GROUP-BUY POOLS */}
      {subTab === 'group_buy' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-1">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              {isVi
                ? 'Mua chung gom đơn đạt số lượng sỉ — Hưởng giá xuất xưởng'
                : 'Shared MOQ Group-Buy Pools — Unlock Vietnam Factory Wholesale Pricing'}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isVi
                ? 'Nhiều cửa hàng nhỏ và khách mua lẻ cùng góp số lượng để đạt mức đặt tối thiểu của nhà máy Việt Nam, tiết kiệm 35%–55% so với mua lẻ.'
                : 'Small boutiques and global buyers pool unit commitments together to hit a Vietnamese factory MOQ and save 35%–55% vs single-unit retail.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {groupBuys.map((pool) => {
              const pct = Math.min(100, Math.round((pool.pledgedQty / pool.targetMoq) * 100));
              const discountPct = Math.round(
                ((pool.retailPriceUsd - pool.groupPriceUsd) / Math.max(1, pool.retailPriceUsd)) * 100,
              );
              const remaining = Math.max(0, pool.targetMoq - pool.pledgedQty);
              return (
                <article
                  key={pool.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-100">
                    <SafeImage
                      src={pool.imageUrl}
                      alt={pool.productTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <p className="text-xs text-slate-500 truncate">
                        {pool.supplierName} · {pool.participantCount}{' '}
                        {isVi ? 'người đã góp' : 'buyers pooled'}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                        {pool.productTitle}
                      </h3>
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-base sm:text-lg font-bold font-mono-num text-[#C2410C]">
                          {formatMoney(pool.groupPriceUsd, currency)}
                        </span>
                        <span className="text-xs font-mono-num text-slate-400 line-through">
                          {formatMoney(pool.retailPriceUsd, currency)}
                        </span>
                        <span className="text-xs font-semibold text-emerald-700">
                          -{discountPct}%
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-slate-100">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-mono-num">
                          <span className="font-semibold text-slate-900">
                            {pool.pledgedQty} / {pool.targetMoq} {pool.unit}
                          </span>
                          <span className="text-slate-500">
                            {remaining > 0
                              ? isVi
                                ? `Còn thiếu ${remaining}`
                                : `${remaining} left`
                              : isVi
                                ? 'Đã đủ số lượng'
                                : 'MOQ Reached'}
                          </span>
                        </div>
                        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct >= 100 ? 'bg-emerald-600' : 'bg-[#C2410C]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {pool.status === 'open' ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={pool.targetMoq}
                            value={pledgeInputs[pool.id] ?? 5}
                            onChange={(e) =>
                              setPledgeInputs((prev) => ({
                                ...prev,
                                [pool.id]: Math.max(1, Number(e.target.value) || 1),
                              }))
                            }
                            className="w-20 px-2.5 py-2 text-xs font-mono-num border border-slate-300 rounded-lg"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleJoinPool(pool)}
                            className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] disabled:opacity-50 whitespace-nowrap"
                          >
                            {isVi ? 'Tham gia gom đơn' : 'Join MOQ Pool'}
                          </button>
                        </div>
                      ) : (
                        <div className="text-xs font-semibold text-emerald-700">
                          {isVi
                            ? 'Đã đạt đủ số lượng sỉ — Sẵn sàng xuất xưởng qua Kho Ký Quỹ'
                            : 'MOQ Target Unlocked — Ready for Factory Escrow Dispatch'}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: DROPSHIPPING STORE SYNC */}
      {subTab === 'dropship' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {isVi
                  ? 'Kết nối bán hàng không tồn kho từ xưởng Việt Nam'
                  : 'VietExpress Factory-Direct Dropshipping Bridge (Zero Inventory)'}
              </h2>
              <p className="text-xs text-slate-600">
                {isVi
                  ? 'Chọn kênh bán hàng và tỷ lệ lợi nhuận mong muốn, đồng bộ sản phẩm tận xưởng và xuất tệp CSV đăng hàng ngay.'
                  : 'Configure your retail markup and destination store channel, sync Vietnamese factory SKUs, and export Shopify / WooCommerce CSV instantly.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <label className="flex items-center gap-1.5">
                <span className="text-slate-600 font-medium">{isVi ? 'Kênh bán:' : 'Channel:'}</span>
                <select
                  value={storeChannel}
                  onChange={(e) => setStoreChannel(e.target.value as DropshipChannel)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value="Shopify">Shopify</option>
                  <option value="WooCommerce">WooCommerce</option>
                  <option value="Amazon">Amazon</option>
                  <option value="TikTok Shop">TikTok Shop</option>
                </select>
              </label>
              <label className="flex items-center gap-1.5">
                <span className="text-slate-600 font-medium">{isVi ? 'Biên lãi %:' : 'Markup %:'}</span>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={markupPct}
                  onChange={(e) => setMarkupPct(Math.max(0, Number(e.target.value) || 0))}
                  className="w-16 px-2 py-1.5 border border-slate-300 rounded-lg font-mono-num font-semibold"
                />
              </label>
              {myDropshipListings.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportDropshipCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C]"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isVi ? `Xuất tệp CSV (${myDropshipListings.length})` : `Export CSV (${myDropshipListings.length})`}
                </button>
              )}
            </div>
          </div>

          {myDropshipListings.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                {isVi
                  ? `Danh mục đã đồng bộ (${myDropshipListings.length})`
                  : `My Synced Dropshipping Catalog (${myDropshipListings.length})`}
              </h3>
              <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                <table className="w-full text-left text-xs border-collapse min-w-[520px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">{isVi ? 'Sản phẩm' : 'Product'}</th>
                      <th className="py-2 px-3 font-semibold">{isVi ? 'Kênh bán' : 'Channel'}</th>
                      <th className="py-2 px-3 font-semibold text-right">{isVi ? 'Giá gốc' : 'VN Cost'}</th>
                      <th className="py-2 px-3 font-semibold text-right">{isVi ? 'Giá bán lại' : 'Resell Price'}</th>
                      <th className="py-2 px-3 font-semibold text-right">{isVi ? 'Lãi dự kiến' : 'Est. Profit'}</th>
                      <th className="py-2 pl-3 font-semibold text-right">{isVi ? 'Xóa' : 'Remove'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {myDropshipListings.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900 max-w-[220px] truncate">
                          {d.productTitle}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{d.storeChannel}</td>
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          {formatMoney(d.factoryCostUsd, currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900">
                          {formatMoney(d.resellPriceUsd, currency)} (+{d.markupPct}%)
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-bold text-emerald-700">
                          +{formatMoney(d.resellPriceUsd - d.factoryCostUsd, currency)}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteDropshipListing(d.id);
                              await onRefreshAll();
                            }}
                            aria-label={isVi ? 'Xóa sản phẩm' : 'Remove item'}
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {retailItems.slice(0, visibleCount).map((product) => {
              const estResell = Number((product.retailPriceUsd * (1 + markupPct / 100)).toFixed(2));
              const estProfit = Number((estResell - product.retailPriceUsd).toFixed(2));
              return (
                <div
                  key={product.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div className="flex gap-3">
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.title}
                      className="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-200"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <CompanyLogoBadge
                          supplierId={product.supplierId}
                          companyName={product.supplierName}
                          size="xs"
                        />
                        <p className="text-[11px] text-slate-500 truncate">{product.supplierName}</p>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 line-clamp-2 mt-0.5">
                        {product.title}
                      </h3>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs font-mono-num">
                    <div>
                      <span className="text-[10px] text-slate-500 block font-sans">
                        {isVi ? 'Giá gốc' : 'Cost'}
                      </span>
                      <span className="font-semibold">{formatMoney(product.retailPriceUsd, currency)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block font-sans">
                        {isVi ? 'Giá bán' : 'Your Price'}
                      </span>
                      <span className="font-semibold text-slate-900">{formatMoney(estResell, currency)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-700 block font-sans font-semibold">
                        {isVi ? 'Lãi/đơn' : 'Profit'}
                      </span>
                      <span className="font-bold text-emerald-700">+{formatMoney(estProfit, currency)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleAddDropship(product)}
                    className="w-full py-2 px-3 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] disabled:opacity-50"
                  >
                    {isVi ? `Đẩy lên gian ${storeChannel}` : `Sync to ${storeChannel} Catalog`}
                  </button>
                </div>
              );
            })}
          </div>

          {retailItems.length > visibleCount && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 18)}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-[#C2410C] rounded-xl transition-colors"
              >
                {isVi
                  ? `Xem thêm sản phẩm (${retailItems.length - visibleCount} còn lại)`
                  : `Load more products (${retailItems.length - visibleCount} remaining)`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 4: OVERSEAS BONDED WAREHOUSE 48H EXPRESS */}
      {subTab === 'bonded' && (
        <BondedWarehouseHub
          mySuppliers={mySuppliers}
          lang={lang}
          currency={currency}
          onOrderCreated={(msg) => onOrderCreated?.(msg)}
        />
      )}

      {/* AliExpress / Temu-Style Full Retail Product Detail Modal */}
      {detailProduct && (
        <RetailProductDetailModal
          product={detailProduct}
          lang={lang}
          currency={currency}
          t={t}
          onClose={() => setDetailProduct(null)}
          onAddToCart={onAddToCart}
          onBuyNow={(prod, qty) => {
            onAddToCart(prod, qty);
            onOpenCart();
          }}
          onSwitchToWholesale={onSwitchToWholesale}
          onStartGroupBuy={handleStartPool}
          onViewSupplier={onViewSupplier}
        />
      )}
    </div>
  );
}
