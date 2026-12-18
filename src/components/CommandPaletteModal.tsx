import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowRight,
  BookOpen,
  Building2,
  Coins,
  Command,
  Container,
  FileSignature,
  Package,
  Radar,
  Search,
  ShieldCheck,
  Store,
  Truck,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  LangCode,
  ProductListing,
  SupplierStorefront,
} from '../types';
import { CURRENCY_RATES, formatMoney } from '../i18n/translations';
import { VIETNAM_EXPORT_HUBS } from '../lib/vietnamLogisticsMap';
import { SafeImage } from './SafeImage';
import { matchesGlobalQuery } from '../lib/globalSearch';
import type { WikiActionTarget } from './WikiGuideView';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  lang: LangCode;
  currency: CurrencyCode;
  onChangeCurrency: (next: CurrencyCode) => void;
  products: ProductListing[];
  suppliers: SupplierStorefront[];
  onSelectProduct: (product: ProductListing) => void;
  onSelectSupplier: (supplierId: string) => void;
  onJumpTarget: (target: WikiActionTarget | 'wiki') => void;
}

type PaletteItem =
  | { kind: 'tool'; id: string; title: string; subtitle: string; target: WikiActionTarget | 'wiki' }
  | { kind: 'product'; id: string; product: ProductListing }
  | { kind: 'supplier'; id: string; supplier: SupplierStorefront }
  | { kind: 'port'; id: string; name: string; subtitle: string }
  | { kind: 'currency'; id: string; code: CurrencyCode; label: string };

export function CommandPaletteModal({
  open,
  onClose,
  lang,
  currency,
  onChangeCurrency,
  products,
  suppliers,
  onSelectProduct,
  onSelectSupplier,
  onJumpTarget,
}: CommandPaletteModalProps) {
  const isVi = lang === 'vi';
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const quickTools: PaletteItem[] = useMemo(
    () => [
      {
        kind: 'tool',
        id: 'tool_studio',
        title: isVi ? 'Mở & Tùy biến Gian hàng (5 Tab Studio)' : 'Storefront Builder & Customizer Studio',
        subtitle: isVi ? '6 mẫu gian hàng · Gói 3–36 tháng · Showcase SP' : '6 templates · 3-36M plans · Flagship Showcase',
        target: 'workspace',
      },
      {
        kind: 'tool',
        id: 'tool_suppliers',
        title: isVi ? 'Danh bạ 30 Nhà máy & Bản đồ Vệ tinh Thực' : '30 Vietnam Factories & Real Satellite Map',
        subtitle: isVi ? 'Xem vị trí nhà máy, khoảng cách cảng biển & soi vệ tinh' : 'Explore factory aerials & seaport corridors',
        target: 'suppliers',
      },
      {
        kind: 'tool',
        id: 'tool_container',
        title: isVi ? 'Tối ưu Xếp hàng Container 3D (20GP / 40HQ)' : '3D Container Load Optimizer',
        subtitle: isVi ? 'Tính số thùng carton, trọng tải & tỷ lệ lấp đầy' : 'Calculate cartons, payload & utilization',
        target: 'container_3d',
      },
      {
        kind: 'tool',
        id: 'tool_lcl',
        title: isVi ? 'Ghép Container LCL Tự động (Tiết kiệm 25%–42%)' : 'Automated LCL Container Pooling',
        subtitle: isVi ? 'Chia đều cước biển đi EU, Mỹ, Nhật, Hàn' : 'Split ocean freight to EU, US, JP, KR',
        target: 'lcl',
      },
      {
        kind: 'tool',
        id: 'tool_freight',
        title: isVi ? 'Báo giá Vận tải Đa phương thức (Biển / Bay / Rail)' : 'Multimodal Freight Hub',
        subtitle: isVi ? 'So sánh cước & thời gian giao hàng quốc tế' : 'Compare sea, air & rail schedules',
        target: 'multimodal',
      },
      {
        kind: 'tool',
        id: 'tool_hs',
        title: isVi ? 'Tra cứu Mã HS & Thuế Ưu đãi EVFTA / CPTPP' : 'HS Code & EVFTA/CPTPP Tariff Radar',
        subtitle: isVi ? 'Tính thuế nhập khẩu 0% theo hiệp định FTA' : 'Check 0% preferential FTA tariff rates',
        target: 'hs_radar',
      },
      {
        kind: 'tool',
        id: 'tool_compliance',
        title: isVi ? 'Kho Chứng nhận Tuân thủ (C/O, FDA, ISO, CBAM)' : 'Compliance Document Vault',
        subtitle: isVi ? 'Quản lý bộ chứng từ xuất khẩu chuẩn hải quan' : 'Audit-ready export certificate repository',
        target: 'compliance',
      },
      {
        kind: 'tool',
        id: 'tool_blanket',
        title: isVi ? 'Hợp đồng Khung Khóa giá Dài hạn (Blanket PO)' : 'Blanket PO Price-Lock Hub',
        subtitle: isVi ? 'Khóa giá FOB 6–12 tháng, giao chia nhiều đợt' : 'Lock FOB rates across multi-shipment schedules',
        target: 'blanket_po',
      },
      {
        kind: 'tool',
        id: 'tool_wiki',
        title: isVi ? 'Wiki Hướng dẫn Sử dụng VietSource Global' : 'VietSource Global User Guide Wiki',
        subtitle: isVi ? 'Cẩm nang từng bước cho người mua & nhà máy' : 'Step-by-step handbook for buyers & exporters',
        target: 'wiki',
      },
    ],
    [isVi],
  );

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim();
    const list: PaletteItem[] = [];

    if (!q) {
      list.push(...quickTools.slice(0, 6));
      (['VND', 'USD', 'EUR'] as CurrencyCode[]).forEach((code) => {
        list.push({
          kind: 'currency',
          id: `curr_${code}`,
          code,
          label: CURRENCY_RATES[code].label,
        });
      });
      return list;
    }

    quickTools
      .filter((t) => t.kind === 'tool' && matchesGlobalQuery(q, [t.title, t.subtitle]))
      .slice(0, 4)
      .forEach((t) => list.push(t));

    products
      .filter((p) =>
        matchesGlobalQuery(q, [p.title, p.hsCode, p.supplierName, p.supplierProvince, p.fobPort]),
      )
      .slice(0, 5)
      .forEach((product) => list.push({ kind: 'product', id: `prod_${product.id}`, product }));

    suppliers
      .filter((s) =>
        matchesGlobalQuery(q, [s.companyName, s.province, s.industrialZone, ...s.certifications]),
      )
      .slice(0, 5)
      .forEach((supplier) => list.push({ kind: 'supplier', id: `sup_${supplier.id}`, supplier }));

    VIETNAM_EXPORT_HUBS.filter((h) =>
      matchesGlobalQuery(q, [h.nameVi, h.nameEn, h.region, h.capacityNoteVi]),
    )
      .slice(0, 3)
      .forEach((h) =>
        list.push({
          kind: 'port',
          id: `port_${h.id}`,
          name: isVi ? h.nameVi : h.nameEn,
          subtitle: isVi ? h.capacityNoteVi : h.capacityNoteEn,
        }),
      );

    (['VND', 'USD', 'EUR', 'JPY', 'KRW', 'CNY'] as CurrencyCode[])
      .filter((code) => matchesGlobalQuery(q, [code, CURRENCY_RATES[code].label, 'tien te', 'currency']))
      .forEach((code) =>
        list.push({ kind: 'currency', id: `curr_${code}`, code, label: CURRENCY_RATES[code].label }),
      );

    return list;
  }, [query, quickTools, products, suppliers, isVi]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const executeItem = (item: PaletteItem) => {
    onClose();
    if (item.kind === 'tool') {
      onJumpTarget(item.target);
    } else if (item.kind === 'product') {
      onSelectProduct(item.product);
    } else if (item.kind === 'supplier') {
      onSelectSupplier(item.supplier.id);
    } else if (item.kind === 'port') {
      onJumpTarget('suppliers');
    } else if (item.kind === 'currency') {
      onChangeCurrency(item.code);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (items.length === 0 ? 0 : (prev - 1 + items.length) % items.length));
    } else if (e.key === 'Enter' && items[activeIdx]) {
      e.preventDefault();
      executeItem(items[activeIdx]);
    }
  };

  const getToolIcon = (id: string) => {
    if (id === 'tool_studio') return <Store className="w-4 h-4 text-[#1D4ED8]" />;
    if (id === 'tool_container' || id === 'tool_lcl') return <Container className="w-4 h-4 text-[#0284C7]" />;
    if (id === 'tool_freight') return <Truck className="w-4 h-4 text-[#1D4ED8]" />;
    if (id === 'tool_hs') return <Radar className="w-4 h-4 text-[#0284C7]" />;
    if (id === 'tool_compliance') return <ShieldCheck className="w-4 h-4 text-emerald-600" />;
    if (id === 'tool_blanket') return <FileSignature className="w-4 h-4 text-[#1D4ED8]" />;
    if (id === 'tool_wiki') return <BookOpen className="w-4 h-4 text-[#0284C7]" />;
    return <Building2 className="w-4 h-4 text-[#1D4ED8]" />;
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#0F294A]/55 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-3 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Bảng lệnh tìm kiếm nhanh Ctrl+K' : 'Quick Command Palette'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[76vh]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center gap-3 bg-[#F8FBFF]">
          <Search className="w-5 h-5 text-[#1D4ED8] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isVi
                ? 'Gõ tên sản phẩm, mã HS (0901...), nhà máy, cảng biển hoặc công cụ B2B...'
                : 'Type product, HS code, factory, seaport, or B2B tool...'
            }
            className="flex-1 bg-transparent text-sm text-[#0F294A] placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
            className="p-1 text-slate-400 hover:text-[#0F294A] rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {items.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              {isVi
                ? `Không tìm thấy lệnh hoặc mục nào khớp với "${query}".`
                : `No commands or catalog items matched "${query}".`}
            </div>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIdx;
              const cls = `w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                active ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
              }`;

              if (item.kind === 'tool') {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => executeItem(item)}
                    className={cls}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                        {getToolIcon(item.id)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-[#0F294A] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  </button>
                );
              }

              if (item.kind === 'product') {
                const p = item.product;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => executeItem(item)}
                    className={cls}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeImage
                        src={p.imageUrl}
                        alt={p.title}
                        className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-[#0F294A] truncate">
                          {p.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          <Package className="w-3 h-3 inline mr-1 text-[#0284C7]" />
                          HS {p.hsCode} · {p.supplierName} · {p.supplierProvince}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold font-mono-num text-[#1D4ED8] shrink-0">
                      {formatMoney(p.fobPriceMinUsd, currency)}
                    </span>
                  </button>
                );
              }

              if (item.kind === 'supplier') {
                const s = item.supplier;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => executeItem(item)}
                    className={cls}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeImage
                        src={s.coverImage}
                        alt={s.companyName}
                        className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-[#0F294A] truncate">
                          {s.companyName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {isVi ? 'Nhà máy VN' : 'Factory'} · {s.province} · {s.industrialZone}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              }

              if (item.kind === 'port') {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => executeItem(item)}
                    className={cls}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
                        <Anchor className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-[#0F294A] truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#0284C7] shrink-0">
                      {isVi ? 'Xem bản đồ' : 'View Map'}
                    </span>
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => executeItem(item)}
                  className={cls}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-[#0F294A] flex items-center justify-center shrink-0">
                      <Coins className="w-4 h-4 text-[#1D4ED8]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-[#0F294A]">
                        {isVi ? `Đổi tiền tệ hiển thị sang ${item.label}` : `Switch currency to ${item.label}`}
                      </div>
                    </div>
                  </div>
                  {currency === item.code && (
                    <span className="text-[11px] font-bold text-emerald-700">
                      {isVi ? 'Đang dùng' : 'Active'}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Command className="w-3.5 h-3.5 text-[#1D4ED8]" />
            {isVi ? 'Tìm kiếm lệnh nhanh toàn hệ thống VietSource' : 'VietSource Global Command Palette'}
          </span>
          <span className="font-mono-num">↑↓ · Enter · Esc</span>
        </div>
      </div>
    </div>
  );
}
