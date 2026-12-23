/**
 * VietSource Global — Structured Vietnam Export Master Data (V5.6 Public Reference)
 * Covers all 18 priority Vietnam export industries plus reusable units, MOQ tiers,
 * Incoterms, certifications, markets, factory clusters, packaging, OEM/ODM, and trade services.
 *
 * PROVENANCE NOTICE: Public industry reference taxonomy only. Contains zero fabricated
 * verified businesses, certificates, reviews, or actual transaction volumes.
 */

export interface MasterIndustryItem {
  id: string;
  code: string;
  vi: string;
  en: string;
  hsChapters: string[];
  primaryRegions: string[];
  typicalCertifications: string[];
  typicalUnits: string[];
  typicalMoqNote: string;
  exportMarkets: string[];
  oemReady: boolean;
  mappedCategory:
    | 'agri_coffee'
    | 'wood_furniture'
    | 'garment_textile'
    | 'cnc_electronics'
    | 'ceramics_craft'
    | 'packaging_logistics';
}

export const VIETNAM_18_INDUSTRIES: MasterIndustryItem[] = [
  {
    id: 'agriculture',
    code: 'IND-01',
    vi: 'Nông sản & Trái cây',
    en: 'Agriculture',
    hsChapters: ['07', '08', '20'],
    primaryRegions: ['Mekong Delta', 'Lâm Đồng', 'Tây Ninh'],
    typicalCertifications: ['GlobalGAP', 'VietGAP', 'HACCP', 'Phytosanitary'],
    typicalUnits: ['kg', 'MT', 'carton', 'container_20GP'],
    typicalMoqNote: '1–5 MT (trial) / 1 container 20GP',
    exportMarkets: ['EU', 'US', 'Japan', 'South Korea', 'China'],
    oemReady: true,
    mappedCategory: 'agri_coffee',
  },
  {
    id: 'coffee_tea',
    code: 'IND-02',
    vi: 'Cà phê & Trà',
    en: 'Coffee and Tea',
    hsChapters: ['0901', '0902'],
    primaryRegions: ['Đắk Lắk', 'Lâm Đồng', 'Gia Lai', 'Thái Nguyên'],
    typicalCertifications: ['Rainforest Alliance', 'Fairtrade', 'EUDR Traceable', 'ISO 22000', 'FDA'],
    typicalUnits: ['kg', 'bag_60kg', 'MT', 'pouch'],
    typicalMoqNote: '500 bags (private label) / 18–20 MT (green beans)',
    exportMarkets: ['EU', 'US', 'Japan', 'South Korea', 'Middle East'],
    oemReady: true,
    mappedCategory: 'agri_coffee',
  },
  {
    id: 'food_beverages',
    code: 'IND-03',
    vi: 'Thực phẩm & Đồ uống',
    en: 'Food and Beverages',
    hsChapters: ['19', '20', '21', '22'],
    primaryRegions: ['Ho Chi Minh City', 'Bình Dương', 'Long An'],
    typicalCertifications: ['HACCP', 'BRC', 'Halal', 'FDA', 'ISO 22000'],
    typicalUnits: ['carton', 'case', 'can', 'bottle'],
    typicalMoqNote: '500–2,000 cartons per SKU',
    exportMarkets: ['US', 'EU', 'Japan', 'ASEAN', 'Australia'],
    oemReady: true,
    mappedCategory: 'agri_coffee',
  },
  {
    id: 'seafood',
    code: 'IND-04',
    vi: 'Thủy hải sản',
    en: 'Seafood',
    hsChapters: ['03', '16'],
    primaryRegions: ['Cà Mau', 'Bạc Liêu', 'Cần Thơ', 'Khánh Hòa'],
    typicalCertifications: ['ASC', 'BAP', 'HACCP', 'EU Code', 'Halal'],
    typicalUnits: ['kg', 'MT', 'master_carton', 'container_40RF'],
    typicalMoqNote: '10 MT / 1x40RF reefer container',
    exportMarkets: ['US', 'EU', 'Japan', 'South Korea', 'Australia'],
    oemReady: true,
    mappedCategory: 'agri_coffee',
  },
  {
    id: 'rice_grains',
    code: 'IND-05',
    vi: 'Gạo & Ngũ cốc',
    en: 'Rice and Grains',
    hsChapters: ['1006', '1005', '11'],
    primaryRegions: ['Sóc Trăng', 'An Giang', 'Đồng Tháp', 'Cần Thơ'],
    typicalCertifications: ['ISO 22000', 'HACCP', 'Phytosanitary', 'USDA Organic'],
    typicalUnits: ['bag_5kg', 'bag_25kg', 'bag_50kg', 'MT'],
    typicalMoqNote: '1x20GP (20–25 MT)',
    exportMarkets: ['EU', 'Philippines', 'Japan', 'US', 'Middle East'],
    oemReady: true,
    mappedCategory: 'agri_coffee',
  },
  {
    id: 'spices',
    code: 'IND-06',
    vi: 'Gia vị, Tiêu & Hạt điều',
    en: 'Spices',
    hsChapters: ['0801', '0904', '0906', '0908'],
    primaryRegions: ['Bình Phước', 'Đắk Nông', 'Yên Bái', 'Lào Cai'],
    typicalCertifications: ['BRC', 'HACCP', 'USDA Organic', 'Kosher', 'FDA'],
    typicalUnits: ['kg', 'carton_22_68kg', 'bag_50kg', 'MT'],
    typicalMoqNote: '1–5 MT mixed SKUs',
    exportMarkets: ['US', 'EU', 'India', 'Middle East', 'Japan'],
    oemReady: true,
    mappedCategory: 'agri_coffee',
  },
  {
    id: 'furniture_wood',
    code: 'IND-07',
    vi: 'Nội thất & Sản phẩm Gỗ',
    en: 'Furniture and Wood Products',
    hsChapters: ['44', '94'],
    primaryRegions: ['Bình Dương', 'Đồng Nai', 'Bình Định', 'Bắc Ninh'],
    typicalCertifications: ['FSC', 'EUDR Traceable', 'CARB P2', 'ISO 9001', 'BSCI'],
    typicalUnits: ['set', 'pcs', 'CBM', 'container_40HC'],
    typicalMoqNote: '50–100 sets or 1x40HC mixed container',
    exportMarkets: ['US', 'EU', 'UK', 'Japan', 'Australia'],
    oemReady: true,
    mappedCategory: 'wood_furniture',
  },
  {
    id: 'textiles_garments',
    code: 'IND-08',
    vi: 'Dệt may & Trang phục',
    en: 'Textiles and Garments',
    hsChapters: ['52', '54', '61', '62'],
    primaryRegions: ['Ho Chi Minh City', 'Nam Định', 'Hưng Yên', 'Bình Dương'],
    typicalCertifications: ['OEKO-TEX', 'GOTS', 'BSCI', 'WRAP', 'GRS'],
    typicalUnits: ['pcs', 'dozen', 'meter', 'roll'],
    typicalMoqNote: '150–500 pcs per style/color',
    exportMarkets: ['US', 'EU', 'Japan', 'South Korea', 'Canada'],
    oemReady: true,
    mappedCategory: 'garment_textile',
  },
  {
    id: 'footwear',
    code: 'IND-09',
    vi: 'Giày dép & Da giày',
    en: 'Footwear',
    hsChapters: ['64', '42'],
    primaryRegions: ['Đồng Nai', 'Bình Dương', 'Long An', 'Hải Phòng'],
    typicalCertifications: ['SA8000', 'BSCI', 'ISO 9001', 'REACH'],
    typicalUnits: ['pair', 'carton', 'container_40HC'],
    typicalMoqNote: '300–1,000 pairs per model',
    exportMarkets: ['US', 'EU', 'Japan', 'UK', 'Australia'],
    oemReady: true,
    mappedCategory: 'garment_textile',
  },
  {
    id: 'packaging',
    code: 'IND-10',
    vi: 'Bao bì & In ấn Xuất khẩu',
    en: 'Packaging',
    hsChapters: ['39', '48', '49'],
    primaryRegions: ['Ho Chi Minh City', 'Bình Dương', 'Bắc Ninh', 'Hải Dương'],
    typicalCertifications: ['FSC', 'ISO 9001', 'ISO 14001', 'Food Contact FDA/EU'],
    typicalUnits: ['pcs', 'roll', 'carton', 'pallet'],
    typicalMoqNote: '1,000–5,000 pcs printed',
    exportMarkets: ['EU', 'US', 'Japan', 'ASEAN', 'Australia'],
    oemReady: true,
    mappedCategory: 'packaging_logistics',
  },
  {
    id: 'handicrafts',
    code: 'IND-11',
    vi: 'Thủ công Mỹ nghệ & Gốm sứ',
    en: 'Handicrafts',
    hsChapters: ['46', '69', '96'],
    primaryRegions: ['Hà Nội (Bát Tràng)', 'Nam Định', 'Quảng Nam', 'Bình Dương'],
    typicalCertifications: ['FDA Food Safe', 'LFGB', 'FSC', 'ISO 9001'],
    typicalUnits: ['pcs', 'set', 'carton', 'CBM'],
    typicalMoqNote: '100–300 pcs per design',
    exportMarkets: ['US', 'EU', 'Japan', 'Australia', 'UK'],
    oemReady: true,
    mappedCategory: 'ceramics_craft',
  },
  {
    id: 'cosmetics_personal_care',
    code: 'IND-12',
    vi: 'Mỹ phẩm & Chăm sóc cá nhân',
    en: 'Cosmetics and Personal Care',
    hsChapters: ['33', '34'],
    primaryRegions: ['Ho Chi Minh City', 'Bình Dương', 'Hà Nội'],
    typicalCertifications: ['CGMP-ASEAN', 'ISO 22716', 'Halal', 'Dermatology Test'],
    typicalUnits: ['bottle', 'jar', 'box', 'carton'],
    typicalMoqNote: '1,000–3,000 units private label',
    exportMarkets: ['ASEAN', 'Japan', 'South Korea', 'EU', 'US'],
    oemReady: true,
    mappedCategory: 'packaging_logistics',
  },
  {
    id: 'industrial_equipment',
    code: 'IND-13',
    vi: 'Thiết bị Công nghiệp & CNC',
    en: 'Industrial Equipment',
    hsChapters: ['73', '84', '90'],
    primaryRegions: ['Bắc Ninh', 'Hải Phòng', 'Đồng Nai', 'Bình Dương'],
    typicalCertifications: ['ISO 9001', 'IATF 16949', 'AS9100', 'CE'],
    typicalUnits: ['pcs', 'assembly', 'set', 'lot'],
    typicalMoqNote: '50–500 precision machined parts',
    exportMarkets: ['Japan', 'US', 'EU', 'South Korea', 'Singapore'],
    oemReady: true,
    mappedCategory: 'cnc_electronics',
  },
  {
    id: 'construction_materials',
    code: 'IND-14',
    vi: 'Vật liệu Xây dựng',
    en: 'Construction Materials',
    hsChapters: ['25', '68', '69', '72'],
    primaryRegions: ['Đồng Nai', 'Vĩnh Phúc', 'Quảng Ninh', 'Thanh Hóa'],
    typicalCertifications: ['CE', 'ASTM', 'ISO 9001', 'ISO 14001'],
    typicalUnits: ['sqm', 'MT', 'pallet', 'container_20GP'],
    typicalMoqNote: '1x20GP container load',
    exportMarkets: ['US', 'Australia', 'EU', 'ASEAN', 'Middle East'],
    oemReady: true,
    mappedCategory: 'ceramics_craft',
  },
  {
    id: 'electronics',
    code: 'IND-15',
    vi: 'Điện tử & Lắp ráp PCBA',
    en: 'Electronics',
    hsChapters: ['85'],
    primaryRegions: ['Bắc Ninh', 'Thái Nguyên', 'Hải Phòng', 'Ho Chi Minh City'],
    typicalCertifications: ['RoHS', 'CE', 'FCC', 'UL', 'ISO 9001'],
    typicalUnits: ['pcs', 'board', 'set', 'carton'],
    typicalMoqNote: '100–1,000 PCBA units',
    exportMarkets: ['US', 'EU', 'Japan', 'South Korea', 'Taiwan'],
    oemReady: true,
    mappedCategory: 'cnc_electronics',
  },
  {
    id: 'renewable_energy',
    code: 'IND-16',
    vi: 'Năng lượng Tái tạo',
    en: 'Renewable Energy',
    hsChapters: ['8541', '8504', '8507'],
    primaryRegions: ['Bắc Giang', 'Bắc Ninh', 'Quảng Ninh', 'Long An'],
    typicalCertifications: ['IEC 61215', 'TÜV', 'UL', 'ISO 14001'],
    typicalUnits: ['panel', 'kW', 'pallet', 'container_40HC'],
    typicalMoqNote: '1 pallet / 1 container 40HC',
    exportMarkets: ['US', 'EU', 'Australia', 'ASEAN'],
    oemReady: true,
    mappedCategory: 'cnc_electronics',
  },
  {
    id: 'office_business_supplies',
    code: 'IND-17',
    vi: 'Văn phòng phẩm & Vật tư DN',
    en: 'Office and Business Supplies',
    hsChapters: ['48', '83', '96'],
    primaryRegions: ['Ho Chi Minh City', 'Bình Dương', 'Hà Nội', 'Đà Nẵng'],
    typicalCertifications: ['FSC', 'ISO 9001', 'REACH', 'EN71'],
    typicalUnits: ['box', 'carton', 'pack', 'set'],
    typicalMoqNote: '500–2,000 packs/boxes',
    exportMarkets: ['Japan', 'EU', 'US', 'ASEAN', 'Australia'],
    oemReady: true,
    mappedCategory: 'packaging_logistics',
  },
  {
    id: 'oem_odm_manufacturing',
    code: 'IND-18',
    vi: 'Gia công OEM / ODM Tổng hợp',
    en: 'OEM / ODM Manufacturing',
    hsChapters: ['39', '48', '61', '84', '85', '94'],
    primaryRegions: ['Bình Dương', 'Đồng Nai', 'Bắc Ninh', 'Hải Phòng', 'Ho Chi Minh City'],
    typicalCertifications: ['ISO 9001', 'BSCI', 'SA8000', 'CE', 'RoHS'],
    typicalUnits: ['pcs', 'set', 'lot', 'container_40HC'],
    typicalMoqNote: 'Depends on tooling, mold & SKU count',
    exportMarkets: ['Global (US, EU, JP, KR, AU, ASEAN)'],
    oemReady: true,
    mappedCategory: 'cnc_electronics',
  },
];

export const MASTER_UNITS_OF_MEASURE = [
  'pcs', 'set', 'pair', 'dozen', 'kg', 'MT', 'bag_5kg', 'bag_25kg', 'bag_60kg',
  'carton', 'master_carton', 'box', 'pack', 'roll', 'meter', 'sqm', 'CBM',
  'pallet', 'container_20GP', 'container_40HC', 'container_40RF',
] as const;

export const MASTER_INCOTERMS = ['EXW', 'FOB', 'CIF', 'DDP'] as const;

export const MASTER_EXPORT_MARKETS = [
  'European Union (EVFTA)',
  'United States',
  'Japan (CPTPP / VJEPA)',
  'South Korea (VKFTA)',
  'United Kingdom (UKVFTA)',
  'Australia & New Zealand',
  'ASEAN',
  'Middle East & GCC',
  'Canada (CPTPP)',
] as const;

export const MASTER_PACKAGING_OPTIONS = [
  'Export 5-ply corrugated carton',
  'Vacuum nitrogen-flushed kraft pouch',
  'ISPM-15 heat-treated wooden pallet',
  'KD flat-pack container-ready box',
  'Bulk FIBC jumbo bag (1 MT)',
  'Custom retail-ready private-label box',
] as const;

export const MASTER_OEM_REQUIREMENTS = [
  'Technical drawing / CAD / STEP / Tech pack',
  'Target unit price & annual volume forecast',
  'Material grade, finish & color Pantone specs',
  'Logo placement, artwork & labeling compliance',
  'Required testing / certification standards',
  'Pre-shipment inspection AQL level',
] as const;

export const MASTER_CERTIFICATIONS = [
  'ISO 9001', 'ISO 14001', 'ISO 22000', 'HACCP', 'BRC', 'FDA', 'CE', 'RoHS',
  'FSC', 'EUDR Traceable', 'CBAM Ready', 'OEKO-TEX', 'GOTS', 'BSCI', 'WRAP',
  'SA8000', 'IATF 16949', 'Halal', 'Rainforest Alliance', 'Fairtrade',
] as const;

export const MASTER_TRADE_SERVICE_CATEGORIES = [
  'Ocean Freight (FCL / LCL)', 'Air Freight & Express', 'Customs Brokerage',
  'Pre-Shipment Inspection (QC)', 'Factory Social Audit', 'Lab Testing & Certification',
  'C/O & Export Documentation', 'Packaging Design & Printing', 'Warehousing & Bonded Hubs',
  'Cold Chain Logistics', 'Translation & Interpretation', 'Sourcing Agent Services',
  'OEM/ODM Engineering & Tooling', 'Photography & Showroom Content', 'Trade Compliance Consulting',
  'Market Entry & Distribution', 'Marine Cargo Insurance (Reference)', 'Legal & Contract Advisory',
  'ERP & Digital Trade Integration',
] as const;

export const MASTER_BUSINESS_ENTITY_TYPES = [
  'direct_manufacturer',
  'oem_odm_factory',
  'exporter',
  'cooperative',
  'distributor',
  'trading_company',
  'brand_owner',
  'service_provider',
  'sourcing_agent',
] as const;

export interface ExportProvinceCluster {
  name: string;
  region: 'North' | 'Central' | 'Central Highlands' | 'South' | 'Mekong Delta';
  nearestPort: string;
  strengths: string[];
}

export const VIETNAM_EXPORT_PROVINCES: ExportProvinceCluster[] = [
  { name: 'Ho Chi Minh City', region: 'South', nearestPort: 'Cát Lái / Cái Mép', strengths: ['IND-03', 'IND-08', 'IND-10', 'IND-12', 'IND-17'] },
  { name: 'Bình Dương', region: 'South', nearestPort: 'Cát Lái / Cái Mép', strengths: ['IND-07', 'IND-08', 'IND-09', 'IND-10', 'IND-13', 'IND-18'] },
  { name: 'Đồng Nai', region: 'South', nearestPort: 'Cái Mép / Cát Lái', strengths: ['IND-07', 'IND-09', 'IND-13', 'IND-14', 'IND-18'] },
  { name: 'Long An', region: 'Mekong Delta', nearestPort: 'Hiệp Phước / Cát Lái', strengths: ['IND-03', 'IND-09', 'IND-16'] },
  { name: 'Đắk Lắk', region: 'Central Highlands', nearestPort: 'Quy Nhơn / Cát Lái', strengths: ['IND-02', 'IND-06'] },
  { name: 'Lâm Đồng', region: 'Central Highlands', nearestPort: 'Cát Lái', strengths: ['IND-01', 'IND-02'] },
  { name: 'Cần Thơ', region: 'Mekong Delta', nearestPort: 'Cần Thơ / Cái Mép', strengths: ['IND-04', 'IND-05'] },
  { name: 'Cà Mau', region: 'Mekong Delta', nearestPort: 'Cà Mau / Cái Mép', strengths: ['IND-04'] },
  { name: 'Bình Định', region: 'Central', nearestPort: 'Quy Nhơn', strengths: ['IND-07'] },
  { name: 'Đà Nẵng', region: 'Central', nearestPort: 'Tiên Sa (Đà Nẵng)', strengths: ['IND-17', 'IND-18'] },
  { name: 'Hà Nội', region: 'North', nearestPort: 'Hải Phòng / Lạch Huyện', strengths: ['IND-11', 'IND-12', 'IND-17'] },
  { name: 'Bắc Ninh', region: 'North', nearestPort: 'Hải Phòng / Lạch Huyện', strengths: ['IND-10', 'IND-13', 'IND-15', 'IND-16'] },
  { name: 'Hải Phòng', region: 'North', nearestPort: 'Lạch Huyện (Hải Phòng)', strengths: ['IND-09', 'IND-13', 'IND-15', 'IND-18'] },
  { name: 'Nam Định', region: 'North', nearestPort: 'Hải Phòng', strengths: ['IND-08', 'IND-11'] },
];

export interface HsCodeReference {
  hsCode: string;
  industryCode: string;
  labelVi: string;
  labelEn: string;
  evftaNote: string;
}

export const MASTER_HS_CODE_REFERENCES: HsCodeReference[] = [
  { hsCode: '0901.11', industryCode: 'IND-02', labelVi: 'Cà phê nhân chưa rang', labelEn: 'Green Coffee Beans (Not Roasted)', evftaNote: '0% preferential (EUDR traceability required)' },
  { hsCode: '0901.21', industryCode: 'IND-02', labelVi: 'Cà phê rang (chưa khử caffein)', labelEn: 'Roasted Coffee (Not Decaffeinated)', evftaNote: 'EVFTA phase-out preferential' },
  { hsCode: '0904.11', industryCode: 'IND-06', labelVi: 'Hạt tiêu chưa xay/nghiền', labelEn: 'Black/White Pepper (Whole)', evftaNote: '0% preferential under EVFTA' },
  { hsCode: '1006.30', industryCode: 'IND-05', labelVi: 'Gạo xát toàn phần hoặc một phần', labelEn: 'Semi-milled or Wholly Milled Rice', evftaNote: 'TRQ quota rules apply' },
  { hsCode: '0306.17', industryCode: 'IND-04', labelVi: 'Tôm đông lạnh', labelEn: 'Frozen Shrimp', evftaNote: 'EVFTA staged tariff reduction' },
  { hsCode: '9403.60', industryCode: 'IND-07', labelVi: 'Nội thất gỗ khác', labelEn: 'Other Wooden Furniture', evftaNote: '0% preferential (FSC/EUDR ready)' },
  { hsCode: '6205.20', industryCode: 'IND-08', labelVi: 'Áo sơ mi nam vải cotton', labelEn: 'Men Cotton Shirts', evftaNote: 'Fabric-origin rule applies' },
  { hsCode: '6404.11', industryCode: 'IND-09', labelVi: 'Giày thể thao đế cao su/nhựa', labelEn: 'Sports Footwear', evftaNote: 'EVFTA staged elimination' },
  { hsCode: '4819.10', industryCode: 'IND-10', labelVi: 'Thùng/hộp carton sóng', labelEn: 'Corrugated Paperboard Cartons', evftaNote: '0% preferential' },
  { hsCode: '6912.00', industryCode: 'IND-11', labelVi: 'Đồ gốm sứ gia dụng', labelEn: 'Ceramic Tableware & Kitchenware', evftaNote: 'FDA/LFGB test recommended' },
  { hsCode: '8479.89', industryCode: 'IND-13', labelVi: 'Chi tiết/thiết bị cơ khí chính xác', labelEn: 'Precision Industrial Machinery Parts', evftaNote: '0% preferential' },
  { hsCode: '8541.43', industryCode: 'IND-16', labelVi: 'Tấm pin năng lượng mặt trời', labelEn: 'Photovoltaic Solar Modules', evftaNote: 'Check destination trade remedies' },
];

export const VALID_INDUSTRY_CODES = new Set(VIETNAM_18_INDUSTRIES.map((i) => i.code));

export function computeListingDataQualityScore(input: {
  sku?: string;
  title?: string;
  industryCode?: string;
  hsCode?: string;
  moq?: number;
  unit?: string;
  fobPriceUsd?: number;
  province?: string;
  certificationsCount?: number;
}): { score: number; missingFields: string[]; grade: 'A' | 'B' | 'C' } {
  let score = 0;
  const missingFields: string[] = [];

  if (input.sku && input.sku.trim().length >= 3) score += 15;
  else missingFields.push('sku');

  if (input.title && input.title.trim().length >= 6) score += 15;
  else missingFields.push('title');

  if (input.industryCode && VALID_INDUSTRY_CODES.has(input.industryCode.trim())) score += 15;
  else missingFields.push('industryCode');

  if (input.hsCode && /^\d{4,6}(\.\d{2})?$/.test(input.hsCode.trim())) score += 15;
  else missingFields.push('hsCode');

  if (typeof input.moq === 'number' && Number.isFinite(input.moq) && input.moq >= 1) score += 10;
  else missingFields.push('moq');

  if (input.unit && input.unit.trim().length >= 1) score += 5;
  else missingFields.push('unit');

  if (typeof input.fobPriceUsd === 'number' && Number.isFinite(input.fobPriceUsd) && input.fobPriceUsd > 0) score += 10;
  else missingFields.push('fobPriceUsd');

  if (input.province && input.province.trim().length >= 2) score += 10;
  else missingFields.push('province');

  if ((input.certificationsCount ?? 0) > 0) score += 5;
  else missingFields.push('certifications');

  const grade: 'A' | 'B' | 'C' = score >= 85 ? 'A' : score >= 65 ? 'B' : 'C';
  return { score, missingFields, grade };
}

