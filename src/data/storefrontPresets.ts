import type {
  StorefrontLayoutStyle,
  StorefrontMembershipPlan,
  StorefrontThemePreset,
} from '../types';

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
