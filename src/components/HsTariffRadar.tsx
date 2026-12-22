import { useMemo, useState } from 'react';
import { DataProvenanceBadge } from './DataProvenanceBadge';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Globe2,
  Radar,
  Search,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react';
import { CurrencyCode, LangCode, ProductCategory } from '../types';
import { formatMoney } from '../i18n/translations';

interface HsTariffRadarProps {
  lang: LangCode;
  currency: CurrencyCode;
  onStartRfqWithHs?: (preset: {
    hsCode: string;
    title: string;
    category: ProductCategory;
    destinationPort: string;
    details: string;
  }) => void;
}

type TradeCorridorId = 'EVFTA' | 'CPTPP' | 'UKVFTA' | 'RCEP' | 'US_MFN';

interface CorridorRate {
  mfnPct: number;
  ftaPct: number;
  quotaFillPct: number; // 0 = no TRQ cap (unlimited), 1..100 = TRQ utilization
  quotaLabelVi: string;
  quotaLabelEn: string;
  coForm: string;
  portLabelVi: string;
  portLabelEn: string;
  riskLevel: 'low' | 'medium' | 'high';
  alertsVi: string[];
  alertsEn: string[];
}

interface HsExportProfile {
  hsCode: string;
  category: ProductCategory;
  nameVi: string;
  nameEn: string;
  originVi: string;
  originEn: string;
  fobBenchmarkUsd: number;
  unitVi: string;
  unitEn: string;
  corridors: Record<TradeCorridorId, CorridorRate>;
}

const CORRIDORS: { id: TradeCorridorId; labelVi: string; labelEn: string }[] = [
  { id: 'EVFTA', labelVi: 'EVFTA · Liên minh Châu Âu', labelEn: 'EVFTA · European Union' },
  { id: 'CPTPP', labelVi: 'CPTPP · Nhật · Canada · Úc', labelEn: 'CPTPP · JP · CA · AU' },
  { id: 'UKVFTA', labelVi: 'UKVFTA · Vương quốc Anh', labelEn: 'UKVFTA · United Kingdom' },
  { id: 'RCEP', labelVi: 'RCEP · Hàn Quốc · ASEAN · TQ', labelEn: 'RCEP · KR · ASEAN · CN' },
  { id: 'US_MFN', labelVi: 'Hoa Kỳ (Biểu thuế MFN)', labelEn: 'United States (MFN)' },
];

const HS_CATALOG: HsExportProfile[] = [
  {
    hsCode: '0901.11',
    category: 'agri_coffee',
    nameVi: 'Cà phê nhân xanh chưa rang (Robusta / Arabica)',
    nameEn: 'Unroasted Green Coffee Beans (Robusta / Arabica)',
    originVi: 'Đắk Lắk · Lâm Đồng · Gia Lai',
    originEn: 'Dak Lak · Lam Dong · Gia Lai',
    fobBenchmarkUsd: 4.85,
    unitVi: 'kg',
    unitEn: 'kg',
    corridors: {
      EVFTA: {
        mfnPct: 7.5,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Miễn thuế không giới hạn hạn ngạch',
        quotaLabelEn: 'Duty-free · Unlimited TRQ',
        coForm: 'REX / EUR.1',
        portLabelVi: 'Cảng Rotterdam / Hamburg (EU)',
        portLabelEn: 'Rotterdam / Hamburg Port (EU)',
        riskLevel: 'high',
        alertsVi: [
          'Bắt buộc tọa độ đa giác GPS vùng trồng theo quy định chống phá rừng EUDR.',
          'Kiểm soát dư lượng thuốc BVTV (MRL EU) và nấm mốc Ochratoxin A < 5 ppb.',
        ],
        alertsEn: [
          'Mandatory farm polygon GPS geolocation under EU Deforestation Regulation (EUDR).',
          'Strict EU MRL pesticide screening & Ochratoxin A limit below 5 ppb.',
        ],
      },
      CPTPP: {
        mfnPct: 12,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế suất 0% ngay tại Nhật Bản & Úc',
        quotaLabelEn: '0% Duty in Japan & Australia',
        coForm: 'C/O Form CPTPP',
        portLabelVi: 'Cảng Tokyo / Yokohama (Nhật Bản)',
        portLabelEn: 'Tokyo / Yokohama Port (Japan)',
        riskLevel: 'medium',
        alertsVi: [
          'Tuân thủ Luật Vệ sinh Thực phẩm Nhật Bản (JFSL) về dư lượng Glyphosate.',
        ],
        alertsEn: [
          'Comply with Japan Food Sanitation Law (JFSL) Glyphosate MRL limits.',
        ],
      },
      UKVFTA: {
        mfnPct: 7.5,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế suất 0% không hạn ngạch',
        quotaLabelEn: '0% Duty · Unlimited',
        coForm: 'EUR.1 UK / Tự chứng nhận',
        portLabelVi: 'Cảng Felixstowe / London Gateway (UK)',
        portLabelEn: 'Felixstowe / London Gateway (UK)',
        riskLevel: 'medium',
        alertsVi: [
          'Cần khai báo IPAFFS trước 24 giờ khi hàng cập cảng Anh.',
        ],
        alertsEn: [
          'Submit IPAFFS pre-notification 24 hours before UK port arrival.',
        ],
      },
      RCEP: {
        mfnPct: 8,
        ftaPct: 0,
        quotaFillPct: 48,
        quotaLabelVi: 'Hạn ngạch quý IV còn 52% dư địa ưu đãi',
        quotaLabelEn: 'Q4 TRQ has 52% headroom remaining',
        coForm: 'C/O Form RCEP / AK',
        portLabelVi: 'Cảng Busan (Hàn Quốc)',
        portLabelEn: 'Busan Port (South Korea)',
        riskLevel: 'low',
        alertsVi: [
          'Kiểm dịch thực vật điện tử e-Phyto giúp thông quan nhanh tại cảng Busan.',
        ],
        alertsEn: [
          'Electronic Phytosanitary Certificate (e-Phyto) speeds up Busan clearance.',
        ],
      },
      US_MFN: {
        mfnPct: 0,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Miễn thuế nhập khẩu nhân xanh vào Mỹ',
        quotaLabelEn: 'Duty-free green coffee import to US',
        coForm: 'FDA Prior Notice + Phyto',
        portLabelVi: 'Cảng Los Angeles / Long Beach (Mỹ)',
        portLabelEn: 'Los Angeles / Long Beach (US)',
        riskLevel: 'medium',
        alertsVi: [
          'Nhà máy phải có mã số đăng ký cơ sở FDA còn hiệu lực và khai Prior Notice.',
        ],
        alertsEn: [
          'Active US FDA Facility Registration and Prior Notice filing required.',
        ],
      },
    },
  },
  {
    hsCode: '0801.32',
    category: 'agri_coffee',
    nameVi: 'Hạt điều nhân trắng xuất khẩu (W240 / W320)',
    nameEn: 'Shelled Cashew Kernels (W240 / W320)',
    originVi: 'Bình Phước · Đồng Nai',
    originEn: 'Binh Phuoc · Dong Nai',
    fobBenchmarkUsd: 7.4,
    unitVi: 'kg',
    unitEn: 'kg',
    corridors: {
      EVFTA: {
        mfnPct: 5,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế 0% toàn bộ sản lượng nhân điều',
        quotaLabelEn: '0% Duty · No TRQ cap',
        coForm: 'REX / EUR.1',
        portLabelVi: 'Cảng Rotterdam (Hà Lan)',
        portLabelEn: 'Rotterdam Port (Netherlands)',
        riskLevel: 'low',
        alertsVi: [
          'Kiểm tra độ ẩm < 5%, tiêu chuẩn BRCGS / HACCP & kiểm soát Aflatoxin.',
        ],
        alertsEn: [
          'Moisture < 5%, BRCGS/HACCP audit, and EU Aflatoxin screening required.',
        ],
      },
      CPTPP: {
        mfnPct: 6,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế ưu đãi 0% ổn định',
        quotaLabelEn: '0% Preferential Duty',
        coForm: 'C/O Form CPTPP',
        portLabelVi: 'Cảng Vancouver / Sydney',
        portLabelEn: 'Vancouver / Sydney Port',
        riskLevel: 'low',
        alertsVi: [
          'Đóng gói hút chân không CO2/N2 chuẩn AFI tránh côn trùng sống.',
        ],
        alertsEn: [
          'Vacuum CO2/N2 flexi-packs meeting AFI standards to prevent infestation.',
        ],
      },
      UKVFTA: {
        mfnPct: 4,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Miễn thuế hoàn toàn',
        quotaLabelEn: '0% Duty-Free',
        coForm: 'EUR.1 UK',
        portLabelVi: 'Cảng London Gateway (UK)',
        portLabelEn: 'London Gateway (UK)',
        riskLevel: 'low',
        alertsVi: ['Yêu cầu ghi nhãn cảnh báo dị ứng hạt (Tree Nut Allergen).'],
        alertsEn: ['UK mandatory Tree Nut Allergen labeling on retail/bulk cartons.'],
      },
      RCEP: {
        mfnPct: 10,
        ftaPct: 0,
        quotaFillPct: 64,
        quotaLabelVi: 'Đã dùng 64% hạn ngạch ưu đãi quý',
        quotaLabelEn: '64% quarterly quota utilized',
        coForm: 'C/O Form E / RCEP',
        portLabelVi: 'Cảng Thượng Hải / Thâm Quyến',
        portLabelEn: 'Shanghai / Shenzhen Port',
        riskLevel: 'medium',
        alertsVi: ['Cần mã số đăng ký doanh nghiệp xuất khẩu nông sản GACC (Lệnh 248).'],
        alertsEn: ['Requires active GACC Decree 248 facility registration code.'],
      },
      US_MFN: {
        mfnPct: 0,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế MFN 0% vào thị trường Hoa Kỳ',
        quotaLabelEn: '0% US MFN Duty',
        coForm: 'FDA FSVP',
        portLabelVi: 'Cảng New York / Savannah (Mỹ)',
        portLabelEn: 'New York / Savannah (US)',
        riskLevel: 'low',
        alertsVi: ['Tuân thủ hồ sơ kiểm soát nhà cung cấp nước ngoài (FDA FSVP).'],
        alertsEn: ['Maintain US FDA Foreign Supplier Verification Program (FSVP) dossier.'],
      },
    },
  },
  {
    hsCode: '9403.60',
    category: 'wood_furniture',
    nameVi: 'Đồ gỗ nội thất & ngoài trời (Gỗ Keo Tràm / Sồi FSC)',
    nameEn: 'Wooden Home & Outdoor Furniture (FSC Acacia / Oak)',
    originVi: 'Bình Dương · Đồng Nai · Bình Định',
    originEn: 'Binh Duong · Dong Nai · Binh Dinh',
    fobBenchmarkUsd: 118,
    unitVi: 'bộ',
    unitEn: 'set',
    corridors: {
      EVFTA: {
        mfnPct: 5.6,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Đã xóa bỏ 100% thuế nhập khẩu vào EU',
        quotaLabelEn: '100% tariff eliminated under EVFTA',
        coForm: 'REX / EUR.1',
        portLabelVi: 'Cảng Antwerp / Hamburg (EU)',
        portLabelEn: 'Antwerp / Hamburg Port (EU)',
        riskLevel: 'high',
        alertsVi: [
          'Bắt buộc chứng chỉ rừng bền vững FSC CoC & dữ liệu truy xuất gỗ hợp pháp EUDR.',
          'Khuyến nghị đính kèm Hộ chiếu số QR VietSource để hải quan EU quét nhanh.',
        ],
        alertsEn: [
          'Mandatory FSC Chain-of-Custody & EUDR deforestation-free timber polygon data.',
          'Attach VietSource QR Digital Passport for accelerated EU customs clearance.',
        ],
      },
      CPTPP: {
        mfnPct: 4.5,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế suất 0% tại Nhật, Úc & Canada',
        quotaLabelEn: '0% Duty in JP, AU & CA',
        coForm: 'C/O Form CPTPP',
        portLabelVi: 'Cảng Osaka / Melbourne',
        portLabelEn: 'Osaka / Melbourne Port',
        riskLevel: 'medium',
        alertsVi: ['Xử lý hun trùng gỗ ISPM-15 & đạt chuẩn phát thải Formaldehyde F☆☆☆☆ (Nhật).'],
        alertsEn: ['ISPM-15 fumigation & Japan F☆☆☆☆ Formaldehyde emission compliance.'],
      },
      UKVFTA: {
        mfnPct: 4,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế 0% trọn gói',
        quotaLabelEn: '0% Duty',
        coForm: 'EUR.1 UK',
        portLabelVi: 'Cảng Southampton (UK)',
        portLabelEn: 'Southampton Port (UK)',
        riskLevel: 'medium',
        alertsVi: ['Tuân thủ Quy định Gỗ Vương quốc Anh (UKTR) và chống cháy đệm BS 5852.'],
        alertsEn: ['UK Timber Regulation (UKTR) due diligence & BS 5852 fire retardancy.'],
      },
      RCEP: {
        mfnPct: 8,
        ftaPct: 0,
        quotaFillPct: 35,
        quotaLabelVi: 'Dư địa ưu đãi dồi dào (còn 65%)',
        quotaLabelEn: '65% preferential headroom left',
        coForm: 'C/O Form RCEP',
        portLabelVi: 'Cảng Incheon / Busan (Hàn Quốc)',
        portLabelEn: 'Incheon / Busan Port (KR)',
        riskLevel: 'low',
        alertsVi: ['Chứng nhận an toàn vật liệu KC đối với nội thất trẻ em tại Hàn Quốc.'],
        alertsEn: ['KC safety mark required for children furniture exported to Korea.'],
      },
      US_MFN: {
        mfnPct: 3.2,
        ftaPct: 3.2,
        quotaFillPct: 72,
        quotaLabelVi: 'Theo dõi chặt điều tra chống lẩn tránh thuế',
        quotaLabelEn: 'High scrutiny on origin / anti-circumvention',
        coForm: 'Lacey Act + CARB Phase 2',
        portLabelVi: 'Cảng Los Angeles / Houston (Mỹ)',
        portLabelEn: 'Los Angeles / Houston (US)',
        riskLevel: 'high',
        alertsVi: [
          'Bắt buộc khai báo nguồn gốc loài gỗ theo Đạo luật Lacey Act & chuẩn EPA TSCA Title VI.',
          'Lưu trữ đầy đủ hóa đơn nguyên liệu nội địa để chứng minh xuất xứ Việt Nam 100%.',
        ],
        alertsEn: [
          'Lacey Act Plant & Plant Product Declaration & EPA TSCA Title VI mandatory.',
          'Maintain domestic timber mill invoices to substantiate Vietnam origin.',
        ],
      },
    },
  },
  {
    hsCode: '6205.20',
    category: 'garment_textile',
    nameVi: 'Áo sơ mi & Hàng dệt may Cotton / Lanh hữu cơ',
    nameEn: 'Organic Cotton & Linen Woven Shirts',
    originVi: 'Đà Nẵng · TP.HCM · Nam Định',
    originEn: 'Da Nang · Ho Chi Minh City · Nam Dinh',
    fobBenchmarkUsd: 11.8,
    unitVi: 'chiếc',
    unitEn: 'pcs',
    corridors: {
      EVFTA: {
        mfnPct: 12,
        ftaPct: 0,
        quotaFillPct: 58,
        quotaLabelVi: 'Đã khớp 58% hạn ngạch cộng gộp vải Hàn/EU',
        quotaLabelEn: '58% fabric-cumulation quota utilized',
        coForm: 'REX (Quy tắc từ vải trở đi)',
        portLabelVi: 'Cảng Rotterdam / Le Havre (EU)',
        portLabelEn: 'Rotterdam / Le Havre (EU)',
        riskLevel: 'high',
        alertsVi: [
          'Đáp ứng quy tắc xuất xứ "từ vải trở đi" (vải dệt tại Việt Nam, EU hoặc cộng gộp Hàn Quốc).',
          'Đạt chứng nhận OEKO-TEX Standard 100 & chuẩn bị Hộ chiếu Sản phẩm Số (DPP) dệt may EU.',
        ],
        alertsEn: [
          'Must meet EVFTA "fabric-forward" origin rule (Vietnam, EU, or South Korea cumulated fabric).',
          'OEKO-TEX Standard 100 & EU Textile Digital Product Passport (DPP) readiness.',
        ],
      },
      CPTPP: {
        mfnPct: 10.9,
        ftaPct: 0,
        quotaFillPct: 44,
        quotaLabelVi: 'Còn 56% hạn ngạch nguồn cung thiếu hụt (Short Supply)',
        quotaLabelEn: '56% Short-Supply List quota left',
        coForm: 'C/O Form CPTPP',
        portLabelVi: 'Cảng Tokyo / Vancouver',
        portLabelEn: 'Tokyo / Vancouver Port',
        riskLevel: 'medium',
        alertsVi: ['Áp dụng quy tắc xuất xứ "từ sợi trở đi" (Yarn-Forward) trong CPTPP.'],
        alertsEn: ['Subject to CPTPP Yarn-Forward origin rule unless on Short-Supply List.'],
      },
      UKVFTA: {
        mfnPct: 12,
        ftaPct: 0,
        quotaFillPct: 41,
        quotaLabelVi: 'Ưu đãi 0% ổn định cho dệt may VN',
        quotaLabelEn: 'Stable 0% UKVFTA preference',
        coForm: 'EUR.1 UK',
        portLabelVi: 'Cảng Felixstowe (UK)',
        portLabelEn: 'Felixstowe Port (UK)',
        riskLevel: 'medium',
        alertsVi: ['Yêu cầu kiểm toán trách nhiệm xã hội BSCI / WRAP cho chuỗi bán lẻ Anh.'],
        alertsEn: ['BSCI / WRAP social compliance audit expected by UK retail chains.'],
      },
      RCEP: {
        mfnPct: 13,
        ftaPct: 3.5,
        quotaFillPct: 29,
        quotaLabelVi: 'Quy tắc cộng gộp RCEP cực linh hoạt (CTC)',
        quotaLabelEn: 'Flexible RCEP regional cumulation',
        coForm: 'C/O Form RCEP',
        portLabelVi: 'Cảng Busan / Osaka',
        portLabelEn: 'Busan / Osaka Port',
        riskLevel: 'low',
        alertsVi: ['Dễ đạt xuất xứ RCEP hơn EVFTA/CPTPP khi sử dụng vải nhập từ khu vực ASEAN+5.'],
        alertsEn: ['Easier origin qualification using regional RCEP fabric sources.'],
      },
      US_MFN: {
        mfnPct: 19.7,
        ftaPct: 19.7,
        quotaFillPct: 0,
        quotaLabelVi: 'Không hạn ngạch nhưng chịu thuế MFN 19.7%',
        quotaLabelEn: 'No quota · Standard 19.7% US MFN tariff',
        coForm: 'UFLPA Traceability Pack',
        portLabelVi: 'Cảng Long Beach / Newark (Mỹ)',
        portLabelEn: 'Long Beach / Newark (US)',
        riskLevel: 'high',
        alertsVi: [
          'Bắt buộc hồ sơ truy xuất nguồn gốc bông/sợi minh bạch (UFLPA Compliance) khi nhập Mỹ.',
        ],
        alertsEn: [
          'Full cotton/yarn supply chain traceability documentation required for US CBP (UFLPA).',
        ],
      },
    },
  },
  {
    hsCode: '8481.80',
    category: 'cnc_electronics',
    nameVi: 'Chi tiết & Van gia công CNC Nhôm / Thép không gỉ',
    nameEn: 'Precision CNC Machined Aluminum & Stainless Components',
    originVi: 'Bắc Ninh · Hải Phòng · Khu CNC TP.HCM',
    originEn: 'Bac Ninh · Hai Phong · HCMC Hi-Tech Park',
    fobBenchmarkUsd: 26.5,
    unitVi: 'chiếc',
    unitEn: 'pcs',
    corridors: {
      EVFTA: {
        mfnPct: 3.7,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Miễn thuế 0% · Không hạn ngạch',
        quotaLabelEn: '0% Duty · Unlimited',
        coForm: 'REX / EUR.1 + CBAM Report',
        portLabelVi: 'Cảng Hamburg / Rotterdam (EU)',
        portLabelEn: 'Hamburg / Rotterdam (EU)',
        riskLevel: 'high',
        alertsVi: [
          'Cơ chế Điều chỉnh Biên giới Carbon (CBAM EU) áp dụng cho phôi nhôm & thép xuất EU.',
          'Xuất kèm báo cáo phát thải nhúng (Embedded CO2e) từ Hộ chiếu số QR VietSource.',
        ],
        alertsEn: [
          'EU Carbon Border Adjustment Mechanism (CBAM) reporting required for aluminum/steel parts.',
          'Attach verified embedded CO2e emission dossier via VietSource QR Passport.',
        ],
      },
      CPTPP: {
        mfnPct: 3,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế 0% toàn khối CPTPP',
        quotaLabelEn: '0% CPTPP Duty',
        coForm: 'C/O Form CPTPP',
        portLabelVi: 'Cảng Nagoya / Yokohama (Nhật Bản)',
        portLabelEn: 'Nagoya / Yokohama (Japan)',
        riskLevel: 'low',
        alertsVi: ['Đính kèm báo cáo đo tọa độ CMM & chứng nhận vật liệu Mill Test Certificate (MTC 3.1).'],
        alertsEn: ['Provide CMM dimensional inspection report & EN 10204 3.1 Mill Test Certificate.'],
      },
      UKVFTA: {
        mfnPct: 3.5,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Miễn thuế 0%',
        quotaLabelEn: '0% Duty',
        coForm: 'EUR.1 UK',
        portLabelVi: 'Cảng Felixstowe (UK)',
        portLabelEn: 'Felixstowe (UK)',
        riskLevel: 'low',
        alertsVi: ['Đáp ứng dấu hợp chuẩn UKCA hoặc CE công nghiệp.'],
        alertsEn: ['UKCA or CE industrial conformity documentation required.'],
      },
      RCEP: {
        mfnPct: 6,
        ftaPct: 0,
        quotaFillPct: 22,
        quotaLabelVi: 'Thông quan nhanh, còn 78% dư địa ưu đãi',
        quotaLabelEn: '78% headroom available',
        coForm: 'C/O Form RCEP',
        portLabelVi: 'Cảng Busan (Hàn Quốc)',
        portLabelEn: 'Busan (South Korea)',
        riskLevel: 'low',
        alertsVi: ['Đạt tiêu chuẩn quản lý chất lượng ISO 9001:2015 / IATF 16949.'],
        alertsEn: ['ISO 9001:2015 / IATF 16949 quality system verification.'],
      },
      US_MFN: {
        mfnPct: 2.5,
        ftaPct: 2.5,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế MFN thấp (2.5%) · Ưu thế lớn so với thuế 25% từ TQ',
        quotaLabelEn: 'Low 2.5% US MFN tariff vs 25% Section 301',
        coForm: 'Non-Preferential C/O VN',
        portLabelVi: 'Cảng Seattle / Los Angeles (Mỹ)',
        portLabelEn: 'Seattle / Los Angeles (US)',
        riskLevel: 'medium',
        alertsVi: ['Đảm bảo quy trình gia công CNC chuyển đổi mã HS thực chất tại Việt Nam.'],
        alertsEn: ['Ensure substantial CNC transformation in Vietnam to retain US MFN treatment.'],
      },
    },
  },
  {
    hsCode: '6912.00',
    category: 'ceramics_craft',
    nameVi: 'Đồ gốm sứ gia dụng & Bộ bàn ăn thủ công',
    nameEn: 'Artisanal Ceramic Tableware & Porcelain Sets',
    originVi: 'Bát Tràng (Hà Nội) · Bình Dương',
    originEn: 'Bat Trang (Hanoi) · Binh Duong',
    fobBenchmarkUsd: 16.5,
    unitVi: 'bộ',
    unitEn: 'set',
    corridors: {
      EVFTA: {
        mfnPct: 9,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Tiết kiệm trọn vẹn 9% thuế nhập khẩu EU',
        quotaLabelEn: 'Save full 9% EU import duty',
        coForm: 'REX / EUR.1',
        portLabelVi: 'Cảng Rotterdam (Hà Lan)',
        portLabelEn: 'Rotterdam (Netherlands)',
        riskLevel: 'medium',
        alertsVi: ['Bắt buộc giấy thử nghiệm thôi nhiễm Chì & Cadimi chuẩn EU 84/500/EEC (LFGB).'],
        alertsEn: ['EU 84/500/EEC (LFGB) Lead & Cadmium leach test certificate required.'],
      },
      CPTPP: {
        mfnPct: 4.6,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế 0% tại Nhật Bản & Canada',
        quotaLabelEn: '0% Duty in JP & CA',
        coForm: 'C/O Form CPTPP',
        portLabelVi: 'Cảng Osaka (Nhật Bản)',
        portLabelEn: 'Osaka Port (Japan)',
        riskLevel: 'low',
        alertsVi: ['Đạt kiểm nghiệm tiếp xúc thực phẩm của Bộ Y tế Nhật Bản (MHLW).'],
        alertsEn: ['Japan MHLW food-contact ceramic glaze test compliance.'],
      },
      UKVFTA: {
        mfnPct: 8,
        ftaPct: 0,
        quotaFillPct: 0,
        quotaLabelVi: 'Miễn thuế 0%',
        quotaLabelEn: '0% Duty',
        coForm: 'EUR.1 UK',
        portLabelVi: 'Cảng London Gateway (UK)',
        portLabelEn: 'London Gateway (UK)',
        riskLevel: 'low',
        alertsVi: ['Đóng gói hộp chống sốc đạt bài test thả rơi ISTA-3A cho bán lẻ.'],
        alertsEn: ['ISTA-3A drop-tested inner cartons recommended for UK retail.'],
      },
      RCEP: {
        mfnPct: 8,
        ftaPct: 0,
        quotaFillPct: 31,
        quotaLabelVi: 'Còn 69% dư địa ưu đãi RCEP',
        quotaLabelEn: '69% RCEP headroom remaining',
        coForm: 'C/O Form RCEP',
        portLabelVi: 'Cảng Busan (Hàn Quốc)',
        portLabelEn: 'Busan (South Korea)',
        riskLevel: 'low',
        alertsVi: ['Chứng nhận an toàn tiếp xúc thực phẩm MFDS Hàn Quốc.'],
        alertsEn: ['Korea MFDS food-contact safety inspection upon first import.'],
      },
      US_MFN: {
        mfnPct: 9.8,
        ftaPct: 9.8,
        quotaFillPct: 0,
        quotaLabelVi: 'Thuế MFN 9.8% · Không bị thuế chống bán phá giá',
        quotaLabelEn: '9.8% MFN · Exempt from anti-dumping',
        coForm: 'FDA + California Prop 65',
        portLabelVi: 'Cảng Los Angeles (Mỹ)',
        portLabelEn: 'Los Angeles (US)',
        riskLevel: 'medium',
        alertsVi: ['Đạt chuẩn kiểm tra chì/cadimi theo FDA CPG & California Prop 65.'],
        alertsEn: ['Verify FDA CPG & California Prop 65 Lead/Cadmium glaze limits.'],
      },
    },
  },
];

export function HsTariffRadar({
  lang,
  currency,
  onStartRfqWithHs,
}: HsTariffRadarProps) {
  const isVi = lang === 'vi';
  const [search, setSearch] = useState('');
  const [corridor, setCorridor] = useState<TradeCorridorId>('EVFTA');
  const [selectedHs, setSelectedHs] = useState<string>(HS_CATALOG[0].hsCode);
  const [shipmentUsd, setShipmentUsd] = useState<number>(45000);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return HS_CATALOG;
    return HS_CATALOG.filter(
      (item) =>
        item.hsCode.toLowerCase().includes(q) ||
        item.nameVi.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.originVi.toLowerCase().includes(q),
    );
  }, [search]);

  const activeProfile =
    HS_CATALOG.find((h) => h.hsCode === selectedHs) || filteredList[0] || HS_CATALOG[0];
  const rate = activeProfile.corridors[corridor];

  const mfnDutyUsd = Number(((shipmentUsd * rate.mfnPct) / 100).toFixed(2));
  const ftaDutyUsd = Number(((shipmentUsd * rate.ftaPct) / 100).toFixed(2));
  const dutySavingsUsd = Math.max(0, Number((mfnDutyUsd - ftaDutyUsd).toFixed(2)));

  const riskBadge = (level: CorridorRate['riskLevel']) => {
    if (level === 'high') {
      return {
        label: isVi ? 'Yêu cầu tuân thủ nghiêm ngặt' : 'High Compliance Priority',
        cls: 'text-amber-800 bg-amber-50 border-amber-200',
      };
    }
    if (level === 'medium') {
      return {
        label: isVi ? 'Cần hồ sơ kiểm dịch / C/O' : 'Standard Inspection Required',
        cls: 'text-[#1D4ED8] bg-[#EFF6FF] border-[#BFDBFE]',
      };
    }
    return {
      label: isVi ? 'Luồng xanh thông quan nhanh' : 'Green-Lane Fast Clearance',
      cls: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    };
  };

  const risk = riskBadge(rate.riskLevel);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-white via-[#F9FBFF] to-[#EEF5FF] border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
              <Radar className="w-3.5 h-3.5" />
              {isVi
                ? 'Radar Thuế quan FTA · Hạn ngạch & Cảnh báo Rủi ro Mã HS'
                : 'Live HS Tariff, FTA Savings & Quota Compliance Radar'}
            </div>
            <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
              {isVi
                ? 'Tra cứu thuế ưu đãi EVFTA · CPTPP · UKVFTA · RCEP & cảnh báo EUDR/CBAM'
                : 'Compare MFN vs FTA Duties, TRQ Quotas & Destination Risk Alerts'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              {isVi
                ? 'Tính chính xác khoản thuế tiết kiệm được nhờ giấy chứng nhận xuất xứ C/O Việt Nam, theo dõi hạn ngạch quý và nhận cảnh báo sớm về rào cản kỹ thuật trước khi chốt báo giá.'
                : 'Calculate exact Vietnam FTA tariff savings, inspect quarterly TRQ utilization, and check EUDR/CBAM/FDA rules before launching an RFQ.'}
            </p>
            <div className="pt-1">
              <DataProvenanceBadge
                provenance="estimated"
                lang={lang}
                source={isVi ? 'Biểu thuế tham khảo EVFTA/CPTPP/RCEP' : 'Reference EVFTA/CPTPP/RCEP schedules'}
                updatedAt="21/12/2026"
              />
            </div>
          </div>
        </div>

        {/* Corridor Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {CORRIDORS.map((c) => {
            const active = c.id === corridor;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCorridor(c.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#93C5FD]'
                }`}
              >
                <Globe2 className={`w-3.5 h-3.5 ${active ? 'text-sky-200' : 'text-[#0284C7]'}`} />
                {isVi ? c.labelVi : c.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: HS Directory (5 cols) + Tariff & Risk Intelligence Panel (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Searchable HS Code Catalog */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-[0_4px_20px_rgba(15,41,74,0.03)]">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isVi
                  ? 'Tìm mã HS (0901, 9403, 6205...) hoặc ngành hàng...'
                  : 'Search HS code (0901, 9403, 6205...) or product...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
            />
          </div>

          <div className="space-y-2">
            {filteredList.map((item) => {
              const itemRate = item.corridors[corridor];
              const active = item.hsCode === activeProfile.hsCode;
              return (
                <button
                  key={item.hsCode}
                  type="button"
                  onClick={() => setSelectedHs(item.hsCode)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                    active
                      ? 'bg-[#EFF6FF] border-[#1D4ED8] shadow-xs'
                      : 'bg-white border-slate-200 hover:border-[#93C5FD]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-num font-bold text-[#1D4ED8]">
                      HS {item.hsCode}
                    </span>
                    <span className="text-xs font-mono-num font-bold text-emerald-700">
                      {itemRate.ftaPct}% FTA{' '}
                      {itemRate.mfnPct > itemRate.ftaPct && (
                        <span className="text-[10px] font-normal text-slate-400 line-through ml-1">
                          {itemRate.mfnPct}%
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="mt-1 text-xs sm:text-sm font-bold text-[#0F294A] leading-snug">
                    {isVi ? item.nameVi : item.nameEn}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 flex items-center justify-between gap-2">
                    <span className="truncate">{isVi ? item.originVi : item.originEn}</span>
                    <span className="font-mono-num shrink-0">
                      FOB ~{formatMoney(item.fobBenchmarkUsd, currency)}/{isVi ? item.unitVi : item.unitEn}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Deep Tariff Calculator, Quota Meter & Compliance Alerts */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.03)]">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="text-xs font-mono-num font-bold text-[#1D4ED8]">
                HS {activeProfile.hsCode} · {rate.coForm}
              </div>
              <h3 className="text-base sm:text-xl font-bold text-[#0F294A] mt-0.5">
                {isVi ? activeProfile.nameVi : activeProfile.nameEn}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isVi ? 'Thủ phủ sản xuất:' : 'Vietnam Hub:'}{' '}
                {isVi ? activeProfile.originVi : activeProfile.originEn} ·{' '}
                {isVi ? rate.portLabelVi : rate.portLabelEn}
              </p>
            </div>
            <span className={`px-3 py-1 text-[11px] font-semibold rounded-lg border ${risk.cls}`}>
              {risk.label}
            </span>
          </div>

          {/* Shipment Value Simulator */}
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#0F294A]">
                {isVi ? 'Giá trị lô hàng CIF/FOB dự kiến (USD):' : 'Estimated Shipment Value (USD):'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1000}
                  step={5000}
                  value={shipmentUsd}
                  onChange={(e) => setShipmentUsd(Math.max(1000, Number(e.target.value) || 1000))}
                  className="w-36 px-3 py-1.5 text-sm font-mono-num font-bold text-[#0F294A] bg-white border border-slate-300 rounded-lg"
                />
                <span className="text-xs font-mono-num text-slate-500">
                  ({formatMoney(shipmentUsd, currency)})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white border border-slate-200 rounded-xl p-3">
                <div className="text-[11px] text-slate-500">
                  {isVi ? `Thuế MFN thường (${rate.mfnPct}%)` : `Standard MFN (${rate.mfnPct}%)`}
                </div>
                <div className="mt-1 text-base font-bold font-mono-num text-slate-700">
                  {formatMoney(mfnDutyUsd, currency)}
                </div>
              </div>

              <div className="bg-white border border-[#BFDBFE] rounded-xl p-3">
                <div className="text-[11px] text-[#1D4ED8] font-medium">
                  {isVi ? `Thuế ưu đãi ${corridor} (${rate.ftaPct}%)` : `${corridor} Duty (${rate.ftaPct}%)`}
                </div>
                <div className="mt-1 text-base font-bold font-mono-num text-[#0F294A]">
                  {formatMoney(ftaDutyUsd, currency)}
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <div className="text-[11px] text-emerald-800 font-medium inline-flex items-center gap-1">
                  <TrendingDown className="w-3.5 h-3.5" />
                  {isVi ? 'Tiền thuế tiết kiệm được' : 'Tariff Savings'}
                </div>
                <div className="mt-1 text-base font-bold font-mono-num text-emerald-700">
                  +{formatMoney(dutySavingsUsd, currency)}
                </div>
              </div>
            </div>
          </div>

          {/* Quota Fill Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0F294A]">
                {isVi ? 'Tình trạng Hạn ngạch Thuế quan (TRQ)' : 'Tariff-Rate Quota (TRQ) Status'}
              </span>
              <span className="font-mono-num font-semibold text-[#0284C7]">
                {rate.quotaFillPct === 0
                  ? isVi
                    ? 'Không giới hạn'
                    : 'Unlimited'
                  : `${rate.quotaFillPct}%`}
              </span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  rate.quotaFillPct === 0
                    ? 'bg-emerald-500 w-full'
                    : rate.quotaFillPct > 70
                      ? 'bg-amber-500'
                      : 'bg-[#1D4ED8]'
                }`}
                style={{ width: rate.quotaFillPct === 0 ? '100%' : `${rate.quotaFillPct}%` }}
              />
            </div>
            <p className="text-xs text-slate-600">
              {isVi ? rate.quotaLabelVi : rate.quotaLabelEn}
            </p>
          </div>

          {/* Destination Compliance & Sanitary Alerts */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-[#0F294A] flex items-center gap-1.5">
              {rate.riskLevel === 'high' ? (
                <ShieldAlert className="w-4 h-4 text-amber-600" />
              ) : rate.riskLevel === 'medium' ? (
                <AlertTriangle className="w-4 h-4 text-[#1D4ED8]" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
              {isVi
                ? 'Yêu cầu Tuân thủ & Cảnh báo Hải quan Nước nhập khẩu'
                : 'Destination Customs & Regulatory Compliance Alerts'}
            </div>
            <ul className="space-y-2">
              {(isVi ? rate.alertsVi : rate.alertsEn).map((alert, idx) => (
                <li
                  key={idx}
                  className="text-xs text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 leading-relaxed"
                >
                  {alert}
                </li>
              ))}
            </ul>
          </div>

          {/* 1-Click Jump to RFQ with HS Pre-filled */}
          {onStartRfqWithHs && (
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                {isVi
                  ? `Tự động đính kèm mã HS ${activeProfile.hsCode} & yêu cầu ${rate.coForm} vào Báo giá.`
                  : `Auto-attach HS ${activeProfile.hsCode} and ${rate.coForm} requirement to your RFQ.`}
              </span>
              <button
                type="button"
                onClick={() =>
                  onStartRfqWithHs({
                    hsCode: activeProfile.hsCode,
                    title: isVi
                      ? `Thu mua ${activeProfile.nameVi} (HS ${activeProfile.hsCode} · ${corridor})`
                      : `Source ${activeProfile.nameEn} (HS ${activeProfile.hsCode} · ${corridor})`,
                    category: activeProfile.category,
                    destinationPort: isVi ? rate.portLabelVi : rate.portLabelEn,
                    details: isVi
                      ? `Mã HS: ${activeProfile.hsCode} | Hiệp định: ${corridor} (Thuế ưu đãi ${rate.ftaPct}%) | Yêu cầu chứng từ: ${rate.coForm}. ${(rate.alertsVi || []).join(' ')}`
                      : `HS Code: ${activeProfile.hsCode} | Corridor: ${corridor} (${rate.ftaPct}% FTA duty) | Docs: ${rate.coForm}. ${(rate.alertsEn || []).join(' ')}`,
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors shadow-xs whitespace-nowrap"
              >
                {isVi ? 'Tạo Báo giá (RFQ) kèm Mã HS này' : 'Launch RFQ with This HS Code'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
