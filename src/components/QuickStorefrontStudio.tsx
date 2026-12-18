import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  CalendarClock,
  Check,
  CheckCircle2,
  Crown,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  LayoutGrid,
  LayoutTemplate,
  Monitor,
  Palette,
  Rocket,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Upload,
} from 'lucide-react';
import {
  CurrencyCode,
  LangCode,
  ProductCategory,
  ProductChannel,
  ProductListing,
  ShowcaseDisplayStyle,
  StorefrontLayoutStyle,
  StorefrontMembershipPlan,
  StorefrontThemePreset,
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
import { ExportReadinessCard } from './ExportReadinessCard';
import { useAuth } from '../context/AuthContext';

interface QuickStorefrontStudioProps {
  mySuppliers: SupplierStorefront[];
  myProducts?: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
  isAdmin: boolean;
  onSuccess: (message: string) => Promise<void>;
}

type StudioMode = 'quick_create' | 'membership' | 'decorate' | 'showcase' | 'bulk_upload';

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
  StorefrontThemePreset,
  {
    labelVi: string;
    labelEn: string;
    bgClass: string;
    textClass: string;
    accentClass: string;
    btnClass: string;
    swatch: string;
    isLight?: boolean;
  }
> = {
  royal_sapphire: {
    labelVi: 'Xanh Hoàng Gia Sáng',
    labelEn: 'Royal Maritime Sapphire',
    bgClass: 'bg-gradient-to-r from-[#0F294A] via-[#1D4ED8] to-[#0284C7]',
    textClass: 'text-white',
    accentClass: 'text-sky-200',
    btnClass: 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white',
    swatch: '#1D4ED8',
  },
  azure_maritime: {
    labelVi: 'Xanh Đại Dương Tươi',
    labelEn: 'Luminous Ocean Azure',
    bgClass: 'bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#0EA5E9]',
    textClass: 'text-white',
    accentClass: 'text-sky-100',
    btnClass: 'bg-[#0284C7] hover:bg-[#0369A1] text-white',
    swatch: '#0284C7',
  },
  pearl_minimal: {
    labelVi: 'Trắng Ngọc Trai Tối Giản',
    labelEn: 'Pearl White Minimal',
    bgClass: 'bg-gradient-to-r from-[#F8FAFC] via-white to-[#EFF6FF]',
    textClass: 'text-[#0F294A]',
    accentClass: 'text-[#1D4ED8]',
    btnClass: 'bg-[#0F294A] hover:bg-[#1D4ED8] text-white',
    swatch: '#E2E8F0',
    isLight: true,
  },
  navy_export: {
    labelVi: 'Xanh Hải Quân Xuất Khẩu',
    labelEn: 'Executive Export Navy',
    bgClass: 'bg-[#0F294A]',
    textClass: 'text-white',
    accentClass: 'text-sky-300',
    btnClass: 'bg-[#0F294A] hover:bg-[#1E3A5F] text-white',
    swatch: '#0F294A',
  },
  terracotta_craft: {
    labelVi: 'Gốm Làng Nghề Ấm Áp',
    labelEn: 'Artisan Terracotta',
    bgClass: 'bg-[#7C2D12]',
    textClass: 'text-white',
    accentClass: 'text-amber-200',
    btnClass: 'bg-[#9A3412] hover:bg-[#7C2D12] text-white',
    swatch: '#9A3412',
  },
  graphite_cnc: {
    labelVi: 'Than Chì Công Nghiệp',
    labelEn: 'Precision Graphite',
    bgClass: 'bg-slate-800',
    textClass: 'text-white',
    accentClass: 'text-sky-300',
    btnClass: 'bg-slate-800 hover:bg-slate-900 text-white',
    swatch: '#334155',
  },
  forest_eco: {
    labelVi: 'Xanh Sinh Thái Bền Vững',
    labelEn: 'Eco Sustainable Green',
    bgClass: 'bg-teal-900',
    textClass: 'text-white',
    accentClass: 'text-teal-200',
    btnClass: 'bg-teal-800 hover:bg-teal-900 text-white',
    swatch: '#115E59',
  },
  crimson_heritage: {
    labelVi: 'Đỏ Son Di Sản Việt',
    labelEn: 'Vietnam Heritage Crimson',
    bgClass: 'bg-[#881337]',
    textClass: 'text-white',
    accentClass: 'text-rose-200',
    btnClass: 'bg-[#9F1239] hover:bg-[#881337] text-white',
    swatch: '#881337',
  },
};

const DISPLAYED_THEMES: StorefrontThemePreset[] = [
  'royal_sapphire',
  'azure_maritime',
  'pearl_minimal',
  'navy_export',
  'graphite_cnc',
  'terracotta_craft',
];

export const STOREFRONT_TEMPLATES: {
  id: StorefrontLayoutStyle;
  nameVi: string;
  nameEn: string;
  tagVi: string;
  tagEn: string;
  descVi: string;
  descEn: string;
  bestForVi: string;
  bestForEn: string;
}[] = [
  {
    id: 'showcase',
    nameVi: 'Triển lãm Flagship Pro',
    nameEn: 'Flagship Showcase Pro',
    tagVi: 'Phổ biến nhất · Chuẩn Alibaba Pro',
    tagEn: 'Most Popular · Alibaba Pro Style',
    descVi: 'Banner tràn khung ấn tượng + Khu trưng bày sản phẩm chủ lực cỡ lớn ngay đầu trang.',
    descEn: 'Full-bleed editorial banner with oversized Flagship Product Showcase right at the top.',
    bestForVi: 'Nông sản, Thực phẩm, Đồ uống, Đa ngành',
    bestForEn: 'Agri, Food, Coffee, Multi-category',
  },
  {
    id: 'industrial',
    nameVi: 'Nhà máy Công nghiệp B2B',
    nameEn: 'Industrial Manufacturer',
    tagVi: 'Chuẩn Made-in-China · Tối ưu kỹ thuật',
    tagEn: 'Made-in-China Style · Technical',
    descVi: 'Ưu tiên chỉ số năng lực nhà xưởng, dây chuyền, tỷ lệ QC và bảng chứng chỉ quốc tế.',
    descEn: 'Leads with production capacity KPIs, QC pass rate, export ports, and audited certs.',
    bestForVi: 'Thép, Cơ khí CNC, Thiết bị điện, Bao bì',
    bestForEn: 'Steel, CNC, Electronics, Packaging',
  },
  {
    id: 'minimal',
    nameVi: 'Lookbook Tối giản Châu Âu',
    nameEn: 'European Minimal Lookbook',
    tagVi: 'Chuẩn Faire · Sáng & Sang trọng',
    tagEn: 'Faire Style · Bright Editorial',
    descVi: 'Khoảng thở rộng, nền trắng sứ thanh lịch, ảnh sản phẩm lớn tôn vẻ đẹp thủ công & thời trang.',
    descEn: 'Airy pearl-white layout with large photography ideal for design-led global buyers.',
    bestForVi: 'Gốm sứ, Nội thất, Dệt may, Mây tre đan',
    bestForEn: 'Ceramics, Furniture, Apparel, Decor',
  },
  {
    id: 'oem_factory',
    nameVi: 'Xưởng Gia công OEM / ODM',
    nameEn: 'OEM / ODM Private-Label Mill',
    tagVi: 'Chuyên gia công nhãn riêng',
    tagEn: 'Private Label Specialist',
    descVi: 'Nổi bật quy trình nhận mẫu thử 7 ngày, MOQ linh hoạt và nút đặt gia công nhãn riêng trực tiếp.',
    descEn: 'Highlights 7-day sampling workflow, flexible MOQ, and instant OEM inquiry CTA.',
    bestForVi: 'Dệt may OEM, Mỹ phẩm, Bao bì sinh học, Cà phê rang',
    bestForEn: 'OEM Garments, Packaging, Private-Label Roasters',
  },
  {
    id: 'export_catalog',
    nameVi: 'Bảng giá Sỉ Container Nhanh',
    nameEn: 'Rapid Wholesale Price Matrix',
    tagVi: 'Tối ưu chốt đơn Container nhanh',
    tagEn: 'Fast Container Ordering',
    descVi: 'Trình bày mã HS, giá FOB bậc thang và thời gian giao hàng dạng bảng để khách sỉ chốt ngay.',
    descEn: 'Structured HS code, tiered FOB pricing table, and lead-time view for fast bulk ordering.',
    bestForVi: 'Xuất khẩu nguyên liệu, Gạo, Hạt điều, Vật liệu',
    bestForEn: 'Commodities, Rice, Cashew, Raw Materials',
  },
  {
    id: 'heritage_brand',
    nameVi: 'Thương hiệu & Làng nghề Việt',
    nameEn: 'Vietnam Heritage Brand Story',
    tagVi: 'Tôn vinh di sản & xuất xứ',
    tagEn: 'Origin & Heritage Story',
    descVi: 'Kể câu chuyện lịch sử hình thành, vùng nguyên liệu chuẩn EUDR và bộ sưu tập tinh hoa.',
    descEn: 'Spotlights founding year, origin story, EUDR traceability, and curated flagship pieces.',
    bestForVi: 'Bát Tràng, Minh Long, Phú Vinh, Đặc sản vùng miền',
    bestForEn: 'Heritage Ceramics, Rattan Craft, Specialty Origin',
  },
];

export const MEMBERSHIP_PLANS: {
  id: StorefrontMembershipPlan;
  nameVi: string;
  nameEn: string;
  monthlyUsd: number;
  badgeVi: string;
  badgeEn: string;
  maxProducts: number | 'unlimited';
  maxShowcase: number;
  featuresVi: string[];
  featuresEn: string[];
}[] = [
  {
    id: 'starter',
    nameVi: 'Khởi nghiệp (Miễn phí)',
    nameEn: 'Starter (Free)',
    monthlyUsd: 0,
    badgeVi: 'Dùng thử không giới hạn',
    badgeEn: 'Free Forever',
    maxProducts: 15,
    maxShowcase: 2,
    featuresVi: [
      'Mở gian hàng trực tiếp với 2 mẫu giao diện cơ bản',
      'Đăng tối đa 15 sản phẩm sỉ & lẻ VietExpress',
      'Ghim 2 sản phẩm Showcase nổi bật & nhận báo giá RFQ',
      'Hiển thị trên Bản đồ Xuất khẩu Việt Nam miễn phí',
    ],
    featuresEn: [
      'Launch factory storefront with 2 core templates',
      'Up to 15 B2B & VietExpress product listings',
      'Pin 2 Flagship Showcase items & quote open RFQs',
      'Listed on the Free Vietnam Logistics Map',
    ],
  },
  {
    id: 'verified_pro',
    nameVi: 'Nhà máy Xác minh Pro',
    nameEn: 'Verified Factory Pro',
    monthlyUsd: 49,
    badgeVi: 'Khuyên dùng · Hiệu quả nhất',
    badgeEn: 'Recommended · Best ROI',
    maxProducts: 120,
    maxShowcase: 6,
    featuresVi: [
      'Mở khóa trọn bộ 6 mẫu gian hàng + Tùy biến thanh thông báo & khối',
      'Ghim tối đa 6 sản phẩm Flagship Showcase + Nạp hàng loạt CSV',
      'Ưu tiên nhận thông báo đẩy RFQ tự động trước 30 phút',
      'Gắn huy hiệu Nhà máy Xác minh & Phòng trưng bày số xuất PDF',
    ],
    featuresEn: [
      'Unlock all 6 storefront templates + full layout customizer',
      'Pin up to 6 Flagship Showcase items + CSV bulk import',
      'Priority instant RFQ push alerts ahead of standard accounts',
      'Verified Factory badge & printable Digital Showroom PDF',
    ],
  },
  {
    id: 'gold_global',
    nameVi: 'Xuất khẩu Vàng Toàn cầu',
    nameEn: 'Gold Global Exporter',
    monthlyUsd: 119,
    badgeVi: 'Doanh nghiệp Xuất khẩu Lớn',
    badgeEn: 'Enterprise Export Leader',
    maxProducts: 'unlimited',
    maxShowcase: 6,
    featuresVi: [
      'Không giới hạn sản phẩm · Toàn bộ 6 mẫu + Tùy biến chuyên sâu',
      'Ưu tiên vị trí Top đầu Danh bạ, Đấu giá Ngược & Hội chợ 1-1',
      'Miễn phí tạo Hộ chiếu số QR (CBAM/EUDR) & Hồ sơ Ứng vốn 80%',
      'Quản lý đội ngũ nhân sự nhiều phòng ban & Hợp đồng Khung PO',
    ],
    featuresEn: [
      'Unlimited SKUs · All 6 templates + full brand customization',
      'Top directory ranking, Reverse Auctions & 1-on-1 Online Expo',
      'Included CBAM/EUDR QR Passports & 80% Invoice Factoring desk',
      'Multi-department staff RBAC & Blanket PO recurring contracts',
    ],
  },
];

export const DURATION_OPTIONS: {
  months: 3 | 6 | 12 | 24 | 36;
  labelVi: string;
  labelEn: string;
  discountPct: number;
  perkVi: string;
  perkEn: string;
}[] = [
  { months: 3, labelVi: '3 Tháng', labelEn: '3 Months', discountPct: 0, perkVi: 'Linh hoạt theo quý', perkEn: 'Quarterly trial' },
  { months: 6, labelVi: '6 Tháng', labelEn: '6 Months', discountPct: 10, perkVi: 'Giảm 10%', perkEn: 'Save 10%' },
  { months: 12, labelVi: '12 Tháng (1 Năm)', labelEn: '12 Months (1 Yr)', discountPct: 20, perkVi: 'Giảm 20% · Phổ biến', perkEn: 'Save 20% · Popular' },
  { months: 24, labelVi: '24 Tháng (2 Năm)', labelEn: '24 Months (2 Yrs)', discountPct: 30, perkVi: 'Giảm 30% · Tặng kiểm định', perkEn: 'Save 30% + Audit' },
  { months: 36, labelVi: '36 Tháng (3 Năm)', labelEn: '36 Months (3 Yrs)', discountPct: 40, perkVi: 'Giảm 40% · Đối tác chiến lược', perkEn: 'Save 40% · Strategic' },
];

export const STOREFRONT_SECTION_META: {
  id: string;
  labelVi: string;
  labelEn: string;
  descVi: string;
  descEn: string;
}[] = [
  { id: 'product_showcase', labelVi: 'Khu trưng bày Sản phẩm Nổi bật (Showcase)', labelEn: 'Flagship Product Showcase', descVi: 'Hiển thị các mã hàng chủ lực lớn ngay dưới bìa', descEn: 'Pinned hero products right below the header' },
  { id: 'trust_scorecard', labelVi: 'Bảng Điểm Tín nhiệm Đa chiều', labelEn: 'Multi-Dimensional Trust Scorecard', descVi: 'Tỷ lệ giao đúng hẹn, đạt QC & khách đặt lại', descEn: 'On-time delivery, QC pass & reorder metrics' },
  { id: 'logistics_map', labelVi: 'Bản đồ Kho xưởng & Cảng Xuất khẩu', labelEn: 'Factory & Export Port Corridor Map', descVi: 'Tuyến kéo container miễn phí tới cảng gần nhất', descEn: 'Interactive free route & trucking estimator' },
  { id: 'compliance_dossier', labelVi: 'Hồ sơ Chứng chỉ Kiểm định Quốc tế', labelEn: 'Audited Compliance Certificates Table', descVi: 'Bảng chứng chỉ ISO, FSC, HACCP, OEKO-TEX', descEn: 'Verified SGS / Intertek / TÜV certificate list' },
  { id: 'full_catalog', labelVi: 'Toàn bộ Danh mục Sản phẩm Nhà máy', labelEn: 'Complete Factory Catalog Grid', descVi: 'Danh sách toàn bộ mã hàng sỉ & lẻ đang mở bán', descEn: 'Full B2B wholesale & VietExpress listings' },
  { id: 'direct_inquiry', labelVi: 'Phòng Đàm phán Trực tiếp với Xưởng', labelEn: 'Direct Factory Trade Room Form', descVi: 'Khách gửi yêu cầu báo giá trực tiếp cho chủ xưởng', descEn: 'Direct buyer-to-factory message box' },
];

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
  theme: StorefrontThemePreset;
  layout: StorefrontLayoutStyle;
  cover: string;
}[] = [
  {
    id: 'bp_coffee',
    category: 'agri_coffee',
    labelVi: 'Cà phê & Nông sản',
    labelEn: 'Coffee & Agro',
    defaultNameVi: 'Nhà máy Nông sản & Cà phê Xuất khẩu Tây Nguyên',
    province: 'Đắk Lắk',
    zone: 'KCN Hòa Phú, Buôn Ma Thuột',
    ports: ['Cảng Cát Lái (TP.HCM)', 'Cảng Cái Mép'],
    certs: ['HACCP', 'ISO 22000', 'BRCGS', 'EUDR'],
    workforce: '120–250 nhân sự',
    exportUsd: '$6M – $12M',
    descVi: 'Chuyên chế biến sâu, rang xay xuất khẩu Arabica, Fine Robusta, hạt điều và nông sản đạt chuẩn Châu Âu & Nhật Bản.',
    theme: 'royal_sapphire',
    layout: 'showcase',
    cover: PRODUCT_IMAGES.coffee,
  },
  {
    id: 'bp_wood',
    category: 'wood_furniture',
    labelVi: 'Nội thất Gỗ FSC',
    labelEn: 'FSC Furniture',
    defaultNameVi: 'Nhà máy Sản xuất Nội thất Gỗ Xuất khẩu Bình Dương',
    province: 'Bình Dương',
    zone: 'KCN VSIP II, Thủ Dầu Một',
    ports: ['Cảng Cái Mép', 'Cảng Cát Lái (TP.HCM)'],
    certs: ['FSC 100%', 'BSCI', 'ISO 9001'],
    workforce: '250–500 nhân sự',
    exportUsd: '$10M – $25M',
    descVi: 'Thiết kế và gia công bàn ghế gỗ keo, sồi, óc chó đóng phẳng xuất khẩu trực tiếp đi Hoa Kỳ và Liên minh Châu Âu.',
    theme: 'pearl_minimal',
    layout: 'minimal',
    cover: PRODUCT_IMAGES.furniture,
  },
  {
    id: 'bp_garment',
    category: 'garment_textile',
    labelVi: 'Dệt may OEM/ODM',
    labelEn: 'OEM Apparel',
    defaultNameVi: 'Nhà máy May Xuất khẩu Sinh thái Sài Gòn',
    province: 'TP. Hồ Chí Minh',
    zone: 'KCN Tân Tạo, Bình Tân',
    ports: ['Cảng Cát Lái (TP.HCM)', 'Sân bay Tân Sơn Nhất'],
    certs: ['OEKO-TEX 100', 'BSCI', 'WRAP', 'GOTS'],
    workforce: '300–600 nhân sự',
    exportUsd: '$12M – $20M',
    descVi: 'Nhận may gia công FOB/ODM số lượng linh hoạt bằng vải lanh, sợi tre và cotton hữu cơ chuẩn xuất khẩu EU/Mỹ.',
    theme: 'azure_maritime',
    layout: 'oem_factory',
    cover: PRODUCT_IMAGES.garment,
  },
  {
    id: 'bp_cnc',
    category: 'cnc_electronics',
    labelVi: 'Cơ khí CNC & Điện',
    labelEn: 'CNC & Electrical',
    defaultNameVi: 'Nhà máy Cơ khí Chính xác CNC Bắc Ninh',
    province: 'Bắc Ninh',
    zone: 'KCN Yên Phong, Bắc Ninh',
    ports: ['Cảng Hải Phòng (Lạch Huyện)', 'Sân bay Nội Bài'],
    certs: ['ISO 9001:2015', 'IATF 16949', 'RoHS'],
    workforce: '150–350 nhân sự',
    exportUsd: '$8M – $18M',
    descVi: 'Gia công phay tiện CNC 5 trục dung sai ±0,005mm cho linh kiện ô tô, thiết bị điện và dây chuyền tự động hóa.',
    theme: 'navy_export',
    layout: 'industrial',
    cover: PRODUCT_IMAGES.cnc,
  },
  {
    id: 'bp_ceramic',
    category: 'ceramics_craft',
    labelVi: 'Gốm sứ & Thủ công',
    labelEn: 'Ceramics & Craft',
    defaultNameVi: 'Xưởng Gốm Sứ Mỹ nghệ Xuất khẩu Bát Tràng',
    province: 'Hà Nội',
    zone: 'Cụm CN Làng nghề Bát Tràng',
    ports: ['Cảng Hải Phòng (Lạch Huyện)'],
    certs: ['FDA Food Safe', 'LFGB (EU)', 'ISO 9001'],
    workforce: '80–150 nghệ nhân',
    exportUsd: '$3M – $7M',
    descVi: 'Sản xuất bộ bàn ăn gốm men hỏa biến, sứ xương cao cấp không chì đạt tiêu chuẩn khách sạn 5 sao Châu Âu.',
    theme: 'terracotta_craft',
    layout: 'heritage_brand',
    cover: PRODUCT_IMAGES.ceramic,
  },
  {
    id: 'bp_pack',
    category: 'packaging_logistics',
    labelVi: 'Bao bì Sinh học',
    labelEn: 'Eco Packaging',
    defaultNameVi: 'Nhà máy Bao bì Tự hủy Sinh học & Carton Hải Dương',
    province: 'Hải Dương',
    zone: 'KCN An Phát, Hải Dương',
    ports: ['Cảng Hải Phòng (Lạch Huyện)'],
    certs: ['TÜV OK Compost', 'EN 13432', 'BRCGS Packaging'],
    workforce: '200–400 nhân sự',
    exportUsd: '$9M – $16M',
    descVi: 'Sản xuất túi tự hủy sinh học 100%, hộp bã mía và thùng carton 5 lớp in flexo xuất khẩu siêu thị Châu Âu và Mỹ.',
    theme: 'royal_sapphire',
    layout: 'export_catalog',
    cover: PRODUCT_IMAGES.packaging,
  },
];

const COVER_PRESETS = [
  { labelVi: 'Cà phê Đặc sản', url: PRODUCT_IMAGES.coffee },
  { labelVi: 'Hạt điều & Tiêu', url: PRODUCT_IMAGES.cashew },
  { labelVi: 'Gạo ST25', url: PRODUCT_IMAGES.rice },
  { labelVi: 'Dừa Hữu cơ', url: PRODUCT_IMAGES.coconut },
  { labelVi: 'Nội thất Gỗ FSC', url: PRODUCT_IMAGES.furniture },
  { labelVi: 'Sơ mi Dệt may', url: PRODUCT_IMAGES.garment },
  { labelVi: 'Áo khoác Xuất khẩu', url: PRODUCT_IMAGES.outerwear },
  { labelVi: 'Cơ khí CNC', url: PRODUCT_IMAGES.cnc },
  { labelVi: 'Đèn LED & Cáp điện', url: PRODUCT_IMAGES.ledCables },
  { labelVi: 'Thép Xuất khẩu', url: PRODUCT_IMAGES.steel },
  { labelVi: 'Gốm Bát Tràng', url: PRODUCT_IMAGES.ceramic },
  { labelVi: 'Sứ Cao cấp', url: PRODUCT_IMAGES.porcelain },
  { labelVi: 'Mây tre Đan', url: PRODUCT_IMAGES.rattan },
  { labelVi: 'Bao bì Sinh học', url: PRODUCT_IMAGES.packaging },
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

function computeExpiryDateIso(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function parseBulkText(raw: string, fallbackCategory: ProductCategory): ParsedProductRow[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const rows: ParsedProductRow[] = [];
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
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

/** Mini visual wireframe thumbnail so users immediately understand each storefront template */
function TemplateWireframe({ style, active }: { style: StorefrontLayoutStyle; active: boolean }) {
  const accent = active ? 'bg-[#1D4ED8]' : 'bg-slate-400';
  const soft = active ? 'bg-[#DBEAFE]' : 'bg-slate-200';
  return (
    <div className={`w-full h-14 rounded-lg border p-1.5 flex flex-col gap-1 ${active ? 'border-[#93C5FD] bg-[#F8FBFF]' : 'border-slate-200 bg-white'}`}>
      {style === 'showcase' && (
        <>
          <div className={`h-4 rounded-xs ${accent}`} />
          <div className="grid grid-cols-3 gap-1 flex-1">
            <div className={`rounded-xs ${soft}`} />
            <div className={`rounded-xs ${soft}`} />
            <div className={`rounded-xs ${soft}`} />
          </div>
        </>
      )}
      {style === 'industrial' && (
        <>
          <div className="grid grid-cols-12 gap-1 h-5">
            <div className={`col-span-5 rounded-xs ${accent}`} />
            <div className={`col-span-7 rounded-xs ${soft}`} />
          </div>
          <div className="grid grid-cols-4 gap-1 flex-1">
            <div className="bg-slate-200 rounded-xs" />
            <div className="bg-slate-200 rounded-xs" />
            <div className="bg-slate-200 rounded-xs" />
            <div className="bg-slate-200 rounded-xs" />
          </div>
        </>
      )}
      {style === 'minimal' && (
        <>
          <div className="h-2 w-1/2 mx-auto bg-slate-300 rounded-full" />
          <div className="grid grid-cols-2 gap-1.5 flex-1 px-2">
            <div className={`rounded-xs ${soft}`} />
            <div className={`rounded-xs ${soft}`} />
          </div>
        </>
      )}
      {style === 'oem_factory' && (
        <>
          <div className={`h-3.5 rounded-xs ${accent} flex items-center justify-end px-1`}>
            <div className="w-4 h-1.5 bg-white/80 rounded-full" />
          </div>
          <div className="grid grid-cols-3 gap-1 flex-1">
            <div className="border border-dashed border-sky-400 rounded-xs bg-sky-50" />
            <div className="border border-dashed border-sky-400 rounded-xs bg-sky-50" />
            <div className="border border-dashed border-sky-400 rounded-xs bg-sky-50" />
          </div>
        </>
      )}
      {style === 'export_catalog' && (
        <>
          <div className={`h-3 rounded-xs ${accent}`} />
          <div className="space-y-1 flex-1">
            <div className={`h-1.5 rounded-xs ${soft}`} />
            <div className="h-1.5 rounded-xs bg-slate-200" />
            <div className={`h-1.5 rounded-xs ${soft}`} />
          </div>
        </>
      )}
      {style === 'heritage_brand' && (
        <>
          <div className="grid grid-cols-12 gap-1 flex-1">
            <div className={`col-span-4 rounded-xs ${accent}`} />
            <div className="col-span-8 flex flex-col gap-1">
              <div className={`h-3 rounded-xs ${soft}`} />
              <div className="grid grid-cols-2 gap-1 flex-1">
                <div className="bg-slate-200 rounded-xs" />
                <div className="bg-slate-200 rounded-xs" />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function QuickStorefrontStudio({
  mySuppliers,
  myProducts = [],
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

  // Target storefront selector (shared across Membership / Decorate / Showcase / Bulk tabs)
  const [targetSupplierId, setTargetSupplierId] = useState(mySuppliers[0]?.id || '');
  const selectedSupplier =
    mySuppliers.find((s) => s.id === (targetSupplierId || mySuppliers[0]?.id)) || mySuppliers[0] || null;

  // Mode 1: Quick Storefront Builder (4-step wizard on one clean screen)
  const [blueprintId, setBlueprintId] = useState(QUICK_BLUEPRINTS[0].id);
  const activeBlueprint = QUICK_BLUEPRINTS.find((b) => b.id === blueprintId) || QUICK_BLUEPRINTS[0];
  const [quickName, setQuickName] = useState(QUICK_BLUEPRINTS[0].defaultNameVi);
  const [quickProvince, setQuickProvince] = useState(QUICK_BLUEPRINTS[0].province);
  const [quickZone, setQuickZone] = useState(QUICK_BLUEPRINTS[0].zone);
  const [quickLayout, setQuickLayout] = useState<StorefrontLayoutStyle>(QUICK_BLUEPRINTS[0].layout);
  const [quickPlan, setQuickPlan] = useState<StorefrontMembershipPlan>('verified_pro');
  const [quickDuration, setQuickDuration] = useState<3 | 6 | 12 | 24 | 36>(12);
  const [quickRetail, setQuickRetail] = useState(true);
  const [quickSeedSamples, setQuickSeedSamples] = useState(true);

  // Mode 2: Membership Plan & Duration Management
  const [managePlan, setManagePlan] = useState<StorefrontMembershipPlan>(
    selectedSupplier?.membershipPlan || 'verified_pro',
  );
  const [manageDuration, setManageDuration] = useState<3 | 6 | 12 | 24 | 36>(
    ([3, 6, 12, 24, 36].includes(selectedSupplier?.membershipDurationMonths || 12)
      ? (selectedSupplier?.membershipDurationMonths as 3 | 6 | 12 | 24 | 36)
      : 12),
  );

  // Mode 3: Visual Storefront Customizer + Live Preview
  const [themePreset, setThemePreset] = useState<StorefrontThemePreset>(
    selectedSupplier?.themePreset || 'royal_sapphire',
  );
  const [layoutStyle, setLayoutStyle] = useState<StorefrontLayoutStyle>(
    selectedSupplier?.layoutStyle || 'showcase',
  );
  const [tagline, setTagline] = useState(
    selectedSupplier?.tagline ||
      (isVi ? 'Sản xuất trực tiếp tại Việt Nam · Giao hàng toàn cầu đúng hẹn' : 'Direct Vietnam Manufacturing · Global On-Time Export'),
  );
  const [announcementBar, setAnnouncementBar] = useState(
    selectedSupplier?.announcementBar ||
      (isVi ? 'Ưu đãi đơn đầu tiên giảm 5% FOB · Sẵn hàng xuất cảng Cát Lái & Hải Phòng' : '5% FOB welcome discount on first container · Ready port dispatch'),
  );
  const [heroCtaText, setHeroCtaText] = useState(
    selectedSupplier?.heroCtaText || (isVi ? 'Nhận báo giá FOB trong 2 giờ' : 'Get FOB Quote in 2 Hours'),
  );
  const [coverImage, setCoverImage] = useState(selectedSupplier?.coverImage || PRODUCT_IMAGES.coffee);
  const [customCoverUrl, setCustomCoverUrl] = useState('');
  const [visibleSections, setVisibleSections] = useState<string[]>(
    selectedSupplier?.visibleSections && selectedSupplier.visibleSections.length > 0
      ? selectedSupplier.visibleSections
      : STOREFRONT_SECTION_META.map((s) => s.id),
  );
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  // Mode 4: Product Showcase Manager
  const [showcaseIds, setShowcaseIds] = useState<string[]>(selectedSupplier?.showcaseProductIds || []);
  const [showcaseStyle, setShowcaseStyle] = useState<ShowcaseDisplayStyle>(
    selectedSupplier?.showcaseStyle || 'featured_grid',
  );

  // Mode 5: Bulk CSV Upload
  const [bulkText, setBulkText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync editor fields when switching selectedSupplier
  useEffect(() => {
    if (!selectedSupplier) return;
    setThemePreset(selectedSupplier.themePreset || 'royal_sapphire');
    setLayoutStyle(selectedSupplier.layoutStyle || 'showcase');
    setTagline(
      selectedSupplier.tagline ||
        (isVi ? 'Sản xuất trực tiếp tại Việt Nam · Giao hàng toàn cầu đúng hẹn' : 'Direct Vietnam Manufacturing · Global On-Time Export'),
    );
    setAnnouncementBar(selectedSupplier.announcementBar || '');
    setHeroCtaText(selectedSupplier.heroCtaText || (isVi ? 'Nhận báo giá FOB trong 2 giờ' : 'Get FOB Quote in 2 Hours'));
    setCoverImage(selectedSupplier.coverImage);
    setManagePlan(selectedSupplier.membershipPlan || 'verified_pro');
    const dur = selectedSupplier.membershipDurationMonths || 12;
    setManageDuration(([3, 6, 12, 24, 36].includes(dur) ? dur : 12) as 3 | 6 | 12 | 24 | 36);
    setShowcaseIds(selectedSupplier.showcaseProductIds || []);
    setShowcaseStyle(selectedSupplier.showcaseStyle || 'featured_grid');
    setVisibleSections(
      selectedSupplier.visibleSections && selectedSupplier.visibleSections.length > 0
        ? selectedSupplier.visibleSections
        : STOREFRONT_SECTION_META.map((s) => s.id),
    );
  }, [selectedSupplier?.id, isVi]);

  const supplierProducts = useMemo(
    () => (selectedSupplier ? myProducts.filter((p) => p.supplierId === selectedSupplier.id) : []),
    [myProducts, selectedSupplier],
  );

  const parsedRows = useMemo(
    () => parseBulkText(bulkText, selectedSupplier?.mainCategory || 'agri_coffee'),
    [bulkText, selectedSupplier?.mainCategory],
  );

  const computePlanTotal = (planId: StorefrontMembershipPlan, months: 3 | 6 | 12 | 24 | 36) => {
    const plan = MEMBERSHIP_PLANS.find((p) => p.id === planId) || MEMBERSHIP_PLANS[1];
    const dur = DURATION_OPTIONS.find((d) => d.months === months) || DURATION_OPTIONS[2];
    const gross = plan.monthlyUsd * months;
    const net = Math.round(gross * (1 - dur.discountPct / 100));
    const saved = gross - net;
    return { plan, dur, gross, net, saved, expiresAt: computeExpiryDateIso(months) };
  };

  const quickPricing = computePlanTotal(quickPlan, quickDuration);
  const managePricing = computePlanTotal(managePlan, manageDuration);

  const applyBlueprint = (bp: (typeof QUICK_BLUEPRINTS)[number]) => {
    setBlueprintId(bp.id);
    setQuickName(bp.defaultNameVi);
    setQuickProvince(bp.province);
    setQuickZone(bp.zone);
    setQuickLayout(bp.layout);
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
        themePreset: activeBlueprint.theme,
        layoutStyle: quickLayout,
        tagline: isVi
          ? `${activeBlueprint.labelVi} · Chuẩn xuất khẩu EVFTA / CPTPP`
          : `${activeBlueprint.labelEn} · EVFTA / CPTPP Certified`,
        announcementBar: isVi
          ? 'Ưu đãi đơn container đầu tiên · Hỗ trợ đặt mẫu thử DHL/FedEx trong 48h'
          : 'Welcome first-container offer · 48h DHL/FedEx sample dispatch',
        heroCtaText: isVi ? 'Nhận báo giá FOB trong 2 giờ' : 'Get FOB Quote in 2h',
        membershipPlan: quickPlan,
        membershipDurationMonths: quickDuration,
        membershipExpiresAt: quickPricing.expiresAt,
        coverImage: activeBlueprint.cover,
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
          ? `Đã mở Gian hàng "${created.companyName}" (${quickPricing.plan.nameVi} · ${quickDuration} tháng, hiệu lực tới ${quickPricing.expiresAt})${seededCount > 0 ? ` kèm ${seededCount} sản phẩm mẫu` : ''}!`
          : `Launched Storefront "${created.companyName}" (${quickPricing.plan.nameEn} · ${quickDuration} mos)!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : isVi ? 'Không tạo được gian hàng nhanh.' : 'Quick create failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveMembership = async () => {
    if (!selectedSupplier) return;
    setBusy(true);
    setError(null);
    try {
      await updateSupplierDecoration(selectedSupplier.id, {
        membershipPlan: managePlan,
        membershipDurationMonths: manageDuration,
        membershipExpiresAt: managePricing.expiresAt,
      });
      await onSuccess(
        isVi
          ? `Đã cập nhật gói "${managePricing.plan.nameVi}" (${manageDuration} tháng · hết hạn ${managePricing.expiresAt}) cho ${selectedSupplier.companyName}!`
          : `Updated membership to "${managePricing.plan.nameEn}" (${manageDuration} months) for ${selectedSupplier.companyName}!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : isVi ? 'Không lưu được gói gian hàng.' : 'Plan update failed.');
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
        announcementBar,
        heroCtaText,
        coverImage: customCoverUrl.trim() || coverImage,
        visibleSections,
      });
      await onSuccess(
        isVi
          ? `Đã xuất bản giao diện tùy biến mới cho "${selectedSupplier.companyName}"! Hiển thị ngay trên Danh bạ Nhà máy.`
          : `Published custom storefront design for "${selectedSupplier.companyName}"!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : isVi ? 'Không lưu được tùy biến.' : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveShowcase = async () => {
    if (!selectedSupplier) return;
    setBusy(true);
    setError(null);
    try {
      await updateSupplierDecoration(selectedSupplier.id, {
        showcaseProductIds: showcaseIds,
        showcaseStyle,
      });
      await onSuccess(
        isVi
          ? `Đã lưu Khu trưng bày Showcase (${showcaseIds.length} sản phẩm chủ lực) cho "${selectedSupplier.companyName}"!`
          : `Saved Flagship Product Showcase (${showcaseIds.length} pinned SKUs) for "${selectedSupplier.companyName}"!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : isVi ? 'Không lưu được Showcase.' : 'Showcase save failed.');
    } finally {
      setBusy(false);
    }
  };

  const toggleSection = (sectionId: string) => {
    setVisibleSections((prev) =>
      prev.includes(sectionId) ? prev.filter((id) => id !== sectionId) : [...prev, sectionId],
    );
  };

  const toggleShowcaseProduct = (productId: string) => {
    const maxAllowed =
      (MEMBERSHIP_PLANS.find((p) => p.id === (selectedSupplier?.membershipPlan || 'verified_pro'))?.maxShowcase) || 6;
    setShowcaseIds((prev) => {
      if (prev.includes(productId)) return prev.filter((id) => id !== productId);
      if (prev.length >= maxAllowed) return [...prev.slice(1), productId];
      return [...prev, productId];
    });
  };

  const moveShowcaseItem = (idx: number, dir: -1 | 1) => {
    setShowcaseIds((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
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

  const previewTheme = STOREFRONT_THEMES[themePreset] || STOREFRONT_THEMES.royal_sapphire;
  const activeCoverPreview = customCoverUrl.trim() || coverImage;
  const pinnedProducts = showcaseIds
    .map((id) => supplierProducts.find((p) => p.id === id))
    .filter((p): p is ProductListing => Boolean(p));

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
      {/* Studio Header + 5-Tab Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
            <Store className="w-4 h-4" />
            {isVi ? 'Trung tâm Mở & Tùy biến Gian hàng Doanh nghiệp' : 'Enterprise Storefront Builder & Customizer'}
          </div>
          <h2 className="text-base sm:text-xl font-bold text-[#0F294A]">
            {isVi
              ? '6 Mẫu Gian hàng · Chọn Thời hạn · Tùy biến Trực quan · Showcase Sản phẩm'
              : '6 Storefront Templates · Membership Duration · Live Customizer · Product Showcase'}
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs overflow-x-auto shrink-0">
          {(
            [
              { id: 'quick_create', icon: Rocket, vi: 'Mở Gian hàng', en: 'Launch Store' },
              { id: 'membership', icon: CalendarClock, vi: 'Gói & Thời hạn', en: 'Plans & Term' },
              { id: 'decorate', icon: Palette, vi: 'Tùy biến Trang', en: 'Customizer' },
              { id: 'showcase', icon: Star, vi: 'Showcase SP', en: 'Showcase' },
              { id: 'bulk_upload', icon: Upload, vi: 'Nhập CSV', en: 'Bulk CSV' },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                  active ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{isVi ? tab.vi : tab.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Multi-Storefront Selector (when user owns >= 2 storefronts) */}
      {mySuppliers.length > 1 && mode !== 'quick_create' && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl px-4 py-2.5 text-xs">
          <span className="font-semibold text-[#0F294A]">
            {isVi ? 'Gian hàng đang quản lý:' : 'Active Storefront:'}
          </span>
          <select
            value={selectedSupplier?.id || ''}
            onChange={(e) => setTargetSupplierId(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-[#0F294A]"
          >
            {mySuppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.companyName} ({s.province})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Live Export Readiness Score (0-100) with 1-click optimization jump */}
      {selectedSupplier && mode !== 'quick_create' && (
        <ExportReadinessCard
          supplier={selectedSupplier}
          products={supplierProducts}
          lang={lang}
          compact
          onActionTab={(tab) => setMode(tab)}
        />
      )}

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: MỞ GIAN HÀNG 4 BƯỚC (NGÀNH · MẪU · GÓI & THỜI HẠN · THÔNG TIN) */}
      {/* ================================================================= */}
      {mode === 'quick_create' && (
        <form onSubmit={handleQuickCreate} className="space-y-6">
          {/* Step 1: Industry Blueprint */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[#0F294A]">
              {isVi
                ? '1. Chọn Ngành hàng Chủ lực (tự động điền KCN, cảng xuất, chứng chỉ & ảnh bìa thật)'
                : '1. Select Industry Blueprint (auto-fills ports, industrial zone, certs & studio banner)'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {QUICK_BLUEPRINTS.map((bp) => {
                const active = bp.id === blueprintId;
                return (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => applyBlueprint(bp)}
                    className={`rounded-xl border overflow-hidden text-left transition-all ${
                      active
                        ? 'border-[#1D4ED8] ring-2 ring-[#BFDBFE] bg-[#F8FBFF]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="h-16 w-full bg-slate-100">
                      <SafeImage src={bp.cover} alt={bp.labelVi} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2.5">
                      <div className="text-xs font-bold text-[#0F294A] leading-snug">
                        {isVi ? bp.labelVi : bp.labelEn}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{bp.province}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Choose 1 of 6 Storefront Templates */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[#0F294A]">
              {isVi ? '2. Chọn Mẫu Giao diện Gian hàng (6 mẫu thiết kế chuyên biệt)' : '2. Choose Storefront Template (6 specialized layouts)'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {STOREFRONT_TEMPLATES.map((tpl) => {
                const active = quickLayout === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setQuickLayout(tpl.id)}
                    className={`p-3.5 rounded-xl border text-left space-y-2.5 transition-all ${
                      active
                        ? 'border-[#1D4ED8] bg-[#F8FBFF] shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <TemplateWireframe style={tpl.id} active={active} />
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F294A]">
                          {isVi ? tpl.nameVi : tpl.nameEn}
                        </span>
                        {active && <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />}
                      </div>
                      <div className="text-[11px] text-[#0284C7] font-medium mt-0.5">
                        {isVi ? tpl.tagVi : tpl.tagEn}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                        {isVi ? tpl.descVi : tpl.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Select Membership Plan & Participation Duration */}
          <div className="space-y-3 bg-[#F8FBFF] border border-[#DCE7F7] rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#0F294A]">
                  {isVi ? '3. Chọn Gói Gian hàng & Thời gian Tham gia' : '3. Choose Membership Tier & Participation Term'}
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {isVi
                    ? 'Đăng ký dài hạn giảm ngay đến 40% · Nâng cấp hoặc gia hạn bất cứ lúc nào.'
                    : 'Save up to 40% on multi-year terms · Upgrade or renew anytime.'}
                </p>
              </div>
              {/* Duration Selector */}
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl text-[11px]">
                {DURATION_OPTIONS.map((d) => (
                  <button
                    key={d.months}
                    type="button"
                    onClick={() => setQuickDuration(d.months)}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors whitespace-nowrap ${
                      quickDuration === d.months
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-600 hover:text-[#0F294A]'
                    }`}
                  >
                    {isVi ? d.labelVi : d.labelEn}
                    {d.discountPct > 0 && (
                      <span className={`ml-1 ${quickDuration === d.months ? 'text-sky-200' : 'text-[#0284C7]'}`}>
                        -{d.discountPct}%
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {MEMBERSHIP_PLANS.map((plan) => {
                const active = quickPlan === plan.id;
                const calc = computePlanTotal(plan.id, quickDuration);
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setQuickPlan(plan.id)}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-3 transition-all ${
                      active
                        ? 'border-[#1D4ED8] bg-white ring-2 ring-[#BFDBFE]'
                        : 'border-slate-200 bg-white/80 hover:bg-white'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                          {plan.id === 'gold_global' ? (
                            <Crown className="w-3.5 h-3.5 text-amber-500" />
                          ) : plan.id === 'verified_pro' ? (
                            <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          ) : (
                            <Store className="w-3.5 h-3.5 text-slate-500" />
                          )}
                          {isVi ? plan.nameVi : plan.nameEn}
                        </span>
                        {active && <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />}
                      </div>
                      <div className="text-[11px] font-medium text-[#0284C7]">
                        {isVi ? plan.badgeVi : plan.badgeEn}
                      </div>
                      <div className="pt-1">
                        {plan.monthlyUsd === 0 ? (
                          <div className="text-lg font-bold text-emerald-700">
                            {isVi ? '0₫ / Miễn phí' : '$0 / Free'}
                          </div>
                        ) : (
                          <div>
                            <span className="text-lg font-bold font-mono-num text-[#0F294A]">
                              {formatMoney(calc.net, currency)}
                            </span>
                            <span className="text-[11px] text-slate-500 ml-1">
                              / {quickDuration} {isVi ? 'tháng' : 'mos'}
                            </span>
                            {calc.saved > 0 && (
                              <div className="text-[11px] text-emerald-700 font-medium">
                                {isVi ? `Tiết kiệm ${formatMoney(calc.saved, currency)}` : `Save ${formatMoney(calc.saved, currency)}`}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <ul className="space-y-1 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                        {(isVi ? plan.featuresVi : plan.featuresEn).map((f) => (
                          <li key={f} className="flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Company Info & Launch */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-[#0F294A]">
              {isVi ? '4. Thông tin Doanh nghiệp & Khởi tạo Ngay' : '4. Factory Identity & Instant Launch'}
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-2 text-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>{isVi ? 'Cấu hình tự động:' : 'Auto-configured:'}</strong>{' '}
                  {activeBlueprint.ports.join(', ')} · {activeBlueprint.certs.join(' · ')}
                </span>
                <span className="font-mono-num text-[#1D4ED8] font-semibold">
                  {isVi ? `Hiệu lực đến: ${quickPricing.expiresAt}` : `Valid until: ${quickPricing.expiresAt}`}
                </span>
              </div>
              <div className="flex flex-wrap gap-5 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quickRetail}
                    onChange={(e) => setQuickRetail(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>{isVi ? 'Bật sẵn kênh bán lẻ VietExpress' : 'Enable VietExpress Retail'}</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quickSeedSamples}
                    onChange={(e) => setQuickSeedSamples(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>
                    {isVi
                      ? 'Tạo sẵn sản phẩm mẫu để mở bán ngay lập tức'
                      : 'Pre-populate starter listings immediately'}
                  </span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-xs sm:text-sm font-semibold text-white vs-btn-royal rounded-xl disabled:opacity-50"
            >
              <Rocket className="w-4 h-4" />
              {busy
                ? isVi
                  ? 'Đang khởi tạo gian hàng...'
                  : 'Launching storefront...'
                : isVi
                  ? `Mở Gian hàng Ngay (${quickPricing.plan.nameVi} · ${quickDuration} tháng)`
                  : `Launch Storefront (${quickPricing.plan.nameEn} · ${quickDuration} mos)`}
            </button>
          </div>
        </form>
      )}

      {/* ================================================================= */}
      {/* TAB 2: QUẢN LÝ GÓI & THỜI HẠN THAM GIA                             */}
      {/* ================================================================= */}
      {mode === 'membership' && (
        <div className="space-y-5">
          {!selectedSupplier ? (
            <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-3">
              <p className="text-xs sm:text-sm text-slate-600">
                {isVi
                  ? 'Hãy khởi tạo gian hàng đầu tiên ở tab "Mở Gian hàng" để quản lý gói và thời hạn tham gia.'
                  : 'Launch your first storefront in the "Launch Store" tab to manage membership terms.'}
              </p>
              <button
                type="button"
                onClick={() => setMode('quick_create')}
                className="px-4 py-2 text-xs font-semibold text-white vs-btn-royal rounded-lg"
              >
                {isVi ? 'Mở Gian hàng Ngay' : 'Launch Storefront'}
              </button>
            </div>
          ) : (
            <>
              {/* Current Membership Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FBFF] border border-[#DCE7F7] rounded-2xl p-4 text-xs">
                <div>
                  <span className="text-slate-500 block">{isVi ? 'Gói hiện tại của gian hàng' : 'Current Storefront Plan'}</span>
                  <div className="mt-1 text-base font-bold text-[#0F294A]">
                    {isVi
                      ? MEMBERSHIP_PLANS.find((p) => p.id === (selectedSupplier.membershipPlan || 'verified_pro'))?.nameVi
                      : MEMBERSHIP_PLANS.find((p) => p.id === (selectedSupplier.membershipPlan || 'verified_pro'))?.nameEn}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 block">{isVi ? 'Thời hạn đã đăng ký' : 'Active Term'}</span>
                  <div className="mt-1 text-base font-bold font-mono-num text-[#1D4ED8]">
                    {selectedSupplier.membershipDurationMonths || 12} {isVi ? 'tháng' : 'months'}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 block">{isVi ? 'Ngày hết hạn hiệu lực' : 'Valid Through'}</span>
                  <div className="mt-1 text-base font-bold font-mono-num text-emerald-700">
                    {selectedSupplier.membershipExpiresAt || computeExpiryDateIso(12)}
                  </div>
                </div>
              </div>

              {/* Duration Selector */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#0F294A] block">
                  {isVi ? 'Chọn thời hạn gia hạn / nâng cấp (càng dài ưu đãi càng lớn):' : 'Select renewal / upgrade duration:'}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  {DURATION_OPTIONS.map((d) => {
                    const active = manageDuration === d.months;
                    return (
                      <button
                        key={d.months}
                        type="button"
                        onClick={() => setManageDuration(d.months)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          active
                            ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#0F294A]'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-bold">{isVi ? d.labelVi : d.labelEn}</div>
                        <div className="text-[11px] text-[#0284C7] font-medium mt-0.5">
                          {isVi ? d.perkVi : d.perkEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Plan Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {MEMBERSHIP_PLANS.map((plan) => {
                  const active = managePlan === plan.id;
                  const calc = computePlanTotal(plan.id, manageDuration);
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setManagePlan(plan.id)}
                      className={`p-4 rounded-xl border text-left space-y-3 transition-all ${
                        active
                          ? 'border-[#1D4ED8] bg-[#F8FBFF] ring-2 ring-[#BFDBFE]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#0F294A]">
                          {isVi ? plan.nameVi : plan.nameEn}
                        </span>
                        {active && <CheckCircle2 className="w-4 h-4 text-[#1D4ED8]" />}
                      </div>
                      <div className="text-lg font-bold font-mono-num text-[#1D4ED8]">
                        {plan.monthlyUsd === 0
                          ? isVi
                            ? 'Miễn phí'
                            : 'Free'
                          : `${formatMoney(calc.net, currency)} / ${manageDuration} ${isVi ? 'tháng' : 'mos'}`}
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {(isVi ? plan.featuresVi : plan.featuresEn).map((f) => (
                          <li key={f} className="flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                <div className="text-xs text-slate-600">
                  {isVi ? 'Hiệu lực mới sau khi lưu:' : 'New expiration date:'}{' '}
                  <strong className="font-mono-num text-[#0F294A]">{managePricing.expiresAt}</strong>
                  {managePricing.saved > 0 && (
                    <span className="ml-2 text-emerald-700 font-semibold">
                      ({isVi ? `Tiết kiệm ${formatMoney(managePricing.saved, currency)}` : `Saved ${formatMoney(managePricing.saved, currency)}`})
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveMembership}
                  className="px-5 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl disabled:opacity-50"
                >
                  {busy
                    ? isVi
                      ? 'Đang cập nhật gói...'
                      : 'Updating plan...'
                    : isVi
                      ? 'Xác nhận Cập nhật Gói & Thời hạn'
                      : 'Confirm Plan & Duration'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: TÙY BIẾN GIAO DIỆN GIAN HÀNG + XEM TRƯỚC TRỰC TIẾP         */}
      {/* ================================================================= */}
      {mode === 'decorate' && (
        <div className="space-y-4">
          {!selectedSupplier ? (
            <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-3">
              <p className="text-xs sm:text-sm text-slate-600">
                {isVi
                  ? 'Bạn chưa có gian hàng nào để tùy biến. Hãy tạo gian hàng trong 1 chạm ở tab "Mở Gian hàng"!'
                  : 'Create your factory storefront first in the Launch Store tab.'}
              </p>
              <button
                type="button"
                onClick={() => setMode('quick_create')}
                className="px-4 py-2 text-xs font-semibold text-white vs-btn-royal rounded-lg"
              >
                {isVi ? 'Chuyển sang Mở Gian hàng' : 'Open Storefront Builder'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Column: Deep Customization Controls */}
              <div className="xl:col-span-6 space-y-4 text-xs">
                {/* 6 Storefront Templates */}
                <div className="space-y-1.5">
                  <span className="font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                    <LayoutTemplate className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    {isVi ? 'Mẫu Bố cục Gian hàng (6 phong cách)' : 'Storefront Layout Template (6 styles)'}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {STOREFRONT_TEMPLATES.map((tpl) => {
                      const active = layoutStyle === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setLayoutStyle(tpl.id)}
                          className={`p-2 rounded-xl border text-left space-y-1.5 transition-all ${
                            active
                              ? 'border-[#1D4ED8] bg-[#EFF6FF] font-semibold'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <TemplateWireframe style={tpl.id} active={active} />
                          <div className="text-[11px] font-bold text-[#0F294A] truncate">
                            {isVi ? tpl.nameVi : tpl.nameEn}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Brand Color Themes */}
                <div className="space-y-1.5">
                  <span className="font-bold text-[#0F294A] block">
                    {isVi ? 'Bảng màu Thương hiệu' : 'Storefront Color Theme'}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {DISPLAYED_THEMES.map((key) => {
                      const item = STOREFRONT_THEMES[key];
                      const active = themePreset === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setThemePreset(key)}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-colors ${
                            active ? 'border-[#1D4ED8] bg-[#EFF6FF] font-semibold' : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                            style={{ backgroundColor: item.swatch }}
                          />
                          <span className="truncate text-[11px] text-[#0F294A]">
                            {isVi ? item.labelVi : item.labelEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Announcement Bar + Tagline + CTA Button */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block sm:col-span-2">
                    <span className="font-semibold text-slate-700 block mb-1">
                      {isVi ? 'Thanh Thông báo Nổi bật đầu trang (Announcement Bar)' : 'Top Announcement Bar'}
                    </span>
                    <input
                      type="text"
                      maxLength={180}
                      value={announcementBar}
                      onChange={(e) => setAnnouncementBar(e.target.value)}
                      placeholder={isVi ? 'VD: Ưu đãi giảm 5% FOB cho đơn hàng đầu tiên trong tháng này' : 'e.g. 5% FOB welcome offer on first order'}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </label>
                  <label className="block">
                    <span className="font-semibold text-slate-700 block mb-1">
                      {isVi ? 'Khẩu hiệu Bìa gian hàng' : 'Hero Tagline'}
                    </span>
                    <input
                      type="text"
                      maxLength={160}
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </label>
                  <label className="block">
                    <span className="font-semibold text-slate-700 block mb-1">
                      {isVi ? 'Chữ nút Kêu gọi hành động (CTA)' : 'Primary Hero CTA Label'}
                    </span>
                    <input
                      type="text"
                      maxLength={60}
                      value={heroCtaText}
                      onChange={(e) => setHeroCtaText(e.target.value)}
                      placeholder={isVi ? 'Nhận báo giá FOB trong 2 giờ' : 'Get FOB Quote in 2h'}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </label>
                </div>

                {/* Cover Banner Picker (14 Real Vietnam Photos + Custom URL) */}
                <div className="space-y-1.5">
                  <span className="font-bold text-[#0F294A] block">
                    {isVi ? 'Ảnh Bìa Gian hàng (14 ảnh thật hoặc dán link ảnh riêng)' : 'Storefront Banner (14 real photos or custom URL)'}
                  </span>
                  <div className="grid grid-cols-7 gap-1.5">
                    {COVER_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setCoverImage(preset.url);
                          setCustomCoverUrl('');
                        }}
                        className={`relative rounded-lg overflow-hidden aspect-[4/3] border-2 transition-all ${
                          activeCoverPreview === preset.url ? 'border-[#1D4ED8] scale-105' : 'border-transparent opacity-85 hover:opacity-100'
                        }`}
                        title={preset.labelVi}
                      >
                        <SafeImage src={preset.url} alt={preset.labelVi} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                  <input
                    type="url"
                    maxLength={300}
                    value={customCoverUrl}
                    onChange={(e) => setCustomCoverUrl(e.target.value)}
                    placeholder={isVi ? 'Hoặc dán đường dẫn ảnh nhà xưởng riêng (https://...)' : 'Or paste custom factory image URL (https://...)'}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                {/* Section Visibility Toggles */}
                <div className="space-y-1.5">
                  <span className="font-bold text-[#0F294A] block">
                    {isVi ? 'Bật / Tắt các Khối Hiển thị trên Trang Gian hàng' : 'Show / Hide Storefront Page Modules'}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {STOREFRONT_SECTION_META.map((sec) => {
                      const shown = visibleSections.includes(sec.id);
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => toggleSection(sec.id)}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors ${
                            shown
                              ? 'border-[#93C5FD] bg-[#F8FBFF] text-[#0F294A]'
                              : 'border-slate-200 bg-slate-50 text-slate-400'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold truncate">
                              {isVi ? sec.labelVi : sec.labelEn}
                            </div>
                          </div>
                          {shown ? (
                            <Eye className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveDecoration}
                  className="w-full sm:w-auto px-6 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl disabled:opacity-50"
                >
                  {busy
                    ? isVi
                      ? 'Đang xuất bản...'
                      : 'Publishing...'
                    : isVi
                      ? 'Lưu & Xuất bản Giao diện Gian hàng'
                      : 'Save & Publish Storefront Design'}
                </button>
              </div>

              {/* Right Column: Live Interactive Desktop / Mobile Preview */}
              <div className="xl:col-span-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F294A]">
                    {isVi ? 'Xem trước Trực tiếp Trang Gian hàng' : 'Live Storefront Preview'}
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold ${
                        previewDevice === 'desktop' ? 'bg-white text-[#0F294A] shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      <Monitor className="w-3 h-3" />
                      Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold ${
                        previewDevice === 'mobile' ? 'bg-white text-[#0F294A] shadow-xs' : 'text-slate-500'
                      }`}
                    >
                      <Smartphone className="w-3 h-3" />
                      Mobile
                    </button>
                  </div>
                </div>

                <div
                  className={`mx-auto rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-[0_10px_30px_rgba(15,41,74,0.08)] transition-all ${
                    previewDevice === 'mobile' ? 'max-w-[360px]' : 'w-full'
                  }`}
                >
                  {/* Announcement Bar Preview */}
                  {announcementBar.trim() && (
                    <div className="px-4 py-1.5 bg-[#EFF6FF] border-b border-[#BFDBFE] text-[11px] font-medium text-[#1D4ED8] text-center truncate">
                      {announcementBar}
                    </div>
                  )}

                  {/* Hero Preview */}
                  <div className={`${previewTheme.bgClass} ${previewTheme.textClass} p-4 sm:p-5 space-y-3`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className={`font-semibold ${previewTheme.accentClass}`}>
                        {CATEGORY_LABELS[lang][selectedSupplier.mainCategory]} · {selectedSupplier.province}
                      </span>
                      <span className="font-mono-num opacity-85">
                        {isVi
                          ? `${selectedSupplier.membershipDurationMonths || 12}T · ${STOREFRONT_TEMPLATES.find((t) => t.id === layoutStyle)?.nameVi}`
                          : `${selectedSupplier.membershipDurationMonths || 12}M · ${layoutStyle}`}
                      </span>
                    </div>

                    <div className={`grid gap-3 items-center ${previewDevice === 'mobile' ? 'grid-cols-1' : 'grid-cols-12'}`}>
                      <div className={previewDevice === 'mobile' ? '' : 'col-span-7 space-y-2'}>
                        <div className="text-base sm:text-lg font-bold leading-snug">
                          {selectedSupplier.companyName}
                        </div>
                        <p className="text-xs opacity-90 line-clamp-2">{tagline}</p>
                        <div className="pt-1 flex flex-wrap gap-2">
                          <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white text-[#0F294A]">
                            {heroCtaText || (isVi ? 'Nhận báo giá FOB' : 'Request FOB Quote')}
                          </span>
                        </div>
                      </div>
                      <div className={previewDevice === 'mobile' ? 'h-32' : 'col-span-5 h-28'}>
                        <SafeImage
                          src={activeCoverPreview}
                          alt={selectedSupplier.companyName}
                          className="w-full h-full object-cover rounded-xl border border-white/25"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Active Sections Stack Preview */}
                  <div className="p-4 space-y-3 bg-[#F8FAFC] text-[11px]">
                    {visibleSections.includes('product_showcase') && (
                      <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#0F294A] inline-flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            {isVi ? 'Sản phẩm Chủ lực (Showcase)' : 'Flagship Showcase'}
                          </span>
                          <span className="text-slate-400">
                            {pinnedProducts.length > 0 ? `${pinnedProducts.length} SKU` : isVi ? 'Tự động lấy SP nổi bật' : 'Auto featured'}
                          </span>
                        </div>
                        <div className={`grid gap-2 ${previewDevice === 'mobile' ? 'grid-cols-2' : 'grid-cols-3'}`}>
                          {(pinnedProducts.length > 0 ? pinnedProducts : supplierProducts).slice(0, 3).map((p) => (
                            <div key={p.id} className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                              <div className="h-14 bg-slate-100">
                                <SafeImage src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                              </div>
                              <div className="p-1.5">
                                <div className="font-semibold text-[#0F294A] truncate">{p.title}</div>
                                <div className="text-[10px] font-mono-num text-[#1D4ED8]">
                                  {formatMoney(p.fobPriceMinUsd, currency)}
                                </div>
                              </div>
                            </div>
                          ))}
                          {supplierProducts.length === 0 && (
                            <div className="col-span-full py-3 text-center text-slate-400">
                              {isVi ? 'Thêm sản phẩm ở tab Showcase hoặc Nhập CSV để hiển thị tại đây' : 'Add listings to preview here'}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {STOREFRONT_SECTION_META.filter((s) => visibleSections.includes(s.id) && s.id !== 'product_showcase').map((s) => (
                        <span
                          key={s.id}
                          className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-medium text-slate-600"
                        >
                          ✓ {isVi ? s.labelVi : s.labelEn}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: SHOWCASE SẢN PHẨM CHỦ LỰC (GHIM & SẮP XẾP TỐI ĐA 6 SP)      */}
      {/* ================================================================= */}
      {mode === 'showcase' && (
        <div className="space-y-5">
          {!selectedSupplier ? (
            <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-3">
              <p className="text-xs sm:text-sm text-slate-600">
                {isVi
                  ? 'Hãy khởi tạo gian hàng trước khi thiết lập khu trưng bày sản phẩm Showcase.'
                  : 'Create a storefront first before curating your Product Showcase.'}
              </p>
              <button
                type="button"
                onClick={() => setMode('quick_create')}
                className="px-4 py-2 text-xs font-semibold text-white vs-btn-royal rounded-lg"
              >
                {isVi ? 'Mở Gian hàng Ngay' : 'Launch Storefront'}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    {isVi
                      ? `Ghim Sản phẩm Chủ lực lên Đầu Trang Gian hàng (${showcaseIds.length}/6)`
                      : `Pin Flagship Products to Storefront Top Showcase (${showcaseIds.length}/6)`}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {isVi
                      ? 'Chọn tối đa 6 sản phẩm đẹp nhất, sắp xếp thứ tự ưu tiên và chọn kiểu hiển thị Showcase.'
                      : 'Select up to 6 hero SKUs, adjust display order, and choose your Showcase presentation layout.'}
                  </p>
                </div>

                {/* Showcase Presentation Style */}
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs shrink-0">
                  {(
                    [
                      { id: 'featured_grid', vi: 'Lưới nổi bật', en: 'Hero Grid' },
                      { id: 'editorial_split', vi: 'Tạp chí lớn', en: 'Editorial' },
                      { id: 'wholesale_table', vi: 'Bảng giá Sỉ', en: 'FOB Table' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setShowcaseStyle(st.id)}
                      className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap ${
                        showcaseStyle === st.id ? 'bg-white text-[#0F294A] shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {isVi ? st.vi : st.en}
                    </button>
                  ))}
                </div>
              </div>

              {supplierProducts.length === 0 ? (
                <div className="p-6 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl text-center space-y-3">
                  <p className="text-xs sm:text-sm text-slate-600">
                    {isVi
                      ? `Gian hàng "${selectedSupplier.companyName}" chưa có sản phẩm nào. Bạn có thể nạp nhanh sản phẩm ở tab "Nhập CSV" hoặc biểu mẫu bên dưới!`
                      : `No products yet for "${selectedSupplier.companyName}". Upload products in the Bulk CSV tab first!`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setMode('bulk_upload')}
                    className="px-4 py-2 text-xs font-semibold text-white vs-btn-royal rounded-lg"
                  >
                    {isVi ? 'Chuyển sang Nhập nhanh CSV' : 'Open Bulk CSV Upload'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Available Products Picker */}
                  <div className="lg:col-span-7 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-700">
                      {isVi ? `Kho sản phẩm của gian hàng (${supplierProducts.length} mã):` : `Storefront Catalog (${supplierProducts.length} SKUs):`}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                      {supplierProducts.map((p) => {
                        const pinned = showcaseIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => toggleShowcaseProduct(p.id)}
                            className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all ${
                              pinned
                                ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                                : 'border-slate-200 bg-white hover:bg-slate-50'
                            }`}
                          >
                            <div className="w-14 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                              <SafeImage src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-[#0F294A] line-clamp-2">{p.title}</div>
                              <div className="text-[11px] font-mono-num text-[#1D4ED8] mt-0.5">
                                FOB {formatMoney(p.fobPriceMinUsd, currency)} · MOQ {p.moq} {p.unit}
                              </div>
                            </div>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${pinned ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-400'}`}>
                              <Star className="w-3.5 h-3.5" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pinned Showcase Order List */}
                  <div className="lg:col-span-5 bg-[#F8FBFF] border border-[#DCE7F7] rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                        <LayoutGrid className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        {isVi ? 'Thứ tự Hiển thị Showcase' : 'Pinned Showcase Order'}
                      </span>
                      <span className="text-[11px] font-mono-num text-[#0284C7] font-semibold">
                        {pinnedProducts.length} / 6
                      </span>
                    </div>

                    {pinnedProducts.length === 0 ? (
                      <p className="text-xs text-slate-500 py-8 text-center">
                        {isVi
                          ? 'Nhấp vào sản phẩm bên trái để ghim lên Khu trưng bày nổi bật của gian hàng.'
                          : 'Click any product on the left to pin it to your Flagship Showcase.'}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {pinnedProducts.map((p, idx) => (
                          <div
                            key={p.id}
                            className="flex items-center gap-2.5 p-2 bg-white border border-slate-200 rounded-xl text-xs"
                          >
                            <span className="w-5 h-5 rounded-md bg-[#EFF6FF] text-[#1D4ED8] font-mono-num font-bold text-[11px] flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <SafeImage src={p.imageUrl} alt={p.title} className="w-9 h-9 rounded-lg object-cover shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-[#0F294A] truncate">{p.title}</div>
                              <div className="text-[10px] font-mono-num text-slate-500">
                                {formatMoney(p.fobPriceMinUsd, currency)} / {p.unit}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveShowcaseItem(idx, -1)}
                                disabled={idx === 0}
                                className="p-1 rounded hover:bg-slate-100 disabled:opacity-30"
                                title={isVi ? 'Đưa lên' : 'Move up'}
                              >
                                <ArrowUp className="w-3.5 h-3.5 text-slate-600" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveShowcaseItem(idx, 1)}
                                disabled={idx === pinnedProducts.length - 1}
                                className="p-1 rounded hover:bg-slate-100 disabled:opacity-30"
                                title={isVi ? 'Đưa xuống' : 'Move down'}
                              >
                                <ArrowDown className="w-3.5 h-3.5 text-slate-600" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSaveShowcase}
                      className="w-full py-2.5 px-4 text-xs font-semibold text-white vs-btn-royal rounded-xl disabled:opacity-50"
                    >
                      {busy
                        ? isVi
                          ? 'Đang lưu Showcase...'
                          : 'Saving Showcase...'
                        : isVi
                          ? 'Lưu & Hiển thị Showcase lên Gian hàng'
                          : 'Save & Publish Product Showcase'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: FAST BULK PRODUCT DATA UPLOAD (CSV / EXCEL PASTE)          */}
      {/* ================================================================= */}
      {mode === 'bulk_upload' && (
        <div className="space-y-4">
          {!selectedSupplier ? (
            <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-2.5">
              <p className="text-xs sm:text-sm text-slate-600">
                {isVi
                  ? 'Hãy khởi tạo gian hàng nhà máy trước khi tải lên bảng sản phẩm hàng loạt.'
                  : 'Create a factory storefront first before bulk uploading products.'}
              </p>
              <button
                type="button"
                onClick={() => setMode('quick_create')}
                className="px-4 py-2 text-xs font-semibold text-white vs-btn-royal rounded-lg"
              >
                {isVi ? 'Mở Gian hàng Ngay' : 'Open Storefront Builder'}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-600">
                  {isVi ? 'Tải dữ liệu vào gian hàng:' : 'Target storefront:'}{' '}
                  <strong className="text-[#0F294A]">{selectedSupplier.companyName}</strong>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsvTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-slate-100 rounded-lg hover:bg-slate-200"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isVi ? 'Tải tệp mẫu Excel (.csv)' : 'Download CSV Template'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkText(SAMPLE_CSV_TEMPLATE)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE]"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    {isVi ? 'Nạp thử 4 sản phẩm mẫu' : 'Load 4 Sample Rows'}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white vs-btn-royal rounded-lg"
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
                  className="w-full px-3 py-2 text-xs font-mono-num bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-none focus:border-[#1D4ED8]"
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
                      className="px-4 py-2 text-xs font-semibold text-white vs-btn-royal rounded-lg disabled:opacity-50"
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

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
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
                            <td className="py-2 px-3 font-semibold text-[#0F294A]">{row.title}</td>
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
                            <td className="py-2 px-3 font-mono-num text-right font-semibold text-[#0F294A]">
                              {formatMoney(row.tier1PriceUsd, currency)}
                            </td>
                            <td className="py-2 px-3 font-mono-num text-right text-[#1D4ED8] font-semibold">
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
