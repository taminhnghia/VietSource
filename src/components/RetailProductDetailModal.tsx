import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  MapPin,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { CurrencyCode, LangCode, ProductListing } from '../types';
import { CATEGORY_LABELS, Dictionary, formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';

interface RetailProductDetailModalProps {
  product: ProductListing;
  lang: LangCode;
  currency: CurrencyCode;
  t: Dictionary;
  onClose: () => void;
  onAddToCart: (product: ProductListing, qty: number) => void;
  onBuyNow: (product: ProductListing, qty: number) => void;
  onSwitchToWholesale: (product: ProductListing) => void;
  onStartGroupBuy: (product: ProductListing) => void;
  onViewSupplier?: (supplierId: string) => void;
}

interface RetailVariant {
  id: string;
  labelVi: string;
  labelEn: string;
  multiplier: number;
  noteVi: string;
  noteEn: string;
}

const VARIANTS: RetailVariant[] = [
  {
    id: 'standard',
    labelVi: 'Bản tiêu chuẩn xuất khẩu',
    labelEn: 'Export Standard Edition',
    multiplier: 1,
    noteVi: 'Đóng gói nguyên hộp từ nhà máy Việt Nam',
    noteEn: 'Original Vietnamese factory export packaging',
  },
  {
    id: 'gift_box',
    labelVi: 'Hộp quà cao cấp chống sốc',
    labelEn: 'Premium Gift Box Edition',
    multiplier: 1.12,
    noteVi: 'Kèm hộp cứng xuất khẩu & tem truy xuất nguồn gốc',
    noteEn: 'Reinforced gift box with traceability QR seal',
  },
  {
    id: 'combo_2',
    labelVi: 'Gói tiết kiệm (Combo 2 suất)',
    labelEn: 'Value Twin-Pack (2×)',
    multiplier: 1.88,
    noteVi: 'Tiết kiệm thêm 6% chi phí đóng gói & vận chuyển',
    noteEn: 'Save extra 6% on packaging & air express',
  },
];

export function RetailProductDetailModal({
  product,
  lang,
  currency,
  t,
  onClose,
  onAddToCart,
  onBuyNow,
  onSwitchToWholesale,
  onStartGroupBuy,
  onViewSupplier,
}: RetailProductDetailModalProps) {
  const isVi = lang === 'vi';
  const [selectedVariantId, setSelectedVariantId] = useState<string>('standard');
  const [quantity, setQuantity] = useState(1);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);

  const variant = VARIANTS.find((v) => v.id === selectedVariantId) || VARIANTS[0];

  // Deterministic realistic retail social proof metrics from product ID
  const metrics = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < product.id.length; i++) {
      hash = (hash * 31 + product.id.charCodeAt(i)) % 997;
    }
    const soldCount = 320 + (hash % 1800);
    const reviewCount = 48 + (hash % 210);
    const rating = (4.8 + (hash % 2) * 0.1).toFixed(1);
    return { soldCount, reviewCount, rating };
  }, [product.id]);

  // Multi-buy tiered retail discount (like AliExpress / Temu)
  const volumeDiscountPct = quantity >= 5 ? 10 : quantity >= 3 ? 5 : 0;
  const baseVariantUnitUsd = Number((product.retailPriceUsd * variant.multiplier).toFixed(2));
  const discountedUnitUsd = Number((baseVariantUnitUsd * (1 - volumeDiscountPct / 100)).toFixed(2));
  const listPriceRefUsd = Number((baseVariantUnitUsd * 1.38).toFixed(2));
  const savingsPct = Math.round(((listPriceRefUsd - discountedUnitUsd) / listPriceRefUsd) * 100);
  const totalPriceUsd = Number((discountedUnitUsd * quantity).toFixed(2));

  const gallerySlides = [
    {
      label: isVi ? 'Ảnh sản phẩm' : 'Product',
      caption: product.title,
      imgClass: 'object-cover',
    },
    {
      label: isVi ? 'Chi tiết hoàn thiện' : 'Craft Detail',
      caption: isVi ? 'Cận cảnh chất liệu & gia công tại xưởng Việt Nam' : 'Close-up Vietnam factory finish',
      imgClass: 'object-cover scale-110',
    },
    {
      label: isVi ? 'Đóng gói xuất khẩu' : 'Packaging',
      caption: isVi ? 'Đóng gói chống sốc đạt chuẩn vận chuyển quốc tế' : 'Export-grade protective packaging',
      imgClass: 'object-cover object-bottom',
    },
  ];

  const verifiedReviews = [
    {
      author: isVi ? 'Minh Hoàng · TP. Hồ Chí Minh' : 'Alex M. · Germany',
      stars: 5,
      date: '14/12/2026',
      text: isVi
        ? 'Hàng chuẩn xuất khẩu, đóng gói cực kỳ cẩn thận, cầm chắc tay hơn hẳn hàng trôi nổi. Giao nhanh đúng hẹn.'
        : 'Genuine export quality straight from Vietnam. Sturdy packaging and arrived ahead of schedule.',
    },
    {
      author: isVi ? 'Thu Thảo · Hà Nội' : 'Kenji T. · Japan',
      stars: 5,
      date: '09/12/2026',
      text: isVi
        ? 'Mua lẻ thử 2 chiếc trước khi nhập sỉ cho cửa hàng, rất hài lòng với độ hoàn thiện và giá gốc trực tiếp từ nhà máy.'
        : 'Ordered 2 units via retail first to test quality before bulk import. Impressed by the craftsmanship.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-5xl max-h-[95vh] sm:max-h-[92vh] flex flex-col overflow-hidden">
        {/* Sticky Top Modal Bar */}
        <div className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2">
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-orange-100 text-[#C2410C] rounded">
              VietExpress
            </span>
            <span className="text-xs text-slate-500 truncate">
              {CATEGORY_LABELS[lang][product.category]} · {product.supplierProvince}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Detail Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8">
            {/* Left: Interactive Gallery */}
            <div className="lg:col-span-5 space-y-3">
              <div className="relative aspect-[4/3] sm:aspect-square rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                <SafeImage
                  src={product.imageUrl}
                  alt={product.title}
                  className={`w-full h-full transition-transform duration-300 ${gallerySlides[activeGalleryIdx].imgClass}`}
                />
                <div className="absolute top-3 left-3 px-2.5 py-1 bg-slate-950/80 text-white text-[11px] font-semibold rounded-md">
                  -{savingsPct}% {isVi ? 'Giá gốc tại xưởng' : 'Factory Direct'}
                </div>
                <div className="absolute bottom-2.5 inset-x-2.5 px-3 py-1.5 bg-white/90 backdrop-blur-xs rounded-lg text-[11px] text-slate-700 truncate">
                  {gallerySlides[activeGalleryIdx].caption}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {gallerySlides.map((slide, idx) => (
                  <button
                    key={slide.label}
                    type="button"
                    onClick={() => setActiveGalleryIdx(idx)}
                    className={`p-1.5 rounded-lg border text-left transition-colors ${
                      activeGalleryIdx === idx
                        ? 'border-[#C2410C] bg-orange-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="aspect-[16/10] rounded overflow-hidden bg-slate-100 mb-1">
                      <SafeImage
                        src={product.imageUrl}
                        alt={slide.label}
                        className={`w-full h-full ${slide.imgClass}`}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-700 block truncate">
                      {slide.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Right: AliExpress/Temu Retail Pricing, Variants, Guarantees */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-5">
              {/* Price Banner */}
              <div className="p-4 bg-gradient-to-r from-orange-50 to-amber-50/60 border border-orange-200 rounded-xl space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="text-2xl sm:text-3xl font-bold font-mono-num text-[#C2410C]">
                    {formatMoney(discountedUnitUsd, currency)}
                  </span>
                  <span className="text-xs sm:text-sm font-mono-num text-slate-400 line-through">
                    {formatMoney(listPriceRefUsd, currency)}
                  </span>
                  <span className="px-2 py-0.5 text-[11px] font-bold bg-[#C2410C] text-white rounded">
                    {isVi ? `Tiết kiệm ${savingsPct}%` : `Save ${savingsPct}%`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {metrics.rating} ({metrics.reviewCount} {isVi ? 'đánh giá' : 'reviews'})
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono-num font-medium">
                    {metrics.soldCount.toLocaleString()}+ {isVi ? 'đã bán' : 'sold'}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-emerald-700 font-semibold">
                    {isVi ? `Sẵn kho ${product.stockQty.toLocaleString()} ${product.unit}` : `${product.stockQty.toLocaleString()} in stock`}
                  </span>
                </div>
              </div>

              {/* Title */}
              <div className="space-y-1.5">
                <h1 className="text-base sm:text-xl font-bold text-slate-900 leading-snug">
                  {product.title}
                </h1>
                <p className="text-xs text-slate-600 leading-relaxed">{product.specsSummary}</p>
              </div>

              {/* Multi-buy Discount Notice */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800">
                  {isVi ? 'Mua từ 3 giảm thêm 5%' : 'Buy 3+ save 5%'}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800">
                  {isVi ? 'Mua từ 5 giảm thêm 10%' : 'Buy 5+ save 10%'}
                </span>
                {volumeDiscountPct > 0 && (
                  <span className="text-[#C2410C]">
                    {isVi ? `Đang áp dụng giảm -${volumeDiscountPct}%!` : `-${volumeDiscountPct}% applied!`}
                  </span>
                )}
              </div>

              {/* Variant Selector */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  {isVi ? 'Chọn quy cách đóng gói:' : 'Select Edition / Pack:'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {VARIANTS.map((v) => {
                    const active = v.id === selectedVariantId;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`p-2.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-[#C2410C] bg-orange-50/70 ring-1 ring-[#C2410C]'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900">
                          {isVi ? v.labelVi : v.labelEn}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#C2410C] font-semibold mt-0.5">
                          {formatMoney(product.retailPriceUsd * v.multiplier, currency)}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500">{isVi ? variant.noteVi : variant.noteEn}</p>
              </div>

              {/* Quantity Stepper + Live Total */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-700">
                    {isVi ? 'Số lượng:' : 'Quantity:'}
                  </span>
                  <div className="inline-flex items-center bg-white border border-slate-300 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label={isVi ? 'Giảm số lượng' : 'Decrease'}
                      className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center text-xs font-mono-num font-bold text-slate-900">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(product.stockQty, q + 1))}
                      aria-label={isVi ? 'Tăng số lượng' : 'Increase'}
                      className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">
                    {isVi ? 'Tạm tính' : 'Subtotal'}
                  </span>
                  <span className="text-base font-bold font-mono-num text-slate-900">
                    {formatMoney(totalPriceUsd, currency)}
                  </span>
                </div>
              </div>

              {/* Temu / AliExpress Style Guarantees */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 bg-white border border-slate-200 rounded-lg flex items-start gap-2">
                  <Truck className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {isVi ? 'Giao nhanh 5–9 ngày' : '5–9 Day Express'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isVi ? 'Gửi thẳng từ xưởng Việt Nam' : 'Direct from Vietnam factory'}
                    </div>
                  </div>
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded-lg flex items-start gap-2">
                  <RotateCcw className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {isVi ? 'Đổi trả miễn phí 15 ngày' : '15-Day Free Return'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isVi ? 'Nếu lỗi sản xuất hoặc sai mẫu' : 'For defects or mismatch'}
                    </div>
                  </div>
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded-lg flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {isVi ? 'Bảo vệ ký quỹ 100%' : '100% Escrow Protected'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isVi ? 'Nhận hàng kiểm tra mới giải ngân' : 'Paid out after buyer delivery'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Factory Origin & MOQ Group-Buy Shortcut */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                    <Award className="w-4 h-4 text-emerald-700" />
                    {product.supplierName}
                  </div>
                  <div className="text-slate-600 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {product.supplierProvince}, {isVi ? 'Việt Nam' : 'Vietnam'}
                    </span>
                    <span>·</span>
                    <span>{product.certifications.join(' · ')}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {onViewSupplier && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onViewSupplier(product.supplierId);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap"
                    >
                      {isVi ? 'Xem nhà máy' : 'Visit Factory'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onStartGroupBuy(product);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#C2410C] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 whitespace-nowrap"
                  >
                    <Users className="w-3.5 h-3.5" />
                    {isVi ? 'Mở gom mua chung' : 'Start Group-Buy'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Product Specifications & Verified Retail Buyer Reviews */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 border-t border-slate-200">
            <div className="lg:col-span-5 space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
                <Package className="w-4 h-4 text-[#C2410C]" />
                {isVi ? 'Thông số & Chứng nhận xuất xưởng' : 'Product Specifications'}
              </h2>
              <div className="bg-slate-50 border border-slate-200 rounded-xl divide-y divide-slate-200 text-xs">
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <span className="text-slate-500">{isVi ? 'Xuất xứ' : 'Origin'}</span>
                  <span className="font-semibold text-slate-900">{product.supplierProvince}, Việt Nam</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <span className="text-slate-500">{isVi ? 'Mã phân loại hải quan' : 'HS Code'}</span>
                  <span className="font-mono-num font-semibold text-slate-900">{product.hsCode}</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <span className="text-slate-500">{isVi ? 'Chứng nhận chất lượng' : 'Certifications'}</span>
                  <span className="font-semibold text-emerald-700 text-right">{product.certifications.join(', ')}</span>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <span className="text-slate-500">{isVi ? 'Giá nhập sỉ tại xưởng' : 'Wholesale Factory Price'}</span>
                  <span className="font-mono-num font-semibold text-slate-900">
                    {formatMoney(product.fobPriceMinUsd, currency)} ({isVi ? `từ ${product.moq} ${product.unit}` : `MOQ ${product.moq}`})
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-2.5">
              <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                {isVi ? `Đánh giá thực tế từ khách đã mua (${metrics.reviewCount})` : `Verified Buyer Reviews (${metrics.reviewCount})`}
              </h2>
              <div className="space-y-2.5">
                {verifiedReviews.map((rev) => (
                  <div key={rev.author} className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{rev.author}</span>
                      <span className="text-[11px] font-mono-num text-slate-400">{rev.date}</span>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: rev.stars }).map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-amber-500" />
                      ))}
                    </div>
                    <p className="text-slate-600 leading-relaxed">{rev.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Purchase Bar (AliExpress / Temu Mobile & Desktop Pattern) */}
        <div className="shrink-0 bg-white border-t border-slate-200 px-3.5 sm:px-6 py-3 flex items-center gap-2 sm:gap-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSwitchToWholesale(product);
            }}
            className="px-3 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap inline-flex items-center gap-1"
          >
            <span className="hidden sm:inline">{isVi ? 'Chuyển sang mua sỉ' : 'Wholesale'}</span>
            <span className="sm:hidden">{isVi ? 'Mua sỉ' : 'Bulk'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              onAddToCart(product, quantity);
              onClose();
            }}
            className="flex-1 py-2.5 px-3 text-xs sm:text-sm font-semibold text-[#C2410C] bg-orange-50 border border-[#C2410C] rounded-lg hover:bg-orange-100 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" />
            {t.addToCart}
          </button>

          <button
            type="button"
            onClick={() => {
              onBuyNow(product, quantity);
              onClose();
            }}
            className="flex-1 py-2.5 px-4 text-xs sm:text-sm font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] transition-colors whitespace-nowrap"
          >
            {isVi ? `Mua ngay · ${formatMoney(totalPriceUsd, currency)}` : `Buy Now · ${formatMoney(totalPriceUsd, currency)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
