import { useState } from 'react';
import { ChevronDown, ChevronUp, PackageCheck, Scale, X } from 'lucide-react';
import { CurrencyCode, LangCode, ProductListing } from '../types';
import { formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';
import {
  estimateInlandLogistics,
  resolvePrimaryPort,
  resolveProvinceCoords,
} from '../lib/vietnamLogisticsMap';

interface CompareDrawerProps {
  items: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
  onRemove: (id: string) => void;
  onClear: () => void;
  onSelectProduct: (product: ProductListing) => void;
  onAddToSampleBasket?: (product: ProductListing) => void;
}

export function CompareDrawer({
  items,
  lang,
  currency,
  onRemove,
  onClear,
  onSelectProduct,
  onAddToSampleBasket,
}: CompareDrawerProps) {
  const [collapsed, setCollapsed] = useState(false);

  if (items.length === 0) return null;
  const isVi = lang === 'vi';

  return (
    <div className="fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[95vw] max-w-6xl bg-white border border-[#BFDBFE] shadow-[0_14px_40px_rgba(15,41,74,0.18)] rounded-2xl overflow-hidden">
      <div className="px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-[#0F294A] via-[#1D4ED8] to-[#0284C7] text-white flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
          <Scale className="w-4 h-4 text-sky-200 shrink-0" />
          <span>
            {isVi
              ? `Khay So sánh Nhà máy & Sản phẩm (${items.length}/4)`
              : `Pinned Supplier & SKU Compare Dock (${items.length}/4)`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-100 hover:text-white whitespace-nowrap"
          >
            {collapsed ? (
              <>
                <ChevronUp className="w-4 h-4" />
                {isVi ? 'Mở bảng so sánh' : 'Expand'}
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                {isVi ? 'Thu gọn' : 'Collapse'}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-sky-100 hover:text-white whitespace-nowrap"
          >
            {isVi ? 'Xóa tất cả' : 'Clear All'}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="overflow-x-auto max-h-[45vh]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FBFF]">
                <th className="py-2.5 px-3 sm:px-4 font-semibold text-slate-500 w-36 sm:w-40">
                  {isVi ? 'Tiêu chí so sánh' : 'Attribute'}
                </th>
                {items.map((p) => (
                  <th key={p.id} className="py-2.5 px-3 sm:px-4 min-w-[200px]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <SafeImage
                          src={p.imageUrl}
                          alt={p.title}
                          className="w-8 h-8 rounded-lg object-cover shrink-0 border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => onSelectProduct(p)}
                          className="font-semibold text-[#0F294A] hover:text-[#1D4ED8] truncate text-left"
                        >
                          {p.title}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(p.id)}
                        aria-label={isVi ? `Bỏ so sánh ${p.title}` : `Remove ${p.title}`}
                        className="text-slate-400 hover:text-red-600 shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-2 px-3 sm:px-4 text-slate-500 font-medium">
                  {isVi ? 'Giá FOB & Giá Mẫu' : 'FOB & Sample Price'}
                </td>
                {items.map((p) => (
                  <td key={p.id} className="py-2 px-3 sm:px-4 font-mono-num">
                    <div className="font-bold text-[#1D4ED8]">
                      {formatMoney(p.fobPriceMinUsd, currency)} – {formatMoney(p.fobPriceMaxUsd, currency)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {isVi ? 'Mẫu thử:' : 'Sample:'} {formatMoney(p.samplePriceUsd, currency)}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 sm:px-4 text-slate-500 font-medium">
                  {isVi ? 'MOQ & Giao hàng' : 'MOQ & Lead Time'}
                </td>
                {items.map((p) => (
                  <td key={p.id} className="py-2 px-3 sm:px-4 font-mono-num text-[#0F294A]">
                    {p.moq} {p.unit} · {p.leadTimeDays} {isVi ? 'ngày' : 'days'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 px-3 sm:px-4 text-slate-500 font-medium">
                  {isVi ? 'Nhà máy & Cự ly cảng' : 'Factory & Port Distance'}
                </td>
                {items.map((p) => {
                  const from = resolveProvinceCoords(p.supplierProvince);
                  const port = resolvePrimaryPort([p.fobPort]);
                  const est = estimateInlandLogistics(from, { lat: port.lat, lng: port.lng });
                  return (
                    <td key={p.id} className="py-2 px-3 sm:px-4 text-slate-700">
                      <div className="font-semibold text-[#0F294A] truncate max-w-[220px]">{p.supplierName}</div>
                      <div className="text-[11px] text-[#0284C7] font-mono-num">
                        {p.fobPort} · ~{est.roadKm} km ({est.transitHours}h)
                      </div>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-2 px-3 sm:px-4 text-slate-500 font-medium">
                  {isVi ? 'Chứng chỉ & Thao tác' : 'Certs & Action'}
                </td>
                {items.map((p) => (
                  <td key={p.id} className="py-2 px-3 sm:px-4 space-y-1.5">
                    <div className="text-[11px] text-slate-600 line-clamp-1">
                      {p.certifications.join(' · ')}
                    </div>
                    {onAddToSampleBasket && (
                      <button
                        type="button"
                        onClick={() => onAddToSampleBasket(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE]"
                      >
                        <PackageCheck className="w-3 h-3" />
                        {isVi ? 'Đặt mẫu 1 chạm' : '1-Click Sample'}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
