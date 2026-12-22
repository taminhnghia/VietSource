import { useMemo, useState } from 'react';
import { Globe2, ShieldCheck } from 'lucide-react';
import type { CurrencyCode, LangCode, ProductCategory, ProductListing, SupplierStorefront, SupplierType } from '../types';
import { formatMoney } from '../i18n/translations';
import { resolveSupplierType, SUPPLIER_TYPES } from '../lib/supplierTypes';
import { CompanyLogoBadge } from './CompanyLogoBadge';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface ExportCollectionsHubProps {
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
  onSelectSupplier: (id: string) => void;
  onSelectProduct: (p: ProductListing) => void;
}

export const EXPORT_COLLECTIONS: {
  id: string;
  vi: string;
  en: string;
  mappedCategory: ProductCategory | 'all';
  keywords: string[];
  topMarket: string;
}[] = [
  { id: 'coffee', vi: 'Cà phê', en: 'Coffee', mappedCategory: 'agri_coffee', keywords: ['coffee', 'cà phê', 'robusta', 'arabica'], topMarket: 'EU · USA · JP' },
  { id: 'rice', vi: 'Gạo', en: 'Rice', mappedCategory: 'agri_coffee', keywords: ['rice', 'gạo', 'st25', 'jasmine'], topMarket: 'EU · PH · SG' },
  { id: 'cashew', vi: 'Hạt điều', en: 'Cashew', mappedCategory: 'agri_coffee', keywords: ['cashew', 'điều'], topMarket: 'USA · EU · CN' },
  { id: 'pepper', vi: 'Hồ tiêu', en: 'Pepper', mappedCategory: 'agri_coffee', keywords: ['pepper', 'tiêu', 'spice'], topMarket: 'USA · EU · IN' },
  { id: 'seafood', vi: 'Thủy sản', en: 'Seafood', mappedCategory: 'agri_coffee', keywords: ['shrimp', 'tôm', 'fish', 'cá', 'seafood'], topMarket: 'USA · JP · EU' },
  { id: 'processed_food', vi: 'Thực phẩm chế biến', en: 'Processed Foods', mappedCategory: 'agri_coffee', keywords: ['food', 'tea', 'trà', 'cocoa', 'nông sản'], topMarket: 'KR · JP · EU' },
  { id: 'furniture', vi: 'Nội thất gỗ', en: 'Furniture', mappedCategory: 'wood_furniture', keywords: ['wood', 'gỗ', 'furniture', 'bàn', 'ghế'], topMarket: 'USA · EU · JP' },
  { id: 'textiles', vi: 'Dệt may', en: 'Textiles', mappedCategory: 'garment_textile', keywords: ['garment', 'textile', 'may', 'áo', 'cotton'], topMarket: 'USA · EU · KR' },
  { id: 'footwear', vi: 'Da giày', en: 'Footwear', mappedCategory: 'garment_textile', keywords: ['shoe', 'giày', 'sandal', 'footwear', 'leather'], topMarket: 'USA · EU' },
  { id: 'handicrafts', vi: 'Thủ công mỹ nghệ', en: 'Handicrafts', mappedCategory: 'ceramics_craft', keywords: ['ceramic', 'gốm', 'mây', 'tre', 'rattan', 'craft'], topMarket: 'EU · USA · JP' },
  { id: 'electronics', vi: 'Điện tử & PCB', en: 'Electronics', mappedCategory: 'cnc_electronics', keywords: ['pcb', 'electronic', 'điện tử', 'led', 'sensor'], topMarket: 'USA · KR · JP' },
  { id: 'mechanical', vi: 'Cơ khí chính xác', en: 'Mechanical Mfg', mappedCategory: 'cnc_electronics', keywords: ['cnc', 'metal', 'thép', 'nhôm', 'machin'], topMarket: 'JP · DE · USA' },
  { id: 'packaging', vi: 'Bao bì xuất khẩu', en: 'Packaging', mappedCategory: 'packaging_logistics', keywords: ['box', 'carton', 'túi', 'kraft', 'bao bì', 'pack'], topMarket: 'EU · USA · AU' },
  { id: 'consumer', vi: 'Hàng tiêu dùng', en: 'Consumer Goods', mappedCategory: 'all', keywords: ['home', 'gift', 'quà', 'gia dụng'], topMarket: 'Global' },
  { id: 'other', vi: 'Ngành xuất khẩu khác', en: 'Other Exports', mappedCategory: 'all', keywords: [], topMarket: 'Global' },
];

export function ExportCollectionsHub({
  suppliers,
  products,
  lang,
  currency,
  onSelectSupplier,
  onSelectProduct,
}: ExportCollectionsHubProps) {
  const isVi = lang === 'vi';
  const [activeId, setActiveId] = useState<string>('coffee');
  const [provinceFilter, setProvinceFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<SupplierType | 'all'>('all');
  const [certFilter, setCertFilter] = useState<string>('');
  const [maxMoq, setMaxMoq] = useState<number>(0);

  const activeCollection =
    EXPORT_COLLECTIONS.find((c) => c.id === activeId) || EXPORT_COLLECTIONS[0];

  const provinces = useMemo(
    () => Array.from(new Set(suppliers.map((s) => s.province))).sort(),
    [suppliers],
  );

  const matchedSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      if (activeCollection.mappedCategory !== 'all' && s.mainCategory !== activeCollection.mappedCategory) {
        return false;
      }
      if (provinceFilter !== 'all' && s.province !== provinceFilter) return false;
      if (typeFilter !== 'all' && resolveSupplierType(s) !== typeFilter) return false;
      if (certFilter.trim()) {
        const needle = certFilter.trim().toLowerCase();
        if (!s.certifications.some((c) => c.toLowerCase().includes(needle))) return false;
      }
      return true;
    });
  }, [suppliers, activeCollection, provinceFilter, typeFilter, certFilter]);

  const matchedProducts = useMemo(() => {
    const supIds = new Set(matchedSuppliers.map((s) => s.id));
    return products.filter((p) => {
      if (!supIds.has(p.supplierId)) return false;
      if (maxMoq > 0 && p.moq > maxMoq) return false;
      if (activeCollection.keywords.length === 0) return true;
      const hay = `${p.title} ${p.specsSummary}`.toLowerCase();
      return (
        activeCollection.keywords.some((k) => hay.includes(k)) ||
        (activeCollection.mappedCategory !== 'all' && p.category === activeCollection.mappedCategory)
      );
    });
  }, [products, matchedSuppliers, activeCollection, maxMoq]);

  return (
    <section className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] inline-flex items-center gap-2">
                <Globe2 className="w-5 h-5 text-[#1D4ED8]" />
                {isVi ? 'Bộ sưu tập Xuất khẩu Việt Nam (15 ngành)' : 'Vietnam Export Collections (15 Industries)'}
              </h2>
              <DataProvenanceBadge provenance="demo_sample" lang={lang} compact />
            </div>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Khám phá trực tiếp năng lực cung ứng theo 15 nhóm ngành xuất khẩu chủ lực. Lọc theo tỉnh thành, loại hình doanh nghiệp, chứng chỉ và MOQ.'
                : 'Structured landing views for 15 core Vietnamese export sectors. Filter by province, supplier type, certification, and MOQ.'}
            </p>
          </div>
          <span className="text-xs text-slate-500">
            {isVi ? 'Thị trường đích:' : 'Top markets:'} <strong className="text-[#0F294A]">{activeCollection.topMarket}</strong>
          </span>
        </div>

        {/* 15 Industry Switcher */}
        <div className="flex flex-wrap gap-1.5">
          {EXPORT_COLLECTIONS.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => setActiveId(col.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                activeId === col.id
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#93C5FD]'
              }`}
            >
              {isVi ? col.vi : col.en}
            </button>
          ))}
        </div>

        {/* Multi-facet filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 text-xs">
          <select
            value={provinceFilter}
            onChange={(e) => setProvinceFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="all">{isVi ? 'Tất cả tỉnh/thành' : 'All Provinces'}</option>
            {provinces.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as SupplierType | 'all')}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="all">{isVi ? 'Tất cả loại hình NCC' : 'All Supplier Types'}</option>
            {SUPPLIER_TYPES.map((st) => (
              <option key={st.id} value={st.id}>{isVi ? st.labelVi : st.labelEn}</option>
            ))}
          </select>
          <input
            type="text"
            value={certFilter}
            onChange={(e) => setCertFilter(e.target.value)}
            placeholder={isVi ? 'Lọc chứng chỉ (VD: FSC, EUDR)...' : 'Filter cert (e.g. FSC, EUDR)...'}
            className="px-3 py-2 border border-slate-300 rounded-lg"
          />
          <input
            type="number"
            min={0}
            value={maxMoq || ''}
            onChange={(e) => setMaxMoq(Number(e.target.value) || 0)}
            placeholder={isVi ? 'MOQ tối đa' : 'Max MOQ'}
            className="px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      {/* Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-2.5">
          <h3 className="text-sm font-bold text-[#0F294A]">
            {isVi
              ? `Nhà máy phù hợp (${matchedSuppliers.length})`
              : `Matching Suppliers (${matchedSuppliers.length})`}
          </h3>
          {matchedSuppliers.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-5 text-xs text-slate-500">
              {isVi ? 'Chưa có nhà cung cấp khớp bộ lọc này.' : 'No suppliers match these filters.'}
            </div>
          ) : (
            matchedSuppliers.slice(0, 8).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSupplier(s.id)}
                className="w-full text-left bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3 hover:border-[#93C5FD] transition-colors"
              >
                <CompanyLogoBadge supplierId={s.id} companyName={s.companyName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#0F294A] truncate">{s.companyName}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {s.province} · {s.certifications.slice(0, 2).join(' · ') || (isVi ? 'Đang cập nhật' : 'Pending certs')}
                  </div>
                </div>
                {s.status === 'verified' && !s.isDemo && (
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7 space-y-2.5">
          <h3 className="text-sm font-bold text-[#0F294A]">
            {isVi
              ? `Sản phẩm tiêu biểu (${matchedProducts.length})`
              : `Featured SKUs (${matchedProducts.length})`}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {matchedProducts.slice(0, 8).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProduct(p)}
                className="text-left bg-white border border-slate-200 rounded-xl p-3 space-y-1 hover:border-[#93C5FD] transition-colors"
              >
                <div className="text-xs font-bold text-[#0F294A] line-clamp-2">{p.title}</div>
                <div className="text-[11px] text-slate-500">
                  {p.supplierName} · MOQ {p.moq.toLocaleString()} {p.unit}
                </div>
                <div className="text-xs font-mono-num font-bold text-[#1D4ED8]">
                  {formatMoney(p.tier1PriceUsd, currency)} / {p.unit}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
