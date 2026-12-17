import { X } from 'lucide-react';
import { CurrencyCode, LangCode, ProductListing } from '../types';
import { formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';

interface CompareDrawerProps {
  items: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
  onRemove: (id: string) => void;
  onClear: () => void;
  onSelectProduct: (product: ProductListing) => void;
}

export function CompareDrawer({
  items,
  lang,
  currency,
  onRemove,
  onClear,
  onSelectProduct,
}: CompareDrawerProps) {
  if (items.length === 0) return null;
  const isVi = lang === 'vi';

  return (
    <div className="fixed bottom-16 md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-5xl bg-white border border-slate-300 shadow-lg rounded-xl overflow-hidden">
      <div className="px-4 sm:px-5 py-2.5 sm:py-3 bg-slate-900 text-white flex items-center justify-between gap-4">
        <div className="text-xs sm:text-sm font-semibold">
          {isVi ? `Bảng so sánh nhà cung cấp (${items.length}/3)` : `Supplier Matrix Comparison (${items.length}/3)`}
        </div>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
        >
          {isVi ? 'Xóa tất cả' : 'Clear All'}
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="py-2 px-3 sm:px-4 font-semibold text-slate-500 w-32 sm:w-36">
                {isVi ? 'Tiêu chí' : 'Attribute'}
              </th>
              {items.map((p) => (
                <th key={p.id} className="py-2 px-3 sm:px-4 min-w-[180px]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <SafeImage
                        src={p.imageUrl}
                        alt={p.title}
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded object-cover shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() => onSelectProduct(p)}
                        className="font-semibold text-slate-900 hover:text-[#C2410C] truncate text-left"
                      >
                        {p.title}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(p.id)}
                      aria-label={isVi ? `Bỏ so sánh ${p.title}` : `Remove ${p.title}`}
                      className="text-slate-400 hover:text-slate-700 shrink-0"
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
                {isVi ? 'Khoảng giá xuất' : 'FOB Price Range'}
              </td>
              {items.map((p) => (
                <td key={p.id} className="py-2 px-3 sm:px-4 font-mono-num font-semibold text-slate-900">
                  {formatMoney(p.fobPriceMinUsd, currency)} – {formatMoney(p.fobPriceMaxUsd, currency)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 px-3 sm:px-4 text-slate-500 font-medium">
                {isVi ? 'Tối thiểu / Giao hàng' : 'MOQ / Lead Time'}
              </td>
              {items.map((p) => (
                <td key={p.id} className="py-2 px-3 sm:px-4 font-mono-num text-slate-700">
                  {p.moq} {p.unit} · {p.leadTimeDays} {isVi ? 'ngày' : 'days'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 px-3 sm:px-4 text-slate-500 font-medium">
                {isVi ? 'Nhà máy & Cảng' : 'Factory & Port'}
              </td>
              {items.map((p) => (
                <td key={p.id} className="py-2 px-3 sm:px-4 text-slate-700">
                  {p.supplierName} · {p.fobPort}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2 px-3 sm:px-4 text-slate-500 font-medium">
                {isVi ? 'Chứng chỉ' : 'Certifications'}
              </td>
              {items.map((p) => (
                <td key={p.id} className="py-2 px-3 sm:px-4 text-slate-700">
                  {p.certifications.join(' · ')}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
