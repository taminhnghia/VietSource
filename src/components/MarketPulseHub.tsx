import { useMemo, useState } from 'react';
import { DataProvenanceBadge } from './DataProvenanceBadge';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Ship,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { CurrencyCode, LangCode, ProductCategory } from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';

interface MarketPulseHubProps {
  lang: LangCode;
  currency: CurrencyCode;
  onStartRfq?: (preset: {
    title: string;
    category: ProductCategory;
    destinationPort: string;
    details: string;
  }) => void;
}

interface CommodityIndexItem {
  id: string;
  nameVi: string;
  nameEn: string;
  originVi: string;
  originEn: string;
  category: ProductCategory;
  hsCode: string;
  priceUsd: number;
  unitVi: string;
  unitEn: string;
  changePct: number;
  trend: number[];
  seasonStatusVi: string;
  seasonStatusEn: string;
  seasonTone: 'good' | 'peak' | 'tight';
}

const COMMODITY_INDICES: CommodityIndexItem[] = [
  {
    id: 'robusta',
    nameVi: 'Cà phê Robusta Nhân (G1 · Sàng 18)',
    nameEn: 'Vietnam Robusta Coffee (G1 · S18)',
    originVi: 'Đắk Lắk / Tây Nguyên',
    originEn: 'Dak Lak / Central Highlands',
    category: 'agri_coffee',
    hsCode: '0901.11',
    priceUsd: 4.85,
    unitVi: '/ kg FOB',
    unitEn: '/ kg FOB',
    changePct: 2.8,
    trend: [4.25, 4.38, 4.42, 4.55, 4.61, 4.70, 4.72, 4.85],
    seasonStatusVi: 'Đang chính vụ thu hoạch',
    seasonStatusEn: 'Main harvest season',
    seasonTone: 'peak',
  },
  {
    id: 'cashew_w320',
    nameVi: 'Nhân điều trắng W320',
    nameEn: 'White Cashew Kernels W320',
    originVi: 'Bình Phước / Đồng Nai',
    originEn: 'Binh Phuoc / Dong Nai',
    category: 'agri_coffee',
    hsCode: '0801.32',
    priceUsd: 6.45,
    unitVi: '/ kg FOB',
    unitEn: '/ kg FOB',
    changePct: -1.4,
    trend: [6.72, 6.68, 6.60, 6.58, 6.55, 6.52, 6.54, 6.45],
    seasonStatusVi: 'Giá tốt đặt cọc sớm',
    seasonStatusEn: 'Favorable forward lock',
    seasonTone: 'good',
  },
  {
    id: 'st25_rice',
    nameVi: 'Gạo thơm đặc sản ST25 (5% tấm)',
    nameEn: 'ST25 Fragrant Jasmine Rice',
    originVi: 'Sóc Trăng / An Giang',
    originEn: 'Soc Trang / An Giang',
    category: 'agri_coffee',
    hsCode: '1006.30',
    priceUsd: 0.92,
    unitVi: '/ kg FOB',
    unitEn: '/ kg FOB',
    changePct: 1.1,
    trend: [0.86, 0.87, 0.88, 0.89, 0.89, 0.90, 0.91, 0.92],
    seasonStatusVi: 'Nguồn cung ổn định',
    seasonStatusEn: 'Steady supply',
    seasonTone: 'good',
  },
  {
    id: 'black_pepper',
    nameVi: 'Tiêu đen xuất khẩu (550g/l)',
    nameEn: 'Export Black Pepper (550g/l)',
    originVi: 'Gia Lai / Đắk Lắk',
    originEn: 'Gia Lai / Dak Lak',
    category: 'agri_coffee',
    hsCode: '0904.11',
    priceUsd: 6.18,
    unitVi: '/ kg FOB',
    unitEn: '/ kg FOB',
    changePct: 4.2,
    trend: [5.40, 5.55, 5.62, 5.75, 5.82, 5.90, 5.93, 6.18],
    seasonStatusVi: 'Tồn kho cuối vụ hẹp',
    seasonStatusEn: 'Tight late-season stock',
    seasonTone: 'tight',
  },
  {
    id: 'pangasius',
    nameVi: 'Cá tra phi-lê đông lạnh (EU)',
    nameEn: 'Frozen Pangasius Fillets (EU)',
    originVi: 'Đồng Tháp / Cần Thơ',
    originEn: 'Dong Thap / Can Tho',
    category: 'agri_coffee',
    hsCode: '0304.62',
    priceUsd: 2.95,
    unitVi: '/ kg FOB',
    unitEn: '/ kg FOB',
    changePct: 0.7,
    trend: [2.82, 2.84, 2.87, 2.88, 2.90, 2.92, 2.93, 2.95],
    seasonStatusVi: 'Quanh năm · ASC',
    seasonStatusEn: 'Year-round · ASC',
    seasonTone: 'good',
  },
  {
    id: 'acacia_wood',
    nameVi: 'Gỗ keo nguyên liệu FSC (Sấy lò)',
    nameEn: 'FSC Acacia Kiln-Dried Timber',
    originVi: 'Bình Dương / Bình Định',
    originEn: 'Binh Duong / Binh Dinh',
    category: 'wood_furniture',
    hsCode: '4407.99',
    priceUsd: 420,
    unitVi: '/ m³ FOB',
    unitEn: '/ m³ FOB',
    changePct: -0.9,
    trend: [438, 434, 430, 428, 426, 425, 424, 420],
    seasonStatusVi: 'Dồi dào xưởng Q1',
    seasonStatusEn: 'Ample Q1 factory slots',
    seasonTone: 'good',
  },
  {
    id: 'cotton_yarn',
    nameVi: 'Sợi cotton chải kỹ Ne 30/1',
    nameEn: 'Combed Cotton Yarn Ne 30/1',
    originVi: 'TP.HCM / Nam Định',
    originEn: 'HCMC / Nam Dinh',
    category: 'garment_textile',
    hsCode: '5205.23',
    priceUsd: 3.12,
    unitVi: '/ kg FOB',
    unitEn: '/ kg FOB',
    changePct: -2.1,
    trend: [3.30, 3.28, 3.25, 3.22, 3.20, 3.19, 3.18, 3.12],
    seasonStatusVi: 'Có lợi đặt hàng Xuân Hè',
    seasonStatusEn: 'Ideal for SS27 booking',
    seasonTone: 'good',
  },
  {
    id: 'galv_steel',
    nameVi: 'Thép cuộn mạ kẽm Z120 (0.5mm)',
    nameEn: 'Galvanized Steel Coil Z120',
    originVi: 'Bình Dương / Bà Rịa - VT',
    originEn: 'Binh Duong / Ba Ria',
    category: 'cnc_electronics',
    hsCode: '7210.49',
    priceUsd: 785,
    unitVi: '/ tấn FOB',
    unitEn: '/ ton FOB',
    changePct: 1.6,
    trend: [755, 760, 762, 768, 770, 771, 773, 785],
    seasonStatusVi: 'Theo dõi thuế CBAM EU',
    seasonStatusEn: 'Watch EU CBAM filing',
    seasonTone: 'tight',
  },
];

const FREIGHT_RATES_40HC = [
  {
    id: 'cl_rtm',
    routeVi: 'Cát Lái → Rotterdam (Hà Lan)',
    routeEn: 'Cat Lai → Rotterdam (EU)',
    transitVi: '28–32 ngày',
    transitEn: '28–32 days',
    rateUsd: 2680,
    changePct: -4.2,
  },
  {
    id: 'cl_lax',
    routeVi: 'Cái Mép → Los Angeles (Mỹ)',
    routeEn: 'Cai Mep → Los Angeles (US)',
    transitVi: '16–20 ngày',
    transitEn: '16–20 days',
    rateUsd: 2950,
    changePct: 2.1,
  },
  {
    id: 'hp_yok',
    routeVi: 'Hải Phòng → Yokohama (Nhật)',
    routeEn: 'Hai Phong → Yokohama (JP)',
    transitVi: '8–11 ngày',
    transitEn: '8–11 days',
    rateUsd: 790,
    changePct: -1.8,
  },
  {
    id: 'hp_bus',
    routeVi: 'Hải Phòng → Busan (Hàn Quốc)',
    routeEn: 'Hai Phong → Busan (KR)',
    transitVi: '6–8 ngày',
    transitEn: '6–8 days',
    rateUsd: 640,
    changePct: -0.9,
  },
];

const MONTHS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// 0 = low/off, 1 = standard production, 2 = peak harvest / best booking price
const SEASON_MATRIX: {
  labelVi: string;
  labelEn: string;
  noteVi: string;
  noteEn: string;
  months: number[];
}[] = [
  {
    labelVi: 'Cà phê Robusta & Arabica',
    labelEn: 'Robusta & Arabica Coffee',
    noteVi: 'Đỉnh thu hoạch T11–T2, giá nhân tốt nhất để khóa hợp đồng cả năm.',
    noteEn: 'Peak harvest Nov–Feb; lock annual forward contracts early.',
    months: [2, 2, 1, 1, 1, 0, 0, 0, 0, 1, 2, 2],
  },
  {
    labelVi: 'Hạt điều thô & W320',
    labelEn: 'Raw Cashew & W320 Kernels',
    noteVi: 'Vụ chính Bình Phước T2–T5, nguồn nguyên liệu nội địa tươi nhất.',
    noteEn: 'Main Binh Phuoc harvest Feb–May with freshest kernel supply.',
    months: [1, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    labelVi: 'Gạo thơm ST25 & Jasmine',
    labelEn: 'ST25 & Jasmine Rice',
    noteVi: 'Vụ Đông Xuân (T2–T4) chất lượng gạo dẻo ngon và giá ổn định nhất.',
    noteEn: 'Winter-Spring crop (Feb–Apr) delivers peak aroma & grade.',
    months: [1, 2, 2, 2, 1, 1, 2, 2, 1, 1, 1, 1],
  },
  {
    labelVi: 'Gỗ & Nội thất ngoài trời',
    labelEn: 'Wood & Outdoor Furniture',
    noteVi: 'Đặt lịch xưởng T4–T8 để kịp giao mùa Xuân Hè EU/Mỹ năm sau.',
    noteEn: 'Book factory lines Apr–Aug ahead of EU/US spring retail season.',
    months: [1, 0, 1, 2, 2, 2, 2, 2, 1, 1, 1, 1],
  },
  {
    labelVi: 'Dệt may & Thời trang OEM',
    labelEn: 'Apparel & Textile OEM',
    noteVi: 'Cao điểm đặt đơn Thu Đông T3–T6, chú ý nghỉ Tết Nguyên Đán T1–T2.',
    noteEn: 'AW peak booking Mar–Jun; plan around Tet holiday in Jan–Feb.',
    months: [0, 0, 2, 2, 2, 2, 1, 1, 2, 2, 1, 1],
  },
  {
    labelVi: 'Thủy sản (Cá tra / Tôm)',
    labelEn: 'Seafood (Pangasius / Shrimp)',
    noteVi: 'Xuất khẩu đều quanh năm, cao điểm giao hàng siêu thị Q3–Q4.',
    noteEn: 'Steady year-round processing; peak holiday shipment Q3–Q4.',
    months: [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 1],
  },
];

const POLICY_ALERTS = [
  {
    id: 'eudr',
    tag: 'EUDR · EU',
    tone: 'bg-amber-50 border-amber-200 text-amber-800',
    titleVi: 'Yêu cầu tọa độ GPS chống phá rừng cho Cà phê & Gỗ xuất EU',
    titleEn: 'EU Deforestation-Free GPS polygon traceability for Coffee & Timber',
    descVi: 'Các nhà máy Việt Nam trên VietSource đã tích hợp Hộ chiếu số QR kèm tọa độ vùng trồng đạt chuẩn EUDR.',
    descEn: 'Verified Vietnamese exporters provide EUDR-ready QR Digital Passports with GPS farm polygons.',
    category: 'agri_coffee' as ProductCategory,
    port: 'Cảng Rotterdam, Hà Lan',
  },
  {
    id: 'cbam',
    tag: 'CBAM · EU',
    tone: 'bg-blue-50 border-blue-200 text-blue-800',
    titleVi: 'Khai báo phát thải carbon cho Thép, Nhôm & Vật liệu xây dựng',
    titleEn: 'Embedded carbon reporting for Steel, Aluminum & Industrial inputs',
    descVi: 'Ưu tiên chọn nhà máy có kiểm toán ISO 14064 / báo cáo phát thải trên mỗi tấn hàng để tối ưu phí biên giới carbon.',
    descEn: 'Choose factories providing verified ISO 14064 emissions per ton to minimize EU border carbon levies.',
    category: 'cnc_electronics' as ProductCategory,
    port: 'Cảng Hamburg, Đức',
  },
  {
    id: 'fda204',
    tag: 'FDA FSMA · US',
    tone: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    titleVi: 'Chuẩn truy xuất nhanh lô hàng Thực phẩm & Thủy sản vào Hoa Kỳ',
    titleEn: 'FDA FSMA 204 rapid lot traceability for US Food & Seafood imports',
    descVi: 'Các xưởng thủy sản, hạt điều và đồ uống Việt Nam đạt chứng nhận FDA / BRCGS sẵn sàng cấp mã lô KDE đầy đủ.',
    descEn: 'FDA & BRCGS certified factories supply full Key Data Elements (KDE) per shipment batch.',
    category: 'agri_coffee' as ProductCategory,
    port: 'Cảng Los Angeles, Mỹ',
  },
];

function MiniSparkline({ values, positive }: { values: number[]; positive: boolean }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 84;
      const y = 26 - ((v - min) / span) * 20;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const stroke = positive ? '#059669' : '#DC2626';
  return (
    <svg width="84" height="30" viewBox="0 0 84 30" className="shrink-0" aria-hidden="true">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export function MarketPulseHub({ lang, currency, onStartRfq }: MarketPulseHubProps) {
  const isVi = lang === 'vi';
  const [catFilter, setCatFilter] = useState<ProductCategory | 'all'>('all');

  const filteredCommodities = useMemo(
    () =>
      catFilter === 'all'
        ? COMMODITY_INDICES
        : COMMODITY_INDICES.filter((c) => c.category === catFilter),
    [catFilter],
  );

  return (
    <div className="space-y-6">
      <section className="bg-gradient-to-br from-[#0F294A] via-[#153A67] to-[#1D4ED8] text-white rounded-2xl p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-sky-200 tracking-wide">
            {isVi
              ? 'Bản tin Thị trường Xuất khẩu · Cập nhật tuần 51/2026'
              : 'Vietnam Export Market Pulse · Week 51/2026 Reference Index'}
          </p>
          <h1 className="text-xl sm:text-3xl font-bold leading-tight">
            {isVi
              ? 'Chỉ số Giá Xuất khẩu, Cước Container & Lịch Mùa vụ Việt Nam'
              : 'Vietnam Commodity Price Index, Container Rates & Harvest Calendar'}
          </h1>
          <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed">
            {isVi
              ? 'Số liệu tham chiếu giúp người mua quốc tế và chủ xưởng chọn đúng thời điểm khóa giá FOB, đặt tàu sớm và chuẩn bị hồ sơ hải quan EU/Mỹ/Nhật.'
              : 'Weekly reference indicators helping global buyers and Vietnamese factories lock optimal FOB rates, vessel space, and compliance packs.'}
          </p>
          <div className="pt-1">
            <DataProvenanceBadge
              provenance="demo_sample"
              lang={lang}
              source={isVi ? 'Tổng hợp tham chiếu thị trường XNK' : 'Reference export benchmark dataset'}
              updatedAt="21/12/2026"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 text-xs shrink-0">
          <div className="bg-white/10 border border-white/20 rounded-xl p-3">
            <div className="text-sky-200">{isVi ? 'Tuyến Cát Lái → EU' : 'Cat Lai → EU 40HC'}</div>
            <div className="text-base font-bold font-mono-num mt-0.5">{formatMoney(2680, currency)}</div>
            <div className="text-emerald-300 font-semibold font-mono-num">-4.2%</div>
          </div>
          <div className="bg-white/10 border border-white/20 rounded-xl p-3">
            <div className="text-sky-200">{isVi ? 'Robusta G1 FOB' : 'Robusta G1 FOB'}</div>
            <div className="text-base font-bold font-mono-num mt-0.5">{formatMoney(4.85, currency)}/kg</div>
            <div className="text-amber-200 font-semibold font-mono-num">+2.8%</div>
          </div>
        </div>
      </section>

      {/* Commodity Index Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#0F294A]">
              {isVi ? 'Bảng Chỉ số Giá Hàng hóa Xuất khẩu Chủ lực' : 'Core Vietnam Export Commodity Index'}
            </h2>
            <p className="text-xs text-slate-500">
              {isVi
                ? 'Giá tham chiếu FOB cảng chính Việt Nam · Quy đổi tự động theo tiền tệ bạn đang chọn.'
                : 'Indicative FOB Vietnam main port prices · Auto-converted to your selected currency.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['all', 'agri_coffee', 'wood_furniture', 'garment_textile', 'cnc_electronics'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                    catFilter === cat
                      ? 'bg-[#0F294A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'all' ? (isVi ? 'Tất cả' : 'All') : CATEGORY_LABELS[lang][cat]}
                </button>
              ),
            )}
          </div>
        </div>

        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-left text-xs border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">{isVi ? 'Mặt hàng & Vùng nguyên liệu' : 'Commodity & Origin'}</th>
                <th className="py-2.5 px-3 font-semibold">{isVi ? 'Mã HS' : 'HS Code'}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{isVi ? 'Giá tham chiếu' : 'Ref. FOB'}</th>
                <th className="py-2.5 px-3 font-semibold text-center">{isVi ? '8 tuần gần nhất' : '8-Week Trend'}</th>
                <th className="py-2.5 px-3 font-semibold text-right">{isVi ? 'Biến động tuần' : 'WoW'}</th>
                <th className="py-2.5 px-3 font-semibold">{isVi ? 'Mùa vụ & Tín hiệu' : 'Season Signal'}</th>
                <th className="py-2.5 pl-3 font-semibold text-right">{isVi ? 'Hành động' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCommodities.map((item) => {
                const up = item.changePct >= 0;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 pr-3">
                      <div className="font-bold text-[#0F294A]">
                        {isVi ? item.nameVi : item.nameEn}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {isVi ? item.originVi : item.originEn}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono-num text-slate-600">{item.hsCode}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-bold text-[#1D4ED8] whitespace-nowrap">
                      {formatMoney(item.priceUsd, currency)}{' '}
                      <span className="font-normal text-slate-500 text-[11px]">
                        {isVi ? item.unitVi : item.unitEn}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex justify-center">
                        <MiniSparkline values={item.trend} positive={up} />
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-bold whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-0.5 ${
                          up ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {up ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                        {up ? '+' : ''}
                        {item.changePct}%
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${
                          item.seasonTone === 'good'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : item.seasonTone === 'peak'
                              ? 'bg-blue-50 border-blue-200 text-[#1D4ED8]'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        {isVi ? item.seasonStatusVi : item.seasonStatusEn}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      {onStartRfq && (
                        <button
                          type="button"
                          onClick={() =>
                            onStartRfq({
                              title: `${isVi ? item.nameVi : item.nameEn} (HS ${item.hsCode})`,
                              category: item.category,
                              destinationPort: 'Cảng Rotterdam, Hà Lan',
                              details: isVi
                                ? `Khảo sát báo giá FOB tham chiếu ${item.priceUsd} USD ${item.unitVi} từ vùng ${item.originVi}.`
                                : `Requesting FOB quote near index ${item.priceUsd} USD ${item.unitEn} from ${item.originEn}.`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap"
                        >
                          {isVi ? 'Xin báo giá' : 'RFQ'}
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Container 40HC Spot Freight & Policy Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Ship className="w-4 h-4 text-[#0284C7]" />
            <h2 className="text-sm sm:text-base font-bold text-[#0F294A]">
              {isVi ? 'Cước Container 40HC Tham chiếu' : 'Spot Ocean Freight (40HC)'}
            </h2>
          </div>
          <div className="space-y-2.5">
            {FREIGHT_RATES_40HC.map((r) => (
              <div
                key={r.id}
                className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[#0F294A] truncate">
                    {isVi ? r.routeVi : r.routeEn}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {isVi ? `Thời gian: ${r.transitVi}` : `Transit: ${r.transitEn}`}
                  </div>
                </div>
                <div className="text-right shrink-0 font-mono-num">
                  <div className="text-sm font-bold text-[#1D4ED8]">
                    {formatMoney(r.rateUsd, currency)}
                  </div>
                  <div
                    className={`text-[11px] font-semibold ${
                      r.changePct <= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {r.changePct > 0 ? '+' : ''}
                    {r.changePct}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm sm:text-base font-bold text-[#0F294A]">
              {isVi ? 'Bản tin Chính sách & Hàng rào Kỹ thuật' : 'Trade Policy & Compliance Alerts'}
            </h2>
          </div>
          <div className="space-y-3">
            {POLICY_ALERTS.map((a) => (
              <div key={a.id} className="p-4 border border-slate-200 rounded-xl space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${a.tone}`}>
                    {a.tag}
                  </span>
                  {onStartRfq && (
                    <button
                      type="button"
                      onClick={() =>
                        onStartRfq({
                          title: isVi ? a.titleVi : a.titleEn,
                          category: a.category,
                          destinationPort: a.port,
                          details: isVi ? a.descVi : a.descEn,
                        })
                      }
                      className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      {isVi ? 'Tìm xưởng đạt chuẩn →' : 'Match compliant factories →'}
                    </button>
                  )}
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-[#0F294A]">
                  {isVi ? a.titleVi : a.titleEn}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isVi ? a.descVi : a.descEn}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 12-Month Vietnam Harvest & Production Calendar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="text-sm sm:text-base font-bold text-[#0F294A]">
              {isVi ? 'Lịch Mùa vụ Thu hoạch & Cao điểm Sản xuất Việt Nam' : 'Vietnam 12-Month Harvest & Production Calendar'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-600 inline-block" />
              {isVi ? 'Cao điểm / Giá tốt nhất' : 'Peak / Best Price'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sky-200 inline-block" />
              {isVi ? 'Sản xuất ổn định' : 'Normal Run'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 inline-block" />
              {isVi ? 'Trái vụ / Nghỉ lễ' : 'Off-peak / Holiday'}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-xs border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 text-left font-semibold w-52">{isVi ? 'Nhóm ngành' : 'Sector'}</th>
                {(isVi ? MONTHS : MONTHS_EN).map((m) => (
                  <th key={m} className="py-2 px-1 text-center font-mono-num font-semibold w-9">
                    {m}
                  </th>
                ))}
                <th className="py-2 pl-3 text-left font-semibold">{isVi ? 'Ghi chú đặt hàng' : 'Booking Note'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {SEASON_MATRIX.map((row) => (
                <tr key={row.labelEn}>
                  <td className="py-2.5 pr-3 font-semibold text-[#0F294A]">
                    {isVi ? row.labelVi : row.labelEn}
                  </td>
                  {row.months.map((lv, idx) => (
                    <td key={idx} className="py-2.5 px-1 text-center">
                      <span
                        title={
                          lv === 2
                            ? isVi
                              ? 'Cao điểm / Giá tốt'
                              : 'Peak / Best Price'
                            : lv === 1
                              ? isVi
                                ? 'Ổn định'
                                : 'Normal'
                              : isVi
                                ? 'Trái vụ / Nghỉ lễ'
                                : 'Off-peak'
                        }
                        className={`block h-5 rounded-md mx-auto ${
                          lv === 2
                            ? 'bg-emerald-600'
                            : lv === 1
                              ? 'bg-sky-200'
                              : 'bg-slate-100 border border-slate-200/80'
                        }`}
                      />
                    </td>
                  ))}
                  <td className="py-2.5 pl-3 text-[11px] text-slate-600 leading-snug">
                    {isVi ? row.noteVi : row.noteEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
