import { useState } from 'react';
import {
  ArrowUpRight,
  FileSpreadsheet,
  PackageCheck,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CurrencyCode, LangCode, ProductListing } from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { CompanyLogoBadge } from './CompanyLogoBadge';

interface QuickViewModalProps {
  product: ProductListing;
  lang: LangCode;
  currency: CurrencyCode;
  onChangeCurrency: (next: CurrencyCode) => void;
  onClose: () => void;
  onOpenFullDetail: (product: ProductListing) => void;
  onAddToSampleBasket: (product: ProductListing) => void;
  onViewSupplier: (supplierId: string) => void;
  onOpenProformaInvoice: (product: ProductListing) => void;
}

export function QuickViewModal({
  product,
  lang,
  currency,
  onChangeCurrency,
  onClose,
  onOpenFullDetail,
  onAddToSampleBasket,
  onViewSupplier,
  onOpenProformaInvoice,
}: QuickViewModalProps) {
  const isVi = lang === 'vi';
  const [previewCurrency, setPreviewCurrency] = useState<CurrencyCode>(currency);

  const handleSwitchCurr = (next: CurrencyCode) => {
    setPreviewCurrency(next);
    onChangeCurrency(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F294A]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Xem nhanh sản phẩm xuất khẩu' : 'Product Quick View'}
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-[#F8FBFF]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
            <span>{isVi ? 'Xem nhanh Sản phẩm' : 'Quick View'}</span>
            <span className="text-slate-300">·</span>
            <span className="font-mono-num text-slate-600">HS {product.hsCode}</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Instant 1-Tap Currency Switch inside Quick View */}
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-white border border-slate-200 rounded-lg text-[11px]">
              {(['VND', 'USD', 'EUR'] as CurrencyCode[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleSwitchCurr(c)}
                  className={`px-2 py-0.5 rounded font-mono-num font-semibold transition-colors ${
                    previewCurrency === c
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-600 hover:text-[#0F294A]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isVi ? 'Đóng' : 'Close'}
              className="p-1 text-slate-500 hover:text-[#0F294A] rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12">
          <div className="sm:col-span-5 bg-slate-100 aspect-[4/3] sm:aspect-auto">
            <SafeImage src={product.imageUrl} alt={product.title} className="w-full h-full object-cover" />
          </div>
          <div className="sm:col-span-7 p-4 sm:p-6 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="text-[11px] font-semibold text-[#0284C7]">
                {CATEGORY_LABELS[lang][product.category]} · {product.supplierProvince} · {product.fobPort}
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#0F294A] leading-snug">
                {product.title}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                {product.specsSummary}
              </p>

              {/* 3-Tier Wholesale Price Strip */}
              <div className="grid grid-cols-3 gap-2 p-2.5 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl text-center">
                <div>
                  <div className="text-[10px] text-slate-500 font-mono-num">
                    ≥ {product.tier1Qty} {product.unit}
                  </div>
                  <div className="text-xs sm:text-sm font-bold font-mono-num text-[#0F294A]">
                    {formatMoney(product.tier1PriceUsd, previewCurrency)}
                  </div>
                </div>
                <div className="border-x border-slate-200">
                  <div className="text-[10px] text-slate-500 font-mono-num">
                    ≥ {product.tier2Qty} {product.unit}
                  </div>
                  <div className="text-xs sm:text-sm font-bold font-mono-num text-[#1D4ED8]">
                    {formatMoney(product.tier2PriceUsd, previewCurrency)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 font-mono-num">
                    ≥ {product.tier3Qty} {product.unit}
                  </div>
                  <div className="text-xs sm:text-sm font-bold font-mono-num text-emerald-700">
                    {formatMoney(product.tier3PriceUsd, previewCurrency)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewSupplier(product.supplierId);
                  }}
                  className="inline-flex items-center gap-2 font-semibold text-[#0F294A] hover:text-[#1D4ED8]"
                >
                  <CompanyLogoBadge
                    supplierId={product.supplierId}
                    companyName={product.supplierName}
                    size="sm"
                  />
                  <span>{product.supplierName}</span>
                </button>
                <span className="font-mono-num text-[11px] text-emerald-700 inline-flex items-center gap-1 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {isVi ? 'Hoàn 100% phí mẫu khi chốt sỉ' : '100% Sample Fee Refundable'}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAddToSampleBasket(product);
                  }}
                  className="py-2 px-3 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] rounded-xl inline-flex items-center justify-center gap-1.5"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  {isVi
                    ? `Đặt mẫu (${formatMoney(product.samplePriceUsd, previewCurrency)})`
                    : `Sample (${formatMoney(product.samplePriceUsd, previewCurrency)})`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProformaInvoice(product);
                  }}
                  className="py-2 px-3 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8] rounded-xl inline-flex items-center justify-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#0284C7]" />
                  {isVi ? 'Xuất Báo giá PI (PDF)' : 'Proforma Invoice PDF'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullDetail(product);
                }}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white vs-btn-royal rounded-xl inline-flex items-center justify-center gap-1.5"
              >
                {isVi ? 'Mở trang Chi tiết & Đặt sỉ qua Ký quỹ' : 'Open Full Details & Escrow Order'}
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
