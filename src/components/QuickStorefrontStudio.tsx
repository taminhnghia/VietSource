import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  LayoutTemplate,
  Palette,
  Rocket,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  CurrencyCode,
  LangCode,
  ProductCategory,
  ProductChannel,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { PRODUCT_IMAGES } from '../data/seedCatalog';
import {
  bulkCreateProductListings,
  registerSupplierStorefront,
  updateSupplierDecoration,
} from '../services/tradeService';
import { SafeImage } from './SafeImage';
import { useAuth } from '../context/AuthContext';

interface QuickStorefrontStudioProps {
  mySuppliers: SupplierStorefront[];
  lang: LangCode;
  currency: CurrencyCode;
  isAdmin: boolean;
  onSuccess: (message: string) => Promise<void>;
}

type StudioMode = 'quick_create' | 'decorate' | 'bulk_upload';

interface ParsedProductRow {
  title: string;
  category: ProductCategory;
  channel: ProductChannel;
  moq: number;
  unit: string;
  tier1PriceUsd: number;
  retailPriceUsd: number;
  stockQty: number;
  leadTimeDays: number;
  fobPort: string;
  hsCode: string;
  specsSummary: string;
}

export const STOREFRONT_THEMES: Record<
  NonNullable<SupplierStorefront['themePreset']>,
  {
    labelVi: string;
    labelEn: string;
    bgClass: string;
    textClass: string;
    accentClass: string;
    swatch: string;
  }
> = {
  navy_export: {
    labelVi: 'Xanh Hải Quân Xuất Khẩu',
    labelEn: 'Export Navy Slate',
    bgClass: 'bg-slate-900',
    textClass: 'text-white',
    accentClass: 'text-amber-400',
    swatch: '#0F172A',
  },
  terracotta_craft: {
    labelVi: 'Cam Đất Thủ Công',
    labelEn: 'Artisan Terracotta',
    bgClass: 'bg-[#7C2D12]',
    textClass: 'text-white',
    accentClass: 'text-amber-200',
    swatch: '#9A3412',
  },
  forest_eco: {
    labelVi: 'Xanh Rừng Bền Vững',
    labelEn: 'Sustainable Forest',
    bgClass: 'bg-emerald-950',
    textClass: 'text-white',
    accentClass: 'text-emerald-300',
    swatch: '#064E3B',
  },
  graphite_cnc: {
    labelVi: 'Than Chì Công Nghiệp',
    labelEn: 'Industrial Graphite',
    bgClass: 'bg-zinc-900',
    textClass: 'text-white',
    accentClass: 'text-sky-300',
    swatch: '#18181B',
  },
  crimson_heritage: {
    labelVi: 'Đỏ Son Di Sản',
    labelEn: 'Heritage Crimson',
    bgClass: 'bg-[#7F1D1D]',
    textClass: 'text-white',
    accentClass: 'text-amber-200',
    swatch: '#7F1D1D',
  },
};

const QUICK_BLUEPRINTS: {
  id: string;
  category: ProductCategory;
  labelVi: string;
  labelEn: string;
  defaultNameVi: string;
  province: string;
  zone: string;
  ports: string[];
  certs: string[];
  workforce: string;
  exportUsd: string;
  descVi: string;
  theme: NonNullable<SupplierStorefront['themePreset']>;
}[] = [
  {
    id: 'bp_coffee',
    category: 'agri_coffee',
    labelVi: 'Xưởng Cà phê & Nông sản',
    labelEn: 'Coffee & Agro Export',
    defaultNameVi: 'Nhà máy Nông sản & Cà phê Đặc sản Tây Nguyên',
    province: 'Đắk Lắk',
    zone: 'KCN Hòa Phú, Buôn Ma Thuột',
    ports: ['Cảng Cát Lái (TP.HCM)', 'Cảng Cái Mép'],
    certs: ['HACCP', 'ISO 22000', 'UTZ / Rainforest', 'C/O EVFTA'],
    workforce: '120–250 nhân sự',
    exportUsd: '$6M – $12M',
    descVi: 'Chuyên chế biến sâu, rang xay xuất khẩu Arabica, Fine Robusta và nông sản sấy đạt chuẩn Châu Âu & Nhật Bản.',
    theme: 'forest_eco',
  },
  {
    id: 'bp_wood',
    category: 'wood_furniture',
    labelVi: 'Xưởng Nội thất Gỗ FSC',
    labelEn: 'FSC Wood Furniture',
    defaultNameVi: 'Xưởng Sản xuất Nội thất Gỗ Xuất khẩu Bình Dương',
    province: 'Bình Dương',
    zone: 'KCN VSIP II, Thủ Dầu Một',
    ports: ['Cảng Cái Mép', 'Cảng Cát Lái (TP.HCM)'],
    certs: ['FSC Chain-of-Custody', 'BSCI', 'ISO 9001'],
    workforce: '250–500 nhân sự',
    exportUsd: '$10M – $25M',
    descVi: 'Thiết kế và gia công bàn ghế gỗ keo, sồi, óc chó đóng phẳng xuất khẩu trực tiếp đi Mỹ và Châu Âu.',
    theme: 'terracotta_craft',
  },
  {
    id: 'bp_garment',
    category: 'garment_textile',
    labelVi: 'Nhà máy Dệt may OEM',
    labelEn: 'OEM Garment Mill',
    defaultNameVi: 'Công ty May Xuất khẩu Sinh thái Sài Gòn',
    province: 'TP. Hồ Chí Minh',
    zone: 'KCN Tân Tạo, Bình Tân',
    ports: ['Cảng Cát Lái (TP.HCM)', 'Sân bay Tân Sơn Nhất'],
    certs: ['OEKO-TEX 100', 'BSCI', 'WRAP', 'GOTS'],
    workforce: '300–600 nhân sự',
    exportUsd: '$12M – $20M',
    descVi: 'Nhận may gia công FOB/ODM số lượng linh hoạt bằng vải lanh, sợi tre và cotton hữu cơ.',
    theme: 'navy_export',
  },
  {
    id: 'bp_cnc',
    category: 'cnc_electronics',
    labelVi: 'Xưởng Cơ khí CNC & Điện tử',
    labelEn: 'CNC & Electronics',
    defaultNameVi: 'Nhà máy Cơ khí Chính xác CNC Bắc Ninh',
    province: 'Bắc Ninh',
    zone: 'KCN Yên Phong, Bắc Ninh',
    ports: ['Cảng Hải Phòng (Lạch Huyện)', 'Sân bay Nội Bài'],
    certs: ['ISO 9001:2015', 'IATF 16949', 'RoHS'],
    workforce: '150–350 nhân sự',
    exportUsd: '$8M – $18M',
    descVi: 'Gia công phay tiện CNC 5 trục dung sai ±0,005mm cho linh kiện ô tô, thiết bị y tế và tự động hóa.',
    theme: 'graphite_cnc',
  },
  {
    id: 'bp_ceramic',
    category: 'ceramics_craft',
    labelVi: 'Làng nghề Gốm & Thủ công',
    labelEn: 'Ceramics & Craft',
    defaultNameVi: 'Xưởng Gốm Mỹ nghệ Xuất khẩu Bát Tràng',
    province: 'Hà Nội',
    zone: 'Cụm CN Làng nghề Bát Tràng',
    ports: ['Cảng Hải Phòng (Lạch Huyện)'],
    certs: ['FDA Food Safe', 'LFGB (EU)', 'ISO 9001'],
    workforce: '80–150 nghệ nhân',
    exportUsd: '$3M – $7M',
    descVi: 'Sản xuất bộ bàn ăn gốm men mộc, bình hoa thủ công không chì đạt chuẩn nhà hàng khách sạn cao cấp.',
    theme: 'crimson_heritage',
  },
];

const COVER_PRESETS = [
  { labelVi: 'Nông sản & Cà phê', url: PRODUCT_IMAGES.coffee },
  { labelVi: 'Nội thất Gỗ', url: PRODUCT_IMAGES.furniture },
  { labelVi: 'Dệt may Thời trang', url: PRODUCT_IMAGES.garment },
  { labelVi: 'Cơ khí CNC', url: PRODUCT_IMAGES.cnc },
  { labelVi: 'Gốm sứ Thủ công', url: PRODUCT_IMAGES.ceramic },
];

const SAMPLE_CSV_TEMPLATE = `Ten_San_Pham,Nganh_Hang,Kenh_Ban,MOQ,Don_Vi,Gia_Si_USD,Gia_Le_USD,Ton_Kho,Ngay_San_Xuat,Cang_Xuat,Ma_HS,Mo_Ta_Ky_Thuat
Ca phe Arabica Cau Dat Rang Moc 1kg,agri_coffee,both,100,kg,11.5,19.9,5000,10,Cang Cat Lai,0901.21.00,Hat sang 18 do am duoi 12% dat chuan HACCP va EVFTA
Hat Dieu Rang Cui Binh Phuoc W240 (Thung 10kg),agri_coffee,both,50,thung,88,125,1200,7,Cang Cai Mep,0801.32.00,Nhan nguyen W240 hut chan khong bao bi xuat khau Chau Au
Ban An Go Keo FSC 6 Cho Dong Phang,wood_furniture,b2b,30,bo,142,260,600,21,Cang Cai Mep,9403.60.90,Go keo xu ly say chong moi mot dat chuan FSC xuat My
Bo Bat Dia Gom Men Moc 12 Mon Bat Trang,ceramics_craft,both,40,bo,24,49,1500,14,Cang Hai Phong,6912.00.00,Nung 1260 do C an toan lo vi song khong chi chuan FDA`;

const VALID_CATEGORIES: ProductCategory[] = [
  'agri_coffee',
  'wood_furniture',
  'garment_textile',
  'cnc_electronics',
  'ceramics_craft',
  'packaging_logistics',
];

function parseBulkText(raw: string, fallbackCategory: ProductCategory): ParsedProductRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const rows: ParsedProductRow[] = [];
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    // Skip header row
    if (idx === 0 && (line.toLowerCase().includes('ten_san_pham') || line.toLowerCase().includes('title'))) {
      continue;
    }
    const delimiter = line.includes('\t') ? '\t' : ',';
    const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    const title = cols[0];
    if (!title || title.length < 2) continue;

    const rawCat = (cols[1] || '') as ProductCategory;
    const category: ProductCategory = VALID_CATEGORIES.includes(rawCat) ? rawCat : fallbackCategory;
    const rawChan = (cols[2] || 'both').toLowerCase();
    const channel: ProductChannel =
      rawChan === 'b2b' || rawChan === 'retail' || rawChan === 'both' ? rawChan : 'both';
    const moq = Math.max(1, Number(cols[3]) || 50);
    const unit = cols[4] || 'sp';
    const tier1PriceUsd = Math.max(0.5, Number(cols[5]) || 12);
    const retailPriceUsd = Math.max(tier1PriceUsd, Number(cols[6]) || Number((tier1PriceUsd * 1.6).toFixed(2)));
    const stockQty = Math.max(10, Number(cols[7]) || 1000);
    const leadTimeDays = Math.max(1, Number(cols[8]) || 14);
    const fobPort = cols[9] || 'Cảng Cát Lái (TP.HCM)';
    const hsCode = cols[10] || '8479.89.00';
    const specsSummary = cols[11] || title;

    rows.push({
      title,
      category,
      channel,
      moq,
      unit,
      tier1PriceUsd,
      retailPriceUsd,
      stockQty,
      leadTimeDays,
      fobPort,
      hsCode,
      specsSummary,
    });
  }
  return rows.slice(0, 25);
}

export function QuickStorefrontStudio({
  mySuppliers,
  lang,
  currency,
  isAdmin,
  onSuccess,
}: QuickStorefrontStudioProps) {
  const { user, profile, updateOwnProfile } = useAuth();
  const isVi = lang === 'vi';
  const [mode, setMode] = useState<StudioMode>(mySuppliers.length === 0 ? 'quick_create' : 'decorate');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Mode 1: Quick Storefront Builder
  const [blueprintId, setBlueprintId] = useState(QUICK_BLUEPRINTS[0].id);
  const activeBlueprint = QUICK_BLUEPRINTS.find((b) => b.id === blueprintId) || QUICK_BLUEPRINTS[0];
  const [quickName, setQuickName] = useState(QUICK_BLUEPRINTS[0].defaultNameVi);
  const [quickProvince, setQuickProvince] = useState(QUICK_BLUEPRINTS[0].province);
  const [quickZone, setQuickZone] = useState(QUICK_BLUEPRINTS[0].zone);
  const [quickRetail, setQuickRetail] = useState(true);
  const [quickSeedSamples, setQuickSeedSamples] = useState(true);

  // Mode 2: Storefront Decorator
  const [targetSupplierId, setTargetSupplierId] = useState(mySuppliers[0]?.id || '');
  const selectedSupplier =
    mySuppliers.find((s) => s.id === (targetSupplierId || mySuppliers[0]?.id)) || mySuppliers[0] || null;
  const [themePreset, setThemePreset] = useState<NonNullable<SupplierStorefront['themePreset']>>(
    selectedSupplier?.themePreset || 'navy_export',
  );
  const [layoutStyle, setLayoutStyle] = useState<NonNullable<SupplierStorefront['layoutStyle']>>(
    selectedSupplier?.layoutStyle || 'industrial',
  );
  const [tagline, setTagline] = useState(
    selectedSupplier?.tagline ||
      (isVi ? 'Sản xuất trực tiếp tại Việt Nam · Giao hàng toàn cầu đúng hẹn' : 'Direct Vietnam Manufacturing · Global On-Time Export'),
  );
  const [coverImage, setCoverImage] = useState(selectedSupplier?.coverImage || PRODUCT_IMAGES.coffee);

  // Mode 3: Fast Bulk Data Upload
  const [bulkText, setBulkText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsedRows = useMemo(
    () => parseBulkText(bulkText, selectedSupplier?.mainCategory || 'agri_coffee'),
    [bulkText, selectedSupplier?.mainCategory],
  );

  const applyBlueprint = (bp: (typeof QUICK_BLUEPRINTS)[number]) => {
    setBlueprintId(bp.id);
    setQuickName(bp.defaultNameVi);
    setQuickProvince(bp.province);
    setQuickZone(bp.zone);
    setThemePreset(bp.theme);
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      const created = await registerSupplierStorefront({
        companyName: quickName.trim() || activeBlueprint.defaultNameVi,
        province: quickProvince.trim() || activeBlueprint.province,
        industrialZone: quickZone.trim() || activeBlueprint.zone,
        mainCategory: activeBlueprint.category,
        exportPorts: activeBlueprint.ports,
        certifications: activeBlueprint.certs,
        oemOdm: true,
        retailEnabled: quickRetail,
        yearEstablished: 2019,
        employeeRange: activeBlueprint.workforce,
        annualExportUsd: activeBlueprint.exportUsd,
        description: activeBlueprint.descVi,
        isAdminUser: isAdmin,
      });

      await updateSupplierDecoration(created.id, {
        themePreset: activeBlueprint.theme,
        layoutStyle: 'showcase',
        tagline: isVi
          ? `${activeBlueprint.labelVi} · Chuẩn xuất khẩu EVFTA / CPTPP`
          : `${activeBlueprint.labelEn} · EVFTA / CPTPP Certified`,
        coverImage: created.coverImage,
      });

      await updateOwnProfile({
        displayName: profile?.displayName || user.displayName || 'Quản trị Nhà máy',
        companyName: created.companyName,
        country: 'Việt Nam',
        phone: profile?.phone || '',
        supplierId: created.id,
      });

      let seededCount = 0;
      if (quickSeedSamples) {
        const starterRows = parseBulkText(SAMPLE_CSV_TEMPLATE, activeBlueprint.category).filter(
          (r) => r.category === activeBlueprint.category,
        );
        const toCreate =
          starterRows.length > 0
            ? starterRows
            : parseBulkText(SAMPLE_CSV_TEMPLATE, activeBlueprint.category).slice(0, 2);
        seededCount = await bulkCreateProductListings(created, toCreate);
      }

      setTargetSupplierId(created.id);
      setMode('decorate');
      await onSuccess(
        isVi
          ? `Đã tạo nhanh Gian hàng "${created.companyName}"${seededCount > 0 ? ` kèm ${seededCount} sản phẩm khởi tạo sẵn` : ''}! Bạn có thể trang trí hoặc tải thêm hàng loạt ngay.`
          : `Quick Storefront "${created.companyName}" launched${seededCount > 0 ? ` with ${seededCount} starter listings` : ''}!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : isVi ? 'Không tạo được gian hàng nhanh.' : 'Quick create failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDecoration = async () => {
    if (!selectedSupplier) return;
    setBusy(true);
    setError(null);
    try {
      await updateSupplierDecoration(selectedSupplier.id, {
        themePreset,
        layoutStyle,
        tagline,
        coverImage,
      });
      await onSuccess(
        isVi
          ? `Đã áp dụng giao diện trang trí mới cho "${selectedSupplier.companyName}"! Hiển thị ngay trên trang Danh bạ Nhà máy.`
          : `Saved storefront theme & layout for "${selectedSupplier.companyName}"!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : isVi ? 'Không lưu được trang trí.' : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadCsvTemplate = () => {
    const blob = new Blob(['\uFEFF' + SAMPLE_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Mau_Tai_Len_San_Pham_VietSource.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBulkText(reader.result);
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handlePublishBulk = async () => {
    if (!selectedSupplier || parsedRows.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const count = await bulkCreateProductListings(selectedSupplier, parsedRows);
      setBulkText('');
      await onSuccess(
        isVi
          ? `Đã tải lên thành công ${count} sản phẩm vào gian hàng "${selectedSupplier.companyName}"!`
          : `Bulk uploaded ${count} product listings to "${selectedSupplier.companyName}"!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : isVi ? 'Tải dữ liệu hàng loạt thất bại.' : 'Bulk upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const previewTheme = STOREFRONT_THEMES[themePreset];

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-[#C2410C] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {isVi ? 'Xưởng thiết lập nhanh cho Nhà sản xuất' : 'Fast Supplier Launch Studio'}
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            {isVi
              ? 'Tạo gian hàng nhanh · Trang trí trực quan · Tải dữ liệu hàng loạt'
              : 'Quick Storefront Builder · Fast Decorator · Bulk CSV Upload'}
          </h2>
        </div>

        {/* 3-Tab Studio Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg text-xs shrink-0">
          <button
            type="button"
            onClick={() => setMode('quick_create')}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-md font-semibold whitespace-nowrap transition-colors ${
              mode === 'quick_create' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{isVi ? 'Tạo nhanh' : 'Builder'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('decorate')}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-md font-semibold whitespace-nowrap transition-colors ${
              mode === 'decorate' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{isVi ? 'Trang trí' : 'Decorate'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('bulk_upload')}
            className={`inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-md font-semibold whitespace-nowrap transition-colors ${
              mode === 'bulk_upload' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isVi ? 'Tải nhanh' : 'Bulk Upload'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 1: QUICK STOREFRONT BUILDER (1-CLICK INDUSTRY BLUEPRINTS)    */}
      {/* ================================================================= */}
      {mode === 'quick_create' && (
        <form onSubmit={handleQuickCreate} className="space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">
              {isVi
                ? 'Bước 1: Chọn mẫu ngành hàng chuẩn (tự động điền KCN, cảng xuất & chứng chỉ)'
                : 'Step 1: Choose an industry blueprint (auto-fills ports, zone & certifications)'}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {QUICK_BLUEPRINTS.map((bp) => {
                const active = bp.id === blueprintId;
                return (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => applyBlueprint(bp)}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-orange-50/70 border-[#C2410C] text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">
                      {isVi ? bp.labelVi : bp.labelEn}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{bp.province}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label>
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Tên Công ty / Nhà máy' : 'Factory / Company Name'}
              </span>
              <input
                required
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
            <label>
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Tỉnh / Thành phố' : 'Province'}
              </span>
              <input
                required
                value={quickProvince}
                onChange={(e) => setQuickProvince(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
            <label>
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Khu công nghiệp / Xưởng' : 'Industrial Zone'}
              </span>
              <input
                required
                value={quickZone}
                onChange={(e) => setQuickZone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1.5 text-slate-700">
            <div>
              <strong>{isVi ? 'Tự động cấu hình:' : 'Auto-configured:'}</strong>{' '}
              {activeBlueprint.ports.join(', ')} · {activeBlueprint.certs.join(' · ')}
            </div>
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quickRetail}
                  onChange={(e) => setQuickRetail(e.target.checked)}
                  className="accent-[#C2410C]"
                />
                <span>{isVi ? 'Bật sẵn kênh bán lẻ VietExpress' : 'Enable VietExpress Retail'}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={quickSeedSamples}
                  onChange={(e) => setQuickSeedSamples(e.target.checked)}
                  className="accent-[#C2410C]"
                />
                <span>
                  {isVi
                    ? 'Tạo sẵn sản phẩm mẫu để mở bán ngay lập tức'
                    : 'Pre-populate starter listings right away'}
                </span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
          >
            <Rocket className="w-4 h-4" />
            {busy
              ? isVi
                ? 'Đang khởi tạo gian hàng...'
                : 'Launching storefront...'
              : isVi
                ? 'Khởi tạo Gian hàng trong 1 chạm'
                : 'Launch Storefront in 1 Click'}
          </button>
        </form>
      )}

      {/* ================================================================= */}
      {/* MODE 2: FAST STOREFRONT DECORATOR WITH LIVE PREVIEW               */}
      {/* ================================================================= */}
      {mode === 'decorate' && (
        <div className="space-y-4">
          {!selectedSupplier ? (
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-2.5">
              <p className="text-xs sm:text-sm text-slate-600">
                {isVi
                  ? 'Bạn chưa có gian hàng nhà máy nào để trang trí. Hãy tạo gian hàng nhanh chỉ trong 15 giây!'
                  : 'Create your factory storefront first using the Quick Builder tab.'}
              </p>
              <button
                type="button"
                onClick={() => setMode('quick_create')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg"
              >
                {isVi ? 'Chuyển sang Tạo gian hàng nhanh' : 'Open Quick Builder'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Live Storefront Banner Preview */}
              <div className="lg:col-span-6 space-y-2">
                <span className="text-xs font-semibold text-slate-600 block">
                  {isVi ? 'Xem trước giao diện gian hàng trực tiếp' : 'Live Storefront Header Preview'}
                </span>
                <div className={`rounded-xl overflow-hidden border border-slate-200 ${previewTheme.bgClass} ${previewTheme.textClass}`}>
                  <div className="relative h-36 sm:h-44">
                    <SafeImage
                      src={coverImage}
                      alt={selectedSupplier.companyName}
                      className="w-full h-full object-cover opacity-55"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 sm:p-5 flex flex-col justify-end">
                      <div className={`text-[11px] font-semibold ${previewTheme.accentClass}`}>
                        {CATEGORY_LABELS[lang][selectedSupplier.mainCategory]} · {selectedSupplier.province}
                      </div>
                      <div className="text-base sm:text-lg font-bold leading-tight mt-0.5">
                        {selectedSupplier.companyName}
                      </div>
                      <div className="text-xs text-white/85 mt-1 line-clamp-2">{tagline}</div>
                    </div>
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between text-[11px] border-t border-white/15">
                    <span>
                      {isVi ? 'Bố cục:' : 'Layout:'}{' '}
                      <strong>
                        {layoutStyle === 'showcase'
                          ? isVi
                            ? 'Trưng bày nổi bật'
                            : 'Showcase'
                          : layoutStyle === 'minimal'
                            ? isVi
                              ? 'Tối giản hiện đại'
                              : 'Minimal'
                            : isVi
                              ? 'Công nghiệp chuẩn'
                              : 'Industrial'}
                      </strong>
                    </span>
                    <span className={previewTheme.accentClass}>
                      {selectedSupplier.certifications.slice(0, 2).join(' · ')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Decoration Controls */}
              <div className="lg:col-span-6 space-y-3.5 text-xs">
                {mySuppliers.length > 1 && (
                  <label className="block">
                    <span className="font-medium text-slate-700 block mb-1">
                      {isVi ? 'Chọn gian hàng cần trang trí' : 'Target Storefront'}
                    </span>
                    <select
                      value={selectedSupplier.id}
                      onChange={(e) => {
                        const found = mySuppliers.find((s) => s.id === e.target.value);
                        setTargetSupplierId(e.target.value);
                        if (found) {
                          setThemePreset(found.themePreset || 'navy_export');
                          setLayoutStyle(found.layoutStyle || 'industrial');
                          setTagline(found.tagline || '');
                          setCoverImage(found.coverImage);
                        }
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      {mySuppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.companyName}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <div>
                  <span className="font-medium text-slate-700 block mb-1.5">
                    {isVi ? 'Bảng màu thương hiệu gian hàng' : 'Brand Color Theme'}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(Object.keys(STOREFRONT_THEMES) as NonNullable<SupplierStorefront['themePreset']>[]).map(
                      (key) => {
                        const item = STOREFRONT_THEMES[key];
                        const active = themePreset === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setThemePreset(key)}
                            className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left transition-colors ${
                              active ? 'border-[#C2410C] bg-orange-50/50 font-semibold' : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                              style={{ backgroundColor: item.swatch }}
                            />
                            <span className="truncate text-[11px]">
                              {isVi ? item.labelVi : item.labelEn}
                            </span>
                          </button>
                        );
                      },
                    )}
                  </div>
                </div>

                <div>
                  <span className="font-medium text-slate-700 block mb-1.5 inline-flex items-center gap-1">
                    <LayoutTemplate className="w-3.5 h-3.5" />
                    {isVi ? 'Bố cục trình bày gian hàng' : 'Storefront Layout Style'}
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        { id: 'industrial', vi: 'Công nghiệp', en: 'Industrial' },
                        { id: 'showcase', vi: 'Trưng bày lớn', en: 'Showcase' },
                        { id: 'minimal', vi: 'Tối giản', en: 'Minimal' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setLayoutStyle(st.id)}
                        className={`py-1.5 rounded-md font-semibold ${
                          layoutStyle === st.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        {isVi ? st.vi : st.en}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block">
                  <span className="font-medium text-slate-700 block mb-1">
                    {isVi ? 'Khẩu hiệu nổi bật (Hiển thị trên bìa gian hàng)' : 'Storefront Hero Tagline'}
                  </span>
                  <input
                    type="text"
                    maxLength={160}
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder={isVi ? 'VD: Nhà máy đạt chuẩn Châu Âu · Xuất khẩu trực tiếp 25 quốc gia' : 'Factory headline...'}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </label>

                <div>
                  <span className="font-medium text-slate-700 block mb-1.5">
                    {isVi ? 'Ảnh bìa gian hàng (Chọn nhanh)' : 'Storefront Banner Image'}
                  </span>
                  <div className="grid grid-cols-5 gap-2">
                    {COVER_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setCoverImage(preset.url)}
                        className={`relative rounded-lg overflow-hidden aspect-[4/3] border-2 transition-colors ${
                          coverImage === preset.url ? 'border-[#C2410C]' : 'border-transparent'
                        }`}
                        title={preset.labelVi}
                      >
                        <SafeImage src={preset.url} alt={preset.labelVi} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveDecoration}
                  className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] disabled:opacity-50"
                >
                  {busy
                    ? isVi
                      ? 'Đang lưu trang trí...'
                      : 'Saving...'
                    : isVi
                      ? 'Lưu & Áp dụng trang trí ngay'
                      : 'Save & Publish Theme'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 3: FAST BULK PRODUCT DATA UPLOAD (CSV / EXCEL PASTE)         */}
      {/* ================================================================= */}
      {mode === 'bulk_upload' && (
        <div className="space-y-4">
          {!selectedSupplier ? (
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg text-center space-y-2.5">
              <p className="text-xs sm:text-sm text-slate-600">
                {isVi
                  ? 'Hãy khởi tạo gian hàng nhà máy trước khi tải lên bảng sản phẩm hàng loạt.'
                  : 'Create a factory storefront first before bulk uploading products.'}
              </p>
              <button
                type="button"
                onClick={() => setMode('quick_create')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg"
              >
                {isVi ? 'Tạo gian hàng nhanh ngay' : 'Open Quick Builder'}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-600">
                  {isVi ? 'Tải dữ liệu vào gian hàng:' : 'Target storefront:'}{' '}
                  <strong className="text-slate-900">{selectedSupplier.companyName}</strong>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsvTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isVi ? 'Tải tệp mẫu Excel (.csv)' : 'Download CSV Template'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkText(SAMPLE_CSV_TEMPLATE)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    {isVi ? 'Nạp thử 4 sản phẩm mẫu' : 'Load 4 Sample Rows'}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {isVi ? 'Chọn tệp CSV từ máy' : 'Choose CSV File'}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </div>

              <label className="block text-xs">
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi
                    ? 'Dán trực tiếp các dòng từ Excel / Google Sheets hoặc tệp CSV (tối đa 25 mã hàng mỗi lượt)'
                    : 'Paste rows directly from Excel / Google Sheets or CSV (up to 25 SKUs per batch)'}
                </span>
                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Ten_San_Pham,Nganh_Hang,Kenh_Ban,MOQ,Don_Vi,Gia_Si_USD,Gia_Le_USD,Ton_Kho,Ngay_San_Xuat,Cang_Xuat,Ma_HS,Mo_Ta_Ky_Thuat"
                  className="w-full px-3 py-2 text-xs font-mono-num bg-slate-50 border border-slate-300 rounded-lg focus:bg-white"
                />
              </label>

              {parsedRows.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-emerald-700 inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {isVi
                        ? `Đã nhận diện hợp lệ ${parsedRows.length} sản phẩm — sẵn sàng đăng lên sàn`
                        : `Parsed ${parsedRows.length} valid SKUs ready to publish`}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handlePublishBulk}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
                    >
                      {busy
                        ? isVi
                          ? 'Đang tải lên hệ thống...'
                          : 'Publishing...'
                        : isVi
                          ? `Đăng hàng loạt ${parsedRows.length} sản phẩm`
                          : `Publish ${parsedRows.length} Listings`}
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-xs border-collapse min-w-[600px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <th className="py-2 px-3 font-semibold">{isVi ? 'Tên sản phẩm' : 'Product Title'}</th>
                          <th className="py-2 px-3 font-semibold">{isVi ? 'Kênh' : 'Channel'}</th>
                          <th className="py-2 px-3 font-semibold font-mono-num">{isVi ? 'Tối thiểu' : 'MOQ'}</th>
                          <th className="py-2 px-3 font-semibold font-mono-num text-right">{isVi ? 'Giá sỉ' : 'FOB'}</th>
                          <th className="py-2 px-3 font-semibold font-mono-num text-right">{isVi ? 'Giá lẻ' : 'Retail'}</th>
                          <th className="py-2 px-3 font-semibold font-mono-num">{isVi ? 'Mã HS' : 'HS'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {parsedRows.map((row, idx) => (
                          <tr key={`${row.title}-${idx}`}>
                            <td className="py-2 px-3 font-semibold text-slate-900">{row.title}</td>
                            <td className="py-2 px-3 text-slate-600">
                              {row.channel === 'both'
                                ? isVi
                                  ? 'Sỉ & Lẻ'
                                  : 'B2B + Retail'
                                : row.channel === 'b2b'
                                  ? isVi
                                    ? 'Bán sỉ'
                                    : 'B2B'
                                  : isVi
                                    ? 'Bán lẻ'
                                    : 'Retail'}
                            </td>
                            <td className="py-2 px-3 font-mono-num">
                              {row.moq} {row.unit}
                            </td>
                            <td className="py-2 px-3 font-mono-num text-right font-semibold text-slate-900">
                              {formatMoney(row.tier1PriceUsd, currency)}
                            </td>
                            <td className="py-2 px-3 font-mono-num text-right text-[#C2410C]">
                              {formatMoney(row.retailPriceUsd, currency)}
                            </td>
                            <td className="py-2 px-3 font-mono-num text-slate-500">{row.hsCode}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
