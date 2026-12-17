import { EscrowOrder, ProductCategory, QcInspection, SupplierStorefront } from '../types';

export type ContainerType = '20GP' | '40GP' | '40HC' | '40RF';

export interface VesselSailing {
  id: string;
  carrier: string;
  vesselName: string;
  voyage: string;
  originPort: string;
  originCode: string;
  destPort: string;
  destRegion: 'US' | 'EU' | 'ASIA';
  etd: string;
  siCutoff: string;
  eta: string;
  transitDays: number;
  direct: boolean;
  transshipVia?: string;
  ratesUsd: Record<ContainerType, number>;
  localThcUsd: number;
  spaceStatus: 'available' | 'limited';
}

export const VN_ORIGIN_PORTS = [
  'Tất cả cảng Việt Nam',
  'Cảng Cái Mép - Thị Vải (Vũng Tàu)',
  'Cảng Cát Lái (TP.HCM)',
  'Cảng Hải Phòng (Lạch Huyện)',
  'Cảng Tiên Sa (Đà Nẵng)',
] as const;

export const GLOBAL_DEST_PORTS = [
  'Tất cả cảng đích',
  'Los Angeles / Long Beach (Mỹ)',
  'New York / Savannah (Mỹ)',
  'Rotterdam (Hà Lan / EU)',
  'Hamburg (Đức / EU)',
  'Tokyo / Yokohama (Nhật Bản)',
  'Busan (Hàn Quốc)',
  'Singapore (Trung chuyển)',
] as const;

export const VESSEL_SAILINGS: VesselSailing[] = [
  {
    id: 'vs_cm_lax_01',
    carrier: 'Maersk Line',
    vesselName: 'MAERSK EINDHOVEN',
    voyage: '651E',
    originPort: 'Cảng Cái Mép - Thị Vải (Vũng Tàu)',
    originCode: 'VNVUT',
    destPort: 'Los Angeles / Long Beach (Mỹ)',
    destRegion: 'US',
    etd: '22/12/2026',
    siCutoff: '19/12 16:00',
    eta: '09/01/2027',
    transitDays: 18,
    direct: true,
    ratesUsd: { '20GP': 2150, '40GP': 2890, '40HC': 2980, '40RF': 4650 },
    localThcUsd: 245,
    spaceStatus: 'available',
  },
  {
    id: 'vs_cm_lax_02',
    carrier: 'ONE (Ocean Network Express)',
    vesselName: 'ONE APUS',
    voyage: '024E',
    originPort: 'Cảng Cái Mép - Thị Vải (Vũng Tàu)',
    originCode: 'VNVUT',
    destPort: 'Los Angeles / Long Beach (Mỹ)',
    destRegion: 'US',
    etd: '25/12/2026',
    siCutoff: '22/12 15:00',
    eta: '13/01/2027',
    transitDays: 19,
    direct: true,
    ratesUsd: { '20GP': 2040, '40GP': 2760, '40HC': 2840, '40RF': 4490 },
    localThcUsd: 235,
    spaceStatus: 'available',
  },
  {
    id: 'vs_cm_nyc_01',
    carrier: 'CMA CGM',
    vesselName: 'CMA CGM MARCO POLO',
    voyage: '0TU8E',
    originPort: 'Cảng Cái Mép - Thị Vải (Vũng Tàu)',
    originCode: 'VNVUT',
    destPort: 'New York / Savannah (Mỹ)',
    destRegion: 'US',
    etd: '24/12/2026',
    siCutoff: '21/12 14:00',
    eta: '25/01/2027',
    transitDays: 32,
    direct: true,
    ratesUsd: { '20GP': 2890, '40GP': 3820, '40HC': 3940, '40RF': 5680 },
    localThcUsd: 255,
    spaceStatus: 'limited',
  },
  {
    id: 'vs_cm_rtm_01',
    carrier: 'MSC',
    vesselName: 'MSC GULSUN',
    voyage: 'FE651W',
    originPort: 'Cảng Cái Mép - Thị Vải (Vũng Tàu)',
    originCode: 'VNVUT',
    destPort: 'Rotterdam (Hà Lan / EU)',
    destRegion: 'EU',
    etd: '23/12/2026',
    siCutoff: '20/12 16:00',
    eta: '20/01/2027',
    transitDays: 28,
    direct: true,
    ratesUsd: { '20GP': 2290, '40GP': 3450, '40HC': 3580, '40RF': 5240 },
    localThcUsd: 240,
    spaceStatus: 'available',
  },
  {
    id: 'vs_cl_ham_01',
    carrier: 'Hapag-Lloyd',
    vesselName: 'BERLIN EXPRESS',
    voyage: '452W',
    originPort: 'Cảng Cát Lái (TP.HCM)',
    originCode: 'VNSGN',
    destPort: 'Hamburg (Đức / EU)',
    destRegion: 'EU',
    etd: '26/12/2026',
    siCutoff: '23/12 12:00',
    eta: '28/01/2027',
    transitDays: 33,
    direct: false,
    transshipVia: 'Singapore',
    ratesUsd: { '20GP': 2180, '40GP': 3320, '40HC': 3460, '40RF': 5120 },
    localThcUsd: 230,
    spaceStatus: 'available',
  },
  {
    id: 'vs_hp_lax_01',
    carrier: 'Evergreen',
    vesselName: 'EVER ACE',
    voyage: '1192E',
    originPort: 'Cảng Hải Phòng (Lạch Huyện)',
    originCode: 'VNHPH',
    destPort: 'Los Angeles / Long Beach (Mỹ)',
    destRegion: 'US',
    etd: '24/12/2026',
    siCutoff: '21/12 16:00',
    eta: '14/01/2027',
    transitDays: 21,
    direct: true,
    ratesUsd: { '20GP': 2090, '40GP': 2810, '40HC': 2910, '40RF': 4580 },
    localThcUsd: 225,
    spaceStatus: 'available',
  },
  {
    id: 'vs_hp_tyo_01',
    carrier: 'ONE (Ocean Network Express)',
    vesselName: 'ONE GRUS',
    voyage: '041N',
    originPort: 'Cảng Hải Phòng (Lạch Huyện)',
    originCode: 'VNHPH',
    destPort: 'Tokyo / Yokohama (Nhật Bản)',
    destRegion: 'ASIA',
    etd: '21/12/2026',
    siCutoff: '19/12 11:00',
    eta: '29/12/2026',
    transitDays: 8,
    direct: true,
    ratesUsd: { '20GP': 640, '40GP': 1020, '40HC': 1080, '40RF': 2150 },
    localThcUsd: 195,
    spaceStatus: 'available',
  },
  {
    id: 'vs_cl_pus_01',
    carrier: 'COSCO Shipping',
    vesselName: 'COSCO VIETNAM',
    voyage: '218N',
    originPort: 'Cảng Cát Lái (TP.HCM)',
    originCode: 'VNSGN',
    destPort: 'Busan (Hàn Quốc)',
    destRegion: 'ASIA',
    etd: '22/12/2026',
    siCutoff: '20/12 15:00',
    eta: '29/12/2026',
    transitDays: 7,
    direct: true,
    ratesUsd: { '20GP': 580, '40GP': 940, '40HC': 990, '40RF': 1980 },
    localThcUsd: 190,
    spaceStatus: 'available',
  },
  {
    id: 'vs_dn_sin_01',
    carrier: 'Maersk Line',
    vesselName: 'MCC DANANG',
    voyage: '651S',
    originPort: 'Cảng Tiên Sa (Đà Nẵng)',
    originCode: 'VNDAD',
    destPort: 'Singapore (Trung chuyển)',
    destRegion: 'ASIA',
    etd: '23/12/2026',
    siCutoff: '21/12 14:00',
    eta: '27/12/2026',
    transitDays: 4,
    direct: true,
    ratesUsd: { '20GP': 420, '40GP': 740, '40HC': 790, '40RF': 1520 },
    localThcUsd: 185,
    spaceStatus: 'available',
  },
  {
    id: 'vs_dn_rtm_01',
    carrier: 'CMA CGM',
    vesselName: 'CNC CHERRY',
    voyage: '0FD4W',
    originPort: 'Cảng Tiên Sa (Đà Nẵng)',
    originCode: 'VNDAD',
    destPort: 'Rotterdam (Hà Lan / EU)',
    destRegion: 'EU',
    etd: '27/12/2026',
    siCutoff: '24/12 12:00',
    eta: '30/01/2027',
    transitDays: 34,
    direct: false,
    transshipVia: 'Singapore',
    ratesUsd: { '20GP': 2240, '40GP': 3390, '40HC': 3510, '40RF': 5190 },
    localThcUsd: 215,
    spaceStatus: 'limited',
  },
];

export interface SeasonalExpoPavilion {
  id: string;
  seasonLabelVi: string;
  seasonLabelEn: string;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  categories: ProductCategory[];
  dates: string;
  focusMarketsVi: string;
  focusMarketsEn: string;
}

export const SEASONAL_EXPO_PAVILIONS: SeasonalExpoPavilion[] = [
  {
    id: 'expo_agri',
    seasonLabelVi: 'Vụ mùa Đông – Xuân 2027',
    seasonLabelEn: 'Winter–Spring 2027 Harvest',
    titleVi: 'Triển lãm Nông sản, Cà phê Đặc sản & Thực phẩm Chế biến',
    titleEn: 'Vietnam Specialty Coffee, Agro & Processed Food Expo',
    subtitleVi: 'Gặp trực tiếp chủ nông trường & xưởng rang xuất khẩu Tây Nguyên, chốt lô vụ mới đạt chuẩn EU EUDR & HACCP.',
    subtitleEn: 'Meet Central Highlands roasteries & agro exporters live to lock new-crop EU EUDR & HACCP lots.',
    categories: ['agri_coffee'],
    dates: '18/12/2026 – 15/01/2027',
    focusMarketsVi: 'Châu Âu (EVFTA 0%), Nhật Bản, Hoa Kỳ',
    focusMarketsEn: 'EU (EVFTA 0%), Japan, United States',
  },
  {
    id: 'expo_home',
    seasonLabelVi: 'Bộ sưu tập Xuân – Hè 2027',
    seasonLabelEn: 'Spring–Summer 2027 Collection',
    titleVi: 'Hội chợ Nội thất Gỗ FSC, Gốm Bát Tràng & Thủ công Mỹ nghệ',
    titleEn: 'FSC Wood Furniture, Bát Tràng Ceramics & Home Living Expo',
    subtitleVi: 'Xem trực tuyến mẫu nội thất xuất khẩu Bình Dương & gốm thủ công Hà Nội, nhận báo giá container ghép hàng.',
    subtitleEn: 'Preview Bình Dương FSC timber lines & handcrafted ceramics with consolidated container pricing.',
    categories: ['wood_furniture', 'ceramics_craft'],
    dates: '20/12/2026 – 25/01/2027',
    focusMarketsVi: 'Hoa Kỳ, Đức, Hà Lan, Úc',
    focusMarketsEn: 'United States, Germany, Netherlands, Australia',
  },
  {
    id: 'expo_textile',
    seasonLabelVi: 'Mùa đặt hàng OEM Q1–Q2',
    seasonLabelEn: 'Q1–Q2 OEM Sourcing Window',
    titleVi: 'Gian hàng Dệt may Bền vững & Thời trang Xuất khẩu',
    titleEn: 'Sustainable Garment & Eco-Textile OEM Pavilion',
    subtitleVi: 'Trải nghiệm dây chuyền may sợi tre, vải lanh hữu cơ đạt chuẩn OEKO-TEX / BSCI cùng đội ngũ kỹ thuật rập.',
    subtitleEn: 'Inspect organic linen & bamboo-cotton OEKO-TEX / BSCI factories directly with pattern engineers.',
    categories: ['garment_textile'],
    dates: '22/12/2026 – 30/01/2027',
    focusMarketsVi: 'Liên minh Châu Âu, Hàn Quốc, Canada',
    focusMarketsEn: 'European Union, South Korea, Canada',
  },
  {
    id: 'expo_industry',
    seasonLabelVi: 'Chuỗi cung ứng Công nghiệp 2027',
    seasonLabelEn: '2027 Industrial Supply Chain',
    titleVi: 'Cơ khí Chính xác CNC, Linh kiện Điện tử & Bao bì Xuất khẩu',
    titleEn: 'Precision CNC Machining, Electronics & Export Packaging Expo',
    subtitleVi: 'Trao đổi bản vẽ kỹ thuật CAD/STEP 1-1 với kỹ sư nhà máy ISO 9001 & IATF 16949 tại Bắc Ninh, Hải Phòng.',
    subtitleEn: 'Review CAD/STEP drawings 1-on-1 with ISO 9001 & IATF 16949 engineers in Bắc Ninh & Hải Phòng.',
    categories: ['cnc_electronics', 'packaging_logistics'],
    dates: '24/12/2026 – 05/02/2027',
    focusMarketsVi: 'Nhật Bản, Hoa Kỳ, Đức, Singapore',
    focusMarketsEn: 'Japan, United States, Germany, Singapore',
  },
];

export interface FactoryTrustScorecard {
  onTimeDeliveryPct: number;
  avgResponseHours: number;
  reorderRatePct: number;
  qcPassRatePct: number;
  yearsExporting: number;
  overallGradeVi: string;
  overallGradeEn: string;
}

export function computeFactoryTrustScorecard(
  supplier: SupplierStorefront,
  orders: EscrowOrder[] = [],
  inspections: QcInspection[] = [],
): FactoryTrustScorecard {
  const supOrders = orders.filter((o) => o.supplierId === supplier.id);
  const completedCount = supOrders.filter((o) => o.status === 'completed').length;
  const disputedCount = supOrders.filter((o) => o.status === 'disputed').length;

  const supQc = inspections.filter((q) => q.supplierId === supplier.id);
  const qcPassed = supQc.filter((q) => q.status === 'passed').length;

  const baseBonus = supplier.tier === 'gold_exporter' ? 3 : supplier.tier === 'verified_factory' ? 1 : 0;
  const yearsExporting = Math.max(1, 2026 - supplier.yearEstablished);

  const onTimeDeliveryPct =
    supOrders.length > 0
      ? Math.max(85, Math.min(99.5, Number((((supOrders.length - disputedCount) / supOrders.length) * 100).toFixed(1))))
      : Math.min(99.2, Number((95.4 + baseBonus * 1.1).toFixed(1)));

  const avgResponseHours =
    supplier.responseRatePct >= 97 ? 1.8 : supplier.responseRatePct >= 94 ? 2.6 : 4.2;

  const reorderRatePct =
    completedCount >= 2
      ? Math.min(89, 64 + completedCount * 4)
      : supplier.tier === 'gold_exporter'
        ? 78
        : 66;

  const qcPassRatePct =
    supQc.length > 0
      ? Number(((qcPassed / supQc.length) * 100).toFixed(1))
      : supplier.tier === 'gold_exporter'
        ? 98.6
        : 95.8;

  const overallGradeVi =
    supplier.tier === 'gold_exporter'
      ? 'Tín nhiệm Xuất khẩu Hạng A+'
      : supplier.status === 'verified'
        ? 'Tín nhiệm Đã Kiểm định Hạng A'
        : 'Đang thẩm định hồ sơ';

  const overallGradeEn =
    supplier.tier === 'gold_exporter'
      ? 'Grade A+ Gold Export Trust'
      : supplier.status === 'verified'
        ? 'Grade A Verified Factory'
        : 'Under Audit Review';

  return {
    onTimeDeliveryPct,
    avgResponseHours,
    reorderRatePct,
    qcPassRatePct,
    yearsExporting,
    overallGradeVi,
    overallGradeEn,
  };
}
