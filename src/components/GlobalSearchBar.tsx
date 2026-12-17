import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Clock,
  FileText,
  Package,
  Search,
  Ship,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  GroupBuyPool,
  LangCode,
  ProductListing,
  RfqRequest,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { GlobalSearchScope, runGlobalSearch } from '../lib/globalSearch';
import { SafeImage } from './SafeImage';
import { SeasonalExpoPavilion, VesselSailing } from '../data/vesselSchedules';

interface GlobalSearchBarProps {
  query: string;
  onQueryChange: (next: string) => void;
  placeholder: string;
  lang: LangCode;
  currency: CurrencyCode;
  products: ProductListing[];
  suppliers: SupplierStorefront[];
  rfqs: RfqRequest[];
  groupBuys: GroupBuyPool[];
  onSelectProduct: (product: ProductListing) => void;
  onSelectSupplier: (supplierId: string) => void;
  onOpenRfqWithQuery: (queryText: string) => void;
  onOpenGroupBuy: () => void;
  onOpenVessels: () => void;
  onOpenExpo: () => void;
}

const RECENT_STORAGE_KEY = 'vietsource_recent_searches_v1';

const QUICK_SUGGESTIONS_VI = [
  'Cà phê Robusta',
  'Gốm sứ Bát Tràng',
  'Nội thất gỗ',
  'Gia công CNC',
  'Cảng Cát Lái',
  'Hội chợ 1-1',
];

const QUICK_SUGGESTIONS_EN = [
  'Robusta Coffee',
  'Bát Tràng Ceramics',
  'FSC Acacia Furniture',
  '5-Axis CNC',
  'Rotterdam Vessel',
  'Trade Expo',
];

type FlattenedHit =
  | { kind: 'product'; key: string; item: ProductListing }
  | { kind: 'supplier'; key: string; item: SupplierStorefront }
  | { kind: 'rfq'; key: string; item: RfqRequest }
  | { kind: 'group_buy'; key: string; item: GroupBuyPool }
  | { kind: 'vessel'; key: string; item: VesselSailing }
  | { kind: 'expo'; key: string; item: SeasonalExpoPavilion };

export function GlobalSearchBar({
  query,
  onQueryChange,
  placeholder,
  lang,
  currency,
  products,
  suppliers,
  rfqs,
  groupBuys,
  onSelectProduct,
  onSelectSupplier,
  onOpenRfqWithQuery,
  onOpenGroupBuy,
  onOpenVessels,
  onOpenExpo,
}: GlobalSearchBarProps) {
  const isVi = lang === 'vi';
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<GlobalSearchScope>('all');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentQueries, setRecentQueries] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
    } catch {
      return [];
    }
  });

  const saveRecent = (text: string) => {
    const clean = text.trim();
    if (clean.length < 2) return;
    setRecentQueries((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        6,
      );
      try {
        window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  const clearRecent = () => {
    setRecentQueries([]);
    try {
      window.localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  // Global keyboard shortcut: Cmd/Ctrl + K or "/" (when not typing in an input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
        return;
      }
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close panel when clicking outside
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const results = useMemo(
    () =>
      runGlobalSearch({
        query,
        lang,
        products,
        suppliers,
        rfqs,
        groupBuys,
      }),
    [query, lang, products, suppliers, rfqs, groupBuys],
  );

  // Build visible flattened list for keyboard ArrowUp/ArrowDown/Enter
  const visibleHits = useMemo<FlattenedHit[]>(() => {
    const hits: FlattenedHit[] = [];
    const maxPerGroup = scope === 'all' ? 4 : 10;

    if (scope === 'all' || scope === 'products') {
      results.products.slice(0, maxPerGroup).forEach((item) => {
        hits.push({ kind: 'product', key: `prod:${item.id}`, item });
      });
    }
    if (scope === 'all' || scope === 'suppliers') {
      results.suppliers.slice(0, maxPerGroup).forEach((item) => {
        hits.push({ kind: 'supplier', key: `sup:${item.id}`, item });
      });
    }
    if (scope === 'all' || scope === 'rfqs') {
      results.rfqs.slice(0, maxPerGroup).forEach((item) => {
        hits.push({ kind: 'rfq', key: `rfq:${item.id}`, item });
      });
    }
    if (scope === 'all' || scope === 'group_buys') {
      results.groupBuys.slice(0, maxPerGroup).forEach((item) => {
        hits.push({ kind: 'group_buy', key: `gb:${item.id}`, item });
      });
    }
    if (scope === 'all' || scope === 'logistics') {
      results.vessels.slice(0, maxPerGroup).forEach((item) => {
        hits.push({ kind: 'vessel', key: `ves:${item.id}`, item });
      });
      results.expos.slice(0, maxPerGroup).forEach((item) => {
        hits.push({ kind: 'expo', key: `exp:${item.id}`, item });
      });
    }
    return hits;
  }, [results, scope]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query, scope]);

  const executeHit = (hit: FlattenedHit) => {
    saveRecent(query);
    setOpen(false);
    if (hit.kind === 'product') {
      onSelectProduct(hit.item);
    } else if (hit.kind === 'supplier') {
      onSelectSupplier(hit.item.id);
    } else if (hit.kind === 'rfq') {
      onOpenRfqWithQuery(query);
    } else if (hit.kind === 'group_buy') {
      onOpenGroupBuy();
    } else if (hit.kind === 'vessel') {
      onOpenVessels();
    } else if (hit.kind === 'expo') {
      onOpenExpo();
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) => (visibleHits.length === 0 ? -1 : (prev + 1) % visibleHits.length));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((prev) =>
        visibleHits.length === 0 ? -1 : prev <= 0 ? visibleHits.length - 1 : prev - 1,
      );
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && visibleHits[activeIndex]) {
        executeHit(visibleHits[activeIndex]);
      } else if (visibleHits.length > 0) {
        executeHit(visibleHits[0]);
      } else if (query.trim()) {
        saveRecent(query);
        setOpen(true);
      }
    }
  };

  const logisticsCount = results.vessels.length + results.expos.length;
  const scopeTabs: { id: GlobalSearchScope; label: string; count: number }[] = [
    { id: 'all', label: isVi ? 'Tất cả' : 'All', count: results.totalCount },
    { id: 'products', label: isVi ? 'Sản phẩm' : 'Products', count: results.products.length },
    { id: 'suppliers', label: isVi ? 'Nhà máy' : 'Factories', count: results.suppliers.length },
    { id: 'rfqs', label: isVi ? 'Báo giá' : 'RFQs', count: results.rfqs.length },
    { id: 'group_buys', label: isVi ? 'Gom đơn' : 'Group-Buy', count: results.groupBuys.length },
    { id: 'logistics', label: isVi ? 'Tàu & Hội chợ' : 'Vessels & Expo', count: logisticsCount },
  ];

  const suggestions = isVi ? QUICK_SUGGESTIONS_VI : QUICK_SUGGESTIONS_EN;
  const hasQuery = query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative flex-1 max-w-2xl">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="global-search-results"
          aria-autocomplete="list"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onQueryChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full pl-9 pr-20 py-1.5 sm:py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C2410C] transition-colors"
        />
        <div className="absolute right-2 flex items-center gap-1.5">
          {hasQuery ? (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                setScope('all');
                inputRef.current?.focus();
              }}
              aria-label={isVi ? 'Xóa từ khóa tìm kiếm' : 'Clear search'}
              className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono-num text-slate-400 bg-white border border-slate-200 rounded">
              Ctrl K
            </kbd>
          )}
          <button
            type="button"
            onClick={() => {
              if (!hasQuery) {
                inputRef.current?.focus();
                setOpen(true);
              } else if (visibleHits.length > 0) {
                executeHit(visibleHits[0]);
              } else {
                setOpen(true);
              }
            }}
            className="px-2 py-1 text-[11px] font-semibold text-white bg-slate-900 rounded hover:bg-[#C2410C] transition-colors whitespace-nowrap"
          >
            {isVi ? 'Tìm' : 'Go'}
          </button>
        </div>
      </div>

      {/* Global Instant Search Popover */}
      {open && (
        <div
          id="global-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden max-h-[75vh] flex flex-col"
        >
          {!hasQuery ? (
            <div className="p-4 space-y-4 overflow-y-auto">
              {recentQueries.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {isVi ? 'Tìm kiếm gần đây' : 'Recent Searches'}
                    </span>
                    <button
                      type="button"
                      onClick={clearRecent}
                      className="text-[11px] text-slate-500 hover:text-slate-900"
                    >
                      {isVi ? 'Xóa lịch sử' : 'Clear'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentQueries.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          onQueryChange(item);
                          inputRef.current?.focus();
                        }}
                        className="px-2.5 py-1.5 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  {isVi ? 'Tìm kiếm toàn sàn phổ biến (hỗ trợ gõ không dấu)' : 'Popular Global Searches'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        onQueryChange(term);
                        saveRecent(term);
                        inputRef.current?.focus();
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 hover:border-[#C2410C] hover:text-[#C2410C] rounded-lg transition-colors whitespace-nowrap"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
                <span>
                  {isVi
                    ? 'Tìm cùng lúc: Sản phẩm sỉ/lẻ · Nhà máy VN · Báo giá RFQ · Gom đơn · Lịch tàu · Hội chợ 1-1'
                    : 'Searches Products · Factories · RFQs · Group-Buy · Vessel Sailings · Online Expo'}
                </span>
              </div>
            </div>
          ) : (
            <>
              {/* Scope Filter Bar */}
              <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex items-center gap-1 overflow-x-auto shrink-0">
                {scopeTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setScope(tab.id)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      scope === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                ))}
              </div>

              {/* Global Results List */}
              <div className="overflow-y-auto divide-y divide-slate-100">
                {visibleHits.length === 0 ? (
                  <div className="p-6 text-center space-y-2">
                    <p className="text-sm font-semibold text-slate-800">
                      {isVi
                        ? `Không tìm thấy kết quả cho "${query.trim()}"`
                        : `No global matches found for "${query.trim()}"`}
                    </p>
                    <p className="text-xs text-slate-500">
                      {isVi
                        ? 'Thử từ khóa khác như "cà phê", "gốm sứ", "gỗ", "may mặc", "CNC", "Cát Lái" hoặc mã HS (0901, 9403...).'
                        : 'Try keywords like "coffee", "ceramics", "wood", "CNC", "Cat Lai", or an HS code.'}
                    </p>
                  </div>
                ) : (
                  visibleHits.map((hit, idx) => {
                    const isActive = idx === activeIndex;
                    const rowClass = `w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                      isActive ? 'bg-orange-50' : 'hover:bg-slate-50'
                    }`;

                    if (hit.kind === 'product') {
                      const p = hit.item;
                      const unitPrice = p.tier1PriceUsd || p.fobPriceMinUsd || p.retailPriceUsd;
                      return (
                        <button
                          key={hit.key}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => executeHit(hit)}
                          className={rowClass}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <SafeImage
                              src={p.imageUrl}
                              alt={p.title}
                              className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200"
                            />
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                {p.title}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {isVi ? 'Sản phẩm' : 'Product'} · {p.supplierName} · {p.supplierProvince} · HS {p.hsCode}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-bold font-mono-num text-[#C2410C]">
                              {formatMoney(unitPrice, currency)}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono-num">
                              MOQ {p.moq} {p.unit}
                            </div>
                          </div>
                        </button>
                      );
                    }

                    if (hit.kind === 'supplier') {
                      const s = hit.item;
                      return (
                        <button
                          key={hit.key}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => executeHit(hit)}
                          className={rowClass}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                              <Building2 className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                {s.companyName}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {isVi ? 'Nhà máy VN' : 'Factory'} · {s.province} · {CATEGORY_LABELS[lang][s.mainCategory]} ·{' '}
                                {s.certifications.slice(0, 2).join(', ')}
                              </div>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      );
                    }

                    if (hit.kind === 'rfq') {
                      const r = hit.item;
                      return (
                        <button
                          key={hit.key}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => executeHit(hit)}
                          className={rowClass}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                {r.title}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {isVi ? 'Yêu cầu báo giá' : 'Buyer RFQ'} · {r.buyerCountry} · {r.destinationPort}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-bold font-mono-num text-slate-900">
                              {formatMoney(r.targetPriceUsd, currency)}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono-num">
                              {r.targetQty} {r.unit}
                            </div>
                          </div>
                        </button>
                      );
                    }

                    if (hit.kind === 'group_buy') {
                      const g = hit.item;
                      return (
                        <button
                          key={hit.key}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => executeHit(hit)}
                          className={rowClass}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0">
                              <Users className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                {g.productTitle}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {isVi ? 'Nhóm gom đơn MOQ' : 'MOQ Group-Buy'} · {g.supplierName} ·{' '}
                                {g.pledgedQty}/{g.targetMoq} {g.unit}
                              </div>
                            </div>
                          </div>
                          <div className="text-xs font-bold font-mono-num text-emerald-700 shrink-0">
                            {formatMoney(g.groupPriceUsd, currency)}
                          </div>
                        </button>
                      );
                    }

                    if (hit.kind === 'vessel') {
                      const v = hit.item;
                      return (
                        <button
                          key={hit.key}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => executeHit(hit)}
                          className={rowClass}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 flex items-center justify-center shrink-0">
                              <Ship className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                {v.originPort} → {v.destPort} ({v.carrier})
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {isVi ? 'Lịch tàu biển' : 'Container Sailing'} · {v.vesselName} · {v.transitDays}{' '}
                                {isVi ? 'ngày' : 'days'} · ETD {v.etd}
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs font-bold font-mono-num text-slate-900">
                              {formatMoney(v.ratesUsd['20GP'], currency)}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono-num">20GP</div>
                          </div>
                        </button>
                      );
                    }

                    const expo = hit.item;
                    return (
                      <button
                        key={hit.key}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeHit(hit)}
                        className={rowClass}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-lg bg-orange-50 border border-orange-200 text-[#C2410C] flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                              {isVi ? expo.titleVi : expo.titleEn}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {isVi ? 'Hội chợ trực tuyến 1-1' : 'Online Trade Expo'} ·{' '}
                              {isVi ? expo.seasonLabelVi : expo.seasonLabelEn}
                            </div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    );
                  })
                )}
              </div>

              {/* Footer Hint */}
              <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
                <span className="inline-flex items-center gap-1">
                  <Package className="w-3 h-3" />
                  {isVi
                    ? `Tìm thấy ${results.totalCount} kết quả trên toàn sàn`
                    : `${results.totalCount} global results found`}
                </span>
                <span className="hidden sm:inline">
                  {isVi ? '↑↓ chọn · Enter mở nhanh · Esc đóng' : '↑↓ navigate · Enter open · Esc close'}
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
