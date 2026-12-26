import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Banknote,
  Bookmark,
  BookmarkPlus,
  Box,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  Container,
  Eye,
  FileCheck2,
  FileSignature,
  PackageCheck,
  Palette,
  Plane,
  QrCode,
  Radar,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Truck,
  X,
} from 'lucide-react';
import { CurrencyCode, LangCode, ProductCategory, ProductListing, SupplierStorefront } from '../types';
import { CATEGORY_LABELS, Dictionary, formatMoney } from '../i18n/translations';
import { HERO_IMAGE } from '../data/seedCatalog';
import { SafeImage } from './SafeImage';
import { CompanyLogoBadge } from './CompanyLogoBadge';
import {
  filterAndPaginateProducts,
  loadSavedSearches,
  removeSavedSearch,
  saveSearchQuery,
  type ProductFilterCriteria,
} from '../lib/marketplaceFilters';

interface B2BMarketplaceViewProps {
  products: ProductListing[];
  suppliers?: SupplierStorefront[];
  lang: LangCode;
  currency: CurrencyCode;
  t: Dictionary;
  searchQuery: string;
  selectedCategory: ProductCategory | 'all';
  onCategoryChange: (cat: ProductCategory | 'all') => void;
  oemOnly: boolean;
  onToggleOem: () => void;
  compareIds: string[];
  onToggleCompare: (product: ProductListing) => void;
  onSelectProduct: (product: ProductListing) => void;
  onQuickView?: (product: ProductListing) => void;
  onAddToSampleBasket?: (product: ProductListing) => void;
  onOpenRfq: () => void;
  onOpenWorkspace: () => void;
  onViewSupplier: (supplierId: string) => void;
  onOpenLcl?: () => void;
  onOpenPassport?: () => void;
  onOpenBonded?: () => void;
  onOpenOemStudio?: () => void;
  onOpenHsRadar?: () => void;
  onOpenFactoring?: () => void;
  onOpenContainer3d?: () => void;
  onOpenCompliance?: () => void;
  onOpenBlanketPo?: () => void;
  onOpenFreight?: () => void;
  onOpenMarketPulse?: () => void;
  onOpenLandedCost?: () => void;
  onOpenExportDocs?: () => void;
  onOpenFactoryMatrix?: () => void;
  onSaveToSourcingBoard?: (product: ProductListing) => void;
}

const CATEGORIES: ProductCategory[] = [
  'agri_coffee',
  'wood_furniture',
  'garment_textile',
  'cnc_electronics',
  'ceramics_craft',
  'packaging_logistics',
];

export function B2BMarketplaceView({
  products,
  suppliers = [],
  lang,
  currency,
  t,
  searchQuery,
  selectedCategory,
  onCategoryChange,
  oemOnly,
  onToggleOem,
  compareIds,
  onToggleCompare,
  onSelectProduct,
  onQuickView,
  onAddToSampleBasket,
  onOpenRfq,
  onOpenWorkspace,
  onViewSupplier,
  onOpenLcl,
  onOpenPassport,
  onOpenBonded,
  onOpenOemStudio,
  onOpenHsRadar,
  onOpenFactoring,
  onOpenContainer3d,
  onOpenCompliance,
  onOpenBlanketPo,
  onOpenFreight,
  onOpenMarketPulse,
  onOpenLandedCost,
  onOpenExportDocs,
  onOpenFactoryMatrix,
  onSaveToSourcingBoard,
}: B2BMarketplaceViewProps) {
  const isVi = lang === 'vi';
  const PAGE_SIZE = 18;
  const [showFilters, setShowFilters] = useState(false);
  const [provinceFilter, setProvinceFilter] = useState('');
  const [portFilter, setPortFilter] = useState('');
  const [certFilter, setCertFilter] = useState('');
  const [maxMoqFilter, setMaxMoqFilter] = useState('');
  const [minPriceFilter, setMinPriceFilter] = useState('');
  const [maxPriceFilter, setMaxPriceFilter] = useState('');
  const [maxLeadFilter, setMaxLeadFilter] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<NonNullable<ProductFilterCriteria['sortBy']>>('relevance');
  const [page, setPage] = useState(1);
  const [savedSearches, setSavedSearches] = useState<string[]>(() => loadSavedSearches());
  const [activeSavedQuery, setActiveSavedQuery] = useState<string>('');

  const effectiveQuery = activeSavedQuery || searchQuery;

  useEffect(() => {
    setPage(1);
    if (searchQuery.trim()) setActiveSavedQuery('');
  }, [
    selectedCategory,
    oemOnly,
    searchQuery,
    provinceFilter,
    portFilter,
    certFilter,
    maxMoqFilter,
    minPriceFilter,
    maxPriceFilter,
    maxLeadFilter,
    verifiedOnly,
    sortBy,
  ]);

  const b2bProducts = useMemo(
    () => products.filter((p) => p.channel !== 'retail'),
    [products],
  );

  const provinceOptions = useMemo(
    () => Array.from(new Set(b2bProducts.map((p) => p.supplierProvince).filter(Boolean))).sort(),
    [b2bProducts],
  );
  const portOptions = useMemo(
    () => Array.from(new Set(b2bProducts.map((p) => p.fobPort).filter(Boolean))).sort(),
    [b2bProducts],
  );
  const certOptions = useMemo(
    () =>
      Array.from(
        new Set(b2bProducts.flatMap((p) => p.certifications || []).filter(Boolean)),
      )
        .sort()
        .slice(0, 20),
    [b2bProducts],
  );

  const verifiedSupplierIds = useMemo(() => {
    if (!suppliers.length) return undefined;
    return new Set(suppliers.filter((s) => s.status === 'verified').map((s) => s.id));
  }, [suppliers]);

  const parsePositiveNumber = (raw: string): number | undefined => {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };

  const activeFilterCount = [
    provinceFilter,
    portFilter,
    certFilter,
    maxMoqFilter,
    minPriceFilter,
    maxPriceFilter,
    maxLeadFilter,
    verifiedOnly ? '1' : '',
    sortBy !== 'relevance' ? '1' : '',
  ].filter(Boolean).length;

  const paged = useMemo(
    () =>
      filterAndPaginateProducts(
        b2bProducts,
        {
          query: effectiveQuery,
          category: selectedCategory,
          province: provinceFilter || undefined,
          exportPort: portFilter || undefined,
          certification: certFilter || undefined,
          maxMoq: parsePositiveNumber(maxMoqFilter),
          minPriceUsd: parsePositiveNumber(minPriceFilter),
          maxPriceUsd: parsePositiveNumber(maxPriceFilter),
          maxLeadTimeDays: parsePositiveNumber(maxLeadFilter),
          oemOnly,
          verifiedOnly,
          sortBy,
          page,
          pageSize: PAGE_SIZE,
        },
        verifiedSupplierIds,
      ),
    [
      b2bProducts,
      effectiveQuery,
      selectedCategory,
      provinceFilter,
      portFilter,
      certFilter,
      maxMoqFilter,
      minPriceFilter,
      maxPriceFilter,
      maxLeadFilter,
      oemOnly,
      verifiedOnly,
      sortBy,
      page,
      verifiedSupplierIds,
    ],
  );

  const filtered = paged.items;

  const handleResetFilters = () => {
    onCategoryChange('all');
    setProvinceFilter('');
    setPortFilter('');
    setCertFilter('');
    setMaxMoqFilter('');
    setMinPriceFilter('');
    setMaxPriceFilter('');
    setMaxLeadFilter('');
    setVerifiedOnly(false);
    setSortBy('relevance');
    setActiveSavedQuery('');
    setPage(1);
  };

  return (
    <div className="space-y-8 sm:space-y-12">
      {/* Section 1: Bright Editorial Hero Split + Full-Width Proof Strip */}
      <section className="space-y-4 sm:space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-stretch vs-hero-surface border border-[#DCE7F7] rounded-2xl overflow-hidden shadow-[0_12px_36px_rgba(15,41,74,0.06)]">
          <div className="lg:col-span-6 p-5 sm:p-10 flex flex-col justify-between gap-5 sm:gap-8">
            <div className="space-y-3 sm:space-y-4">
              <p className="text-[11px] sm:text-xs font-semibold text-[#1D4ED8] tracking-wide">
                {isVi
                  ? 'Sản xuất tại Việt Nam · Xuất khẩu trực tiếp & Bảo đảm thanh toán'
                  : 'Made in Vietnam · Direct Export Wholesale & Trade Assurance'}
              </p>
              <h1 className="text-2xl sm:text-4xl lg:text-[2.55rem] font-bold tracking-tight text-[#0F294A] leading-[1.15]">
                {t.heroTitle}
              </h1>
              <p className="text-xs sm:text-base text-slate-600 leading-relaxed max-w-xl">
                {t.heroSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onOpenRfq}
                className="flex-1 sm:flex-none min-w-0 px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white vs-btn-royal rounded-xl text-center shadow-xs"
              >
                {t.heroCtaPrimary}
              </button>
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="flex-1 sm:flex-none min-w-0 px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-xl hover:bg-slate-50 hover:border-[#93C5FD] transition-all text-center"
              >
                {t.heroCtaSecondary}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative h-48 sm:h-64 lg:h-auto lg:min-h-[380px] bg-[#E8F1FC]">
            <SafeImage
              priority
              src={HERO_IMAGE}
              alt={isVi ? 'Cảng container xuất khẩu quốc tế Việt Nam' : 'Vietnamese international export container port at golden hour'}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F294A]/80 via-[#0F294A]/35 to-transparent p-4 sm:p-6 text-white">
              <p className="text-[11px] sm:text-xs font-medium text-sky-100">
                {isVi
                  ? 'Tuyến xuất khẩu: Cảng Cát Lái · Hải Phòng · Cái Mép · Đà Nẵng'
                  : 'Cat Lai (HCMC) · Hai Phong · Cai Mep · Da Nang Export Corridors'}
              </p>
            </div>
          </div>
        </div>

        {/* Full-width 4-Column Quantitative Proof Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200/90 rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80 shadow-[0_2px_10px_rgba(15,41,74,0.03)]">
          <div className="p-3.5 sm:p-5">
            <div className="text-lg sm:text-2xl font-bold font-mono-num text-[#0F294A]">100%</div>
            <div className="mt-0.5 text-[11px] sm:text-xs text-slate-600">
              {isVi
                ? 'Ký quỹ trung gian giải ngân sau kiểm định'
                : 'Milestone Escrow release after buyer QC'}
            </div>
          </div>
          <div className="p-3.5 sm:p-5 border-l border-slate-200/80 lg:border-l-0">
            <div className="text-lg sm:text-2xl font-bold font-mono-num text-[#0F294A]">4–25 {t.daysUnit}</div>
            <div className="mt-0.5 text-[11px] sm:text-xs text-slate-600">
              {isVi
                ? 'Thời gian giao hàng tại cảng từ xưởng VN'
                : 'Direct factory FOB lead time across Vietnam'}
            </div>
          </div>
          <div className="p-3.5 sm:p-5">
            <div className="text-lg sm:text-2xl font-bold font-mono-num text-[#1D4ED8]">ISO · CBAM</div>
            <div className="mt-0.5 text-[11px] sm:text-xs text-slate-600">
              {isVi
                ? 'Hộ chiếu số QR & chứng chỉ xuất khẩu EU/Mỹ'
                : 'QR Digital Passports & audited export certs'}
            </div>
          </div>
          <div className="p-3.5 sm:p-5 border-l border-slate-200/80 lg:border-l-0">
            <div className="text-lg sm:text-2xl font-bold font-mono-num text-[#0284C7]">
              {isVi ? 'Sỉ + Kho 48h' : 'B2B + 48h Hub'}
            </div>
            <div className="mt-0.5 text-[11px] sm:text-xs text-slate-600">
              {isVi
                ? 'Liên thông ghép container LCL & kho ngoại quan 48h'
                : 'LCL consolidation & 48h overseas bonded stock'}
            </div>
          </div>
        </div>

        {/* 3-Card Bright Export Infrastructure Shortcuts */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onOpenLcl}
            className="text-left bg-white border border-slate-200 rounded-2xl p-4 flex items-start justify-between gap-3 vs-card-luxury shadow-[0_2px_10px_rgba(15,41,74,0.03)] group"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
                <Container className="w-4 h-4" />
                {isVi ? 'Ghép Container LCL Tự động' : 'Automated LCL Pooling'}
              </div>
              <div className="text-sm font-bold text-[#0F294A] group-hover:text-[#1D4ED8] transition-colors">
                {isVi ? 'Chia đều cước biển · Tiết kiệm 25%–42%' : 'Split Ocean Freight · Save 25%–42%'}
              </div>
              <p className="text-xs text-slate-600">
                {isVi ? 'Gom đơn lẻ đi Rotterdam, Los Angeles, Tokyo' : 'Consolidate partial cargo to EU, US & Japan'}
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-1" />
          </button>

          <button
            type="button"
            onClick={onOpenPassport}
            className="text-left bg-white border border-slate-200 rounded-2xl p-4 flex items-start justify-between gap-3 vs-card-luxury shadow-[0_2px_10px_rgba(15,41,74,0.03)] group"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
                <QrCode className="w-4 h-4" />
                {isVi ? 'Hộ chiếu số QR · CBAM / EUDR' : 'QR Digital Passport · CBAM'}
              </div>
              <div className="text-sm font-bold text-[#0F294A] group-hover:text-[#1D4ED8] transition-colors">
                {isVi ? 'Truy xuất nguồn gốc & Phát thải EU' : 'Origin GPS & Green Carbon Compliance'}
              </div>
              <p className="text-xs text-slate-600">
                {isVi ? 'Cấp tem QR dán thùng chuẩn hải quan Châu Âu' : 'Printable export carton QR labels with QC'}
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-1" />
          </button>

          <button
            type="button"
            onClick={onOpenBonded}
            className="text-left bg-white border border-slate-200 rounded-2xl p-4 flex items-start justify-between gap-3 vs-card-luxury shadow-[0_2px_10px_rgba(15,41,74,0.03)] group"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#0284C7] inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4" />
                {isVi ? 'Kho Ngoại quan Giao nhanh 48h' : 'Overseas Bonded Hub 48h'}
              </div>
              <div className="text-sm font-bold text-[#0F294A] group-hover:text-[#1D4ED8] transition-colors">
                {isVi ? 'Hàng Việt sẵn kho Mỹ · EU · Nhật · Hàn' : 'Customs-Cleared Stock in US · EU · JP · KR'}
              </div>
              <p className="text-xs text-slate-600">
                {isVi ? 'Đặt giao nội địa 24–48 giờ, không chờ tàu biển' : '24–48h local dispatch with zero ocean wait'}
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-1" />
          </button>

          <button
            type="button"
            onClick={onOpenOemStudio}
            className="text-left bg-white border border-slate-200 rounded-2xl p-4 flex items-start justify-between gap-3 vs-card-luxury shadow-[0_2px_10px_rgba(15,41,74,0.03)] group"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
                <Palette className="w-4 h-4" />
                {isVi ? 'Phòng Thử Mẫu OEM 3D' : 'OEM 3D Mockup Studio'}
              </div>
              <div className="text-sm font-bold text-[#0F294A] group-hover:text-[#1D4ED8] transition-colors">
                {isVi ? 'In logo lên bao bì & xuất file PNG 1200px' : 'Live 3D Packaging Logo Proof & PNG Export'}
              </div>
              <p className="text-xs text-slate-600">
                {isVi ? 'Thử túi cà phê, hộp thiếc, carton & gửi xưởng 1 chạm' : 'Customize coffee bags, tins, cartons & send OEM RFQ'}
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-1" />
          </button>

          <button
            type="button"
            onClick={onOpenHsRadar}
            className="text-left bg-white border border-slate-200 rounded-2xl p-4 flex items-start justify-between gap-3 vs-card-luxury shadow-[0_2px_10px_rgba(15,41,74,0.03)] group"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
                <Radar className="w-4 h-4" />
                {isVi ? 'Radar Thuế HS & Hạn ngạch FTA' : 'HS Tariff & Quota Radar'}
              </div>
              <div className="text-sm font-bold text-[#0F294A] group-hover:text-[#1D4ED8] transition-colors">
                {isVi ? 'So sánh thuế EVFTA · CPTPP · Cảnh báo EUDR' : 'Compare MFN vs FTA Savings & Compliance Alerts'}
              </div>
              <p className="text-xs text-slate-600">
                {isVi ? 'Tính tiền thuế tiết kiệm & tạo Báo giá kèm mã HS' : 'Calculate duty savings & launch RFQ with HS specs'}
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-1" />
          </button>

          <button
            type="button"
            onClick={onOpenFactoring}
            className="text-left bg-white border border-slate-200 rounded-2xl p-4 flex items-start justify-between gap-3 vs-card-luxury shadow-[0_2px_10px_rgba(15,41,74,0.03)] group"
          >
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#0284C7] inline-flex items-center gap-1.5">
                <Banknote className="w-4 h-4" />
                {isVi ? 'Chiết khấu Hóa đơn Xuất khẩu 80%' : 'Export Invoice Factoring (80%)'}
              </div>
              <div className="text-sm font-bold text-[#0F294A] group-hover:text-[#1D4ED8] transition-colors">
                {isVi ? 'Ứng vốn trong 24h theo đơn ký quỹ & B/L' : 'Instant 24h Working Capital Post-QC & B/L'}
              </div>
              <p className="text-xs text-slate-600">
                {isVi ? 'Phí minh bạch 1.2%/30 ngày · Không cần thế chấp' : 'Flat 1.2%/30d fee backed by Escrow orders'}
              </p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-1" />
          </button>
        </div>

        {/* 4-Column Enterprise Trade Operations Quick Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenContainer3d}
            className="text-left bg-[#F8FBFF] hover:bg-white border border-[#DCE7F7] hover:border-[#93C5FD] rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F294A] group-hover:text-[#1D4ED8] inline-flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span className="truncate">{isVi ? 'Xếp Container 3D & Pallet' : '3D Container Optimizer'}</span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {isVi ? 'Tính 20DC · 40DC · 40HC theo thùng' : 'Auto-fit cartons for 20/40/40HC'}
              </p>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenBlanketPo}
            className="text-left bg-[#F8FBFF] hover:bg-white border border-[#DCE7F7] hover:border-[#93C5FD] rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F294A] group-hover:text-[#1D4ED8] inline-flex items-center gap-1.5">
                <FileSignature className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span className="truncate">{isVi ? 'Hợp đồng Khung 6–12 Tháng' : 'Blanket PO Contracts'}</span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {isVi ? 'Khóa giá FOB & giao định kỳ từng đợt' : 'Lock FOB rate & release monthly lots'}
              </p>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenCompliance}
            className="text-left bg-[#F8FBFF] hover:bg-white border border-[#DCE7F7] hover:border-[#93C5FD] rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F294A] group-hover:text-[#1D4ED8] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                <span className="truncate">{isVi ? 'Kho Chứng chỉ & Cảnh báo Hạn' : 'Compliance Cert Vault'}</span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {isVi ? 'ISO · FSC · BRCGS · OEKO-TEX · FDA' : 'Track ISO, FSC, BRCGS & renewals'}
              </p>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenFreight}
            className="text-left bg-[#F8FBFF] hover:bg-white border border-[#DCE7F7] hover:border-[#93C5FD] rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F294A] group-hover:text-[#1D4ED8] inline-flex items-center gap-1.5">
                <Plane className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                <span className="truncate">{isVi ? 'Cước Biển/Sắt/Bay & BH 110%' : 'Multimodal Freight & CIF'}</span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {isVi ? 'So sánh 4 phương thức & phí bảo hiểm' : 'Sea · Rail · Sea-Air · Air + 110% CIF'}
              </p>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0" />
          </button>
        </div>

        {/* 4-Column Market Intelligence & Docs Suite */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMarketPulse}
            className="text-left bg-white hover:bg-[#F8FBFF] border border-slate-200 hover:border-emerald-300 rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F294A] group-hover:text-emerald-700 inline-flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{isVi ? 'Bản tin Giá & Mùa vụ VN' : 'Market Pulse & Seasons'}</span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {isVi ? 'Chỉ số cà phê, điều, gạo, cước 40HC' : 'Weekly FOB index & harvest map'}
              </p>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenLandedCost}
            className="text-left bg-white hover:bg-[#F8FBFF] border border-slate-200 hover:border-[#93C5FD] rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F294A] group-hover:text-[#1D4ED8] inline-flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span className="truncate">{isVi ? 'Tính Giá vốn Về kho & Lãi' : 'Landed Cost & Margin'}</span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {isVi ? 'FOB + Cước + BH + Thuế FTA' : 'Exact unit cost & net profit %'}
              </p>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenExportDocs}
            className="text-left bg-white hover:bg-[#F8FBFF] border border-slate-200 hover:border-[#93C5FD] rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F294A] group-hover:text-[#1D4ED8] inline-flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                <span className="truncate">{isVi ? 'Tạo Bộ Chứng từ XNK PDF' : 'Export Docs Generator'}</span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {isVi ? 'Hợp đồng · Hóa đơn · Đóng gói · C/O' : 'Contract · Invoice · Packing · C/O'}
              </p>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onOpenFactoryMatrix}
            className="text-left bg-white hover:bg-[#F8FBFF] border border-slate-200 hover:border-[#93C5FD] rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all group"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F294A] group-hover:text-[#1D4ED8] inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span className="truncate">{isVi ? 'So sánh 2–4 Nhà máy VN' : 'Factory Audit Matrix'}</span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {isVi ? 'Khoảng cách cảng · OTD · Chứng chỉ' : 'Port km · OTD · Certs side-by-side'}
              </p>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0" />
          </button>
        </div>
      </section>

      {/* Section 2: Category Filters & Featured Vietnam Export Wholesale Catalog */}
      <section className="space-y-4 sm:space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 min-w-0 max-w-full flex-1">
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

          <div className="flex flex-wrap items-center gap-1.5 self-start md:self-auto shrink-0">
            <button
              type="button"
              onClick={onToggleOem}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                oemOnly
                  ? 'bg-orange-50 border-[#C2410C] text-[#C2410C]'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t.oemOnly}
            </button>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                showFilters || activeFilterCount > 0
                  ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {isVi ? 'Bộ lọc' : 'Filters'}
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  {isVi ? 'Tỉnh / Thành' : 'Province'}
                </span>
                <select
                  aria-label={isVi ? 'Lọc theo tỉnh thành' : 'Filter by province'}
                  value={provinceFilter}
                  onChange={(e) => setProvinceFilter(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value="">{isVi ? 'Tất cả tỉnh' : 'All provinces'}</option>
                  {provinceOptions.map((prov) => (
                    <option key={prov} value={prov}>{prov}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  {isVi ? 'Cảng xuất FOB' : 'Export Port'}
                </span>
                <select
                  aria-label={isVi ? 'Lọc theo cảng xuất' : 'Filter by export port'}
                  value={portFilter}
                  onChange={(e) => setPortFilter(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value="">{isVi ? 'Tất cả cảng' : 'All ports'}</option>
                  {portOptions.map((port) => (
                    <option key={port} value={port}>{port}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  {isVi ? 'Chứng chỉ' : 'Certification'}
                </span>
                <select
                  aria-label={isVi ? 'Lọc theo chứng chỉ' : 'Filter by certification'}
                  value={certFilter}
                  onChange={(e) => setCertFilter(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value="">{isVi ? 'Tất cả chứng chỉ' : 'All certifications'}</option>
                  {certOptions.map((cert) => (
                    <option key={cert} value={cert}>{cert}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  {isVi ? 'Sắp xếp' : 'Sort by'}
                </span>
                <select
                  aria-label={isVi ? 'Sắp xếp sản phẩm' : 'Sort products'}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as NonNullable<ProductFilterCriteria['sortBy']>)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                >
                  <option value="relevance">{isVi ? 'Phù hợp nhất' : 'Relevance'}</option>
                  <option value="price_asc">{isVi ? 'Giá tăng dần' : 'Price: Low to High'}</option>
                  <option value="price_desc">{isVi ? 'Giá giảm dần' : 'Price: High to Low'}</option>
                  <option value="moq_asc">{isVi ? 'MOQ thấp nhất' : 'Lowest MOQ'}</option>
                  <option value="lead_time_asc">{isVi ? 'Giao nhanh nhất' : 'Fastest Lead Time'}</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  {isVi ? 'MOQ tối đa' : 'Max MOQ'}
                </span>
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder={isVi ? 'VD: 500' : 'e.g. 500'}
                  value={maxMoqFilter}
                  onChange={(e) => setMaxMoqFilter(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  {isVi ? 'Giá min (USD)' : 'Min Price (USD)'}
                </span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  placeholder="0"
                  value={minPriceFilter}
                  onChange={(e) => setMinPriceFilter(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  {isVi ? 'Giá max (USD)' : 'Max Price (USD)'}
                </span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  placeholder="1000"
                  value={maxPriceFilter}
                  onChange={(e) => setMaxPriceFilter(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">
                  {isVi ? 'Giao tối đa (ngày)' : 'Max Lead Time (days)'}
                </span>
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  placeholder="30"
                  value={maxLeadFilter}
                  onChange={(e) => setMaxLeadFilter(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedOnly}
                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                    className="rounded border-slate-300 text-[#1D4ED8]"
                  />
                  {isVi ? 'Chỉ nhà cung cấp đã xác minh' : 'Verified suppliers only'}
                </label>
                {effectiveQuery.trim().length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setSavedSearches(saveSearchQuery(effectiveQuery))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-[#0F294A]"
                  >
                    <Bookmark className="w-3 h-3" />
                    {isVi ? 'Lưu tìm kiếm' : 'Save Search'}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-rose-700 hover:underline"
              >
                {isVi ? 'Xóa toàn bộ bộ lọc' : 'Reset all filters'}
              </button>
            </div>

            {savedSearches.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500">
                  {isVi ? 'Tìm kiếm đã lưu:' : 'Saved searches:'}
                </span>
                {savedSearches.map((q) => (
                  <span
                    key={q}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] ${
                      activeSavedQuery === q
                        ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSavedQuery(activeSavedQuery === q ? '' : q);
                        setPage(1);
                      }}
                      className="font-medium hover:underline"
                    >
                      {q}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove saved search ${q}`}
                      onClick={() => {
                        setSavedSearches(removeSavedSearch(q));
                        if (activeSavedQuery === q) setActiveSavedQuery('');
                      }}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {paged.total === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900">
              {isVi
                ? 'Không tìm thấy sản phẩm phù hợp với bộ lọc.'
                : 'No export products match your current filter.'}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              {isVi ? 'Đặt lại bộ lọc' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                {isVi
                  ? `Trang ${paged.page}/${paged.totalPages} · ${filtered.length} / ${paged.total} sản phẩm xuất khẩu trực tiếp`
                  : `Page ${paged.page} of ${paged.totalPages} · Showing ${filtered.length} of ${paged.total} export wholesale products`}
              </span>
              {activeSavedQuery && (
                <button
                  type="button"
                  onClick={() => setActiveSavedQuery('')}
                  className="font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  {isVi ? `Bỏ lọc "${activeSavedQuery}"` : `Clear "${activeSavedQuery}"`}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {filtered.map((product) => {
              const isCompared = compareIds.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col vs-card-luxury"
                >
                  <div className="aspect-[16/10] sm:aspect-[4/3] w-full bg-slate-100 overflow-hidden relative">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="w-full h-full text-left block"
                    >
                      <SafeImage
                        src={product.imageUrl}
                        alt={product.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                      />
                    </button>
                    {onQuickView && (
                      <button
                        type="button"
                        onClick={() => onQuickView(product)}
                        className="absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-[#1D4ED8] text-[#0F294A] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow-md border border-slate-200/80 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {isVi ? 'Xem nhanh' : 'Quick View'}
                      </button>
                    )}
                    {product.sampleAvailable && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#0F294A]/85 text-white text-[10px] font-semibold backdrop-blur-xs">
                        {isVi ? 'Hoàn 100% phí mẫu' : 'Sample Credit'}
                      </span>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 sm:gap-4">
                    <div className="space-y-1.5">
                      <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                        {CATEGORY_LABELS[lang][product.category]} · {product.supplierProvince}
                      </p>
                      <h3 className="text-sm sm:text-base font-semibold text-[#0F294A] leading-snug line-clamp-2">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left hover:text-[#1D4ED8] transition-colors"
                        >
                          {product.title}
                        </button>
                      </h3>
                      <p className="text-[11px] sm:text-xs text-slate-500 truncate">
                        {product.certifications.slice(0, 3).join(' · ')}
                        {product.oemAvailable ? (isVi ? ' · Nhận gia công' : ' · OEM/ODM') : ''}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-2.5 border-t border-slate-100">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <div className="text-[10px] sm:text-[11px] text-slate-500">{t.fobLabel}</div>
                          <div className="text-sm sm:text-base font-bold font-mono-num text-[#1D4ED8]">
                            {formatMoney(product.fobPriceMinUsd, currency)} –{' '}
                            {formatMoney(product.fobPriceMaxUsd, currency)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] sm:text-[11px] text-slate-500">{t.moqLabel}</div>
                          <div className="text-xs font-semibold font-mono-num text-[#0F294A]">
                            {product.moq} {product.unit}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                        <button
                          type="button"
                          onClick={() => onViewSupplier(product.supplierId)}
                          className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-[#1D4ED8] min-w-0 max-w-[74%] text-left"
                        >
                          <CompanyLogoBadge
                            supplierId={product.supplierId}
                            companyName={product.supplierName}
                            size="xs"
                          />
                          <span className="truncate">{product.supplierName}</span>
                        </button>
                        <span className="font-mono-num text-slate-500 shrink-0">
                          {product.leadTimeDays} {t.daysUnit}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold text-white vs-btn-royal rounded-lg transition-colors whitespace-nowrap"
                        >
                          {t.viewDetails}
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                        {onAddToSampleBasket && product.sampleAvailable && (
                          <button
                            type="button"
                            onClick={() => onAddToSampleBasket(product)}
                            title={isVi ? 'Đặt hàng mẫu 1 chạm (Hoàn tiền khi chốt đơn sỉ)' : '1-Click Sample Order'}
                            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] rounded-lg transition-colors whitespace-nowrap"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span className="hidden xl:inline">{isVi ? 'Mẫu' : 'Sample'}</span>
                          </button>
                        )}
                        {onSaveToSourcingBoard && (
                          <button
                            type="button"
                            onClick={() => onSaveToSourcingBoard(product)}
                            title={isVi ? 'Lưu vào Bảng Tuyển chọn Nguồn hàng' : 'Save to Sourcing Board'}
                            className="inline-flex items-center justify-center p-2 text-slate-600 bg-white border border-slate-200 hover:border-[#1D4ED8] hover:text-[#1D4ED8] rounded-lg transition-colors shrink-0"
                          >
                            <BookmarkPlus className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleCompare(product)}
                          className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                            isCompared
                              ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {isCompared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
                          {isCompared ? t.comparedBtn : t.compareBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
            </div>

            {paged.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={paged.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  {isVi ? 'Trang trước' : 'Previous'}
                </button>
                <span className="text-xs font-semibold font-mono-num text-slate-700 px-2">
                  {paged.page} / {paged.totalPages}
                </span>
                <button
                  type="button"
                  disabled={paged.page >= paged.totalPages}
                  onClick={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white vs-btn-royal rounded-xl shadow-xs disabled:opacity-40"
                >
                  {isVi ? 'Trang sau' : 'Next'}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Section 3: Escrow Trade Assurance Architecture */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              {isVi ? 'Kho Ký Quỹ Bảo Đảm VietSource' : 'VietSource Escrow Vault'}
            </div>
            <h2 className="text-lg sm:text-2xl font-bold text-slate-900">{t.escrowVaultTitle}</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.escrowVaultDesc}</p>
          </div>
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap self-start md:self-auto"
          >
            {isVi ? 'Mở sổ theo dõi ký quỹ' : 'Open Escrow Ledger'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-4 border-t border-slate-200">
          {[
            {
              step: '01. Vault Deposit',
              viTitle: '01. Nạp tiền vào Kho Ký Quỹ',
              desc: isVi
                ? 'Người mua khóa tiền đơn hàng vào tài khoản trung gian an toàn thay vì chuyển trực tiếp.'
                : 'Buyer deposits order funds into the protected Escrow Vault instead of wiring upfront.',
            },
            {
              step: '02. Audited Production',
              viTitle: '02. Sản xuất & Kiểm định chất lượng',
              desc: isVi
                ? 'Nhà máy Việt Nam cập nhật tiến độ sản xuất và phối hợp kiểm định độc lập trước khi đóng hàng.'
                : 'Vietnamese factory confirms manufacturing milestones and pre-shipment QC.',
            },
            {
              step: '03. Bill of Lading',
              viTitle: '03. Giao hàng & Xuất vận đơn',
              desc: isVi
                ? 'Cập nhật mã vận đơn đường biển / hàng không từ cảng Cát Lái, Hải Phòng cùng bộ chứng từ C/O.'
                : 'Supplier submits verified Bill of Lading or air express tracking from Vietnam ports.',
            },
            {
              step: '04. Confirmed Release',
              viTitle: '04. Nghiệm thu & Giải ngân',
              desc: isVi
                ? 'Người mua xác nhận đạt chất lượng để giải ngân hoặc mở khiếu nại có Ban quản trị phân xử.'
                : 'Buyer approves delivery to release funds, or opens a dispute moderated by Platform Admin.',
            },
          ].map((item) => (
            <div key={item.step} className="space-y-1">
              <h3 className="text-sm font-semibold text-slate-900">
                {isVi ? item.viTitle : item.step}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
