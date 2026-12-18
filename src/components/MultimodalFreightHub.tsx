import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Leaf,
  Plane,
  ShieldCheck,
  Ship,
  TrainFront,
  Zap,
} from 'lucide-react';
import { CurrencyCode, LangCode, ProductCategory } from '../types';
import { formatMoney } from '../i18n/translations';

interface MultimodalFreightHubProps {
  lang: LangCode;
  currency: CurrencyCode;
  onStartRfqWithRoute?: (preset: {
    title: string;
    category: ProductCategory;
    destinationPort: string;
    details: string;
  }) => void;
}

interface CorridorPreset {
  id: string;
  labelVi: string;
  labelEn: string;
  portNameVi: string;
  portNameEn: string;
  seaRatePerCbmUsd: number;
  seaDays: string;
  railAvailable: boolean;
  railRatePerCbmUsd: number;
  railDays: string;
  seaAirRatePerKgUsd: number;
  seaAirDays: string;
  airRatePerKgUsd: number;
  airDays: string;
}

const ROUTES: CorridorPreset[] = [
  {
    id: 'eu_rotterdam',
    labelVi: 'TP.HCM / Hải Phòng → Rotterdam / Hamburg (EU)',
    labelEn: 'Vietnam → Rotterdam / Hamburg (EU)',
    portNameVi: 'Cảng Rotterdam, Hà Lan',
    portNameEn: 'Rotterdam Port, Netherlands',
    seaRatePerCbmUsd: 88,
    seaDays: '28–33',
    railAvailable: true,
    railRatePerCbmUsd: 168,
    railDays: '18–22',
    seaAirRatePerKgUsd: 2.85,
    seaAirDays: '12–15',
    airRatePerKgUsd: 4.9,
    airDays: '3–5',
  },
  {
    id: 'us_la',
    labelVi: 'Cát Lái / Cái Mép → Los Angeles / Long Beach (Mỹ)',
    labelEn: 'Vietnam → Los Angeles / Long Beach (US)',
    portNameVi: 'Cảng Los Angeles, Hoa Kỳ',
    portNameEn: 'Los Angeles Port, USA',
    seaRatePerCbmUsd: 96,
    seaDays: '20–25',
    railAvailable: false,
    railRatePerCbmUsd: 0,
    railDays: '—',
    seaAirRatePerKgUsd: 3.1,
    seaAirDays: '11–14',
    airRatePerKgUsd: 5.2,
    airDays: '3–4',
  },
  {
    id: 'jp_tokyo',
    labelVi: 'Hải Phòng / Cát Lái → Tokyo / Osaka (Nhật Bản)',
    labelEn: 'Vietnam → Tokyo / Osaka (Japan)',
    portNameVi: 'Cảng Tokyo, Nhật Bản',
    portNameEn: 'Tokyo Port, Japan',
    seaRatePerCbmUsd: 52,
    seaDays: '8–11',
    railAvailable: false,
    railRatePerCbmUsd: 0,
    railDays: '—',
    seaAirRatePerKgUsd: 1.95,
    seaAirDays: '6–8',
    airRatePerKgUsd: 3.1,
    airDays: '2–3',
  },
  {
    id: 'kr_busan',
    labelVi: 'Hải Phòng / Đà Nẵng → Busan / Incheon (Hàn Quốc)',
    labelEn: 'Vietnam → Busan / Incheon (South Korea)',
    portNameVi: 'Cảng Busan, Hàn Quốc',
    portNameEn: 'Busan Port, South Korea',
    seaRatePerCbmUsd: 46,
    seaDays: '6–9',
    railAvailable: false,
    railRatePerCbmUsd: 0,
    railDays: '—',
    seaAirRatePerKgUsd: 1.75,
    seaAirDays: '5–7',
    airRatePerKgUsd: 2.8,
    airDays: '2–3',
  },
  {
    id: 'uk_london',
    labelVi: 'Cát Lái / Cái Mép → London Gateway (Vương quốc Anh)',
    labelEn: 'Vietnam → London Gateway (UK)',
    portNameVi: 'Cảng London Gateway, Vương quốc Anh',
    portNameEn: 'London Gateway, UK',
    seaRatePerCbmUsd: 94,
    seaDays: '30–35',
    railAvailable: true,
    railRatePerCbmUsd: 185,
    railDays: '20–24',
    seaAirRatePerKgUsd: 2.95,
    seaAirDays: '13–15',
    airRatePerKgUsd: 5.05,
    airDays: '3–5',
  },
];

export function MultimodalFreightHub({
  lang,
  currency,
  onStartRfqWithRoute,
}: MultimodalFreightHubProps) {
  const isVi = lang === 'vi';
  const [routeId, setRouteId] = useState(ROUTES[0].id);
  const [weightKg, setWeightKg] = useState(2400);
  const [volumeCbm, setVolumeCbm] = useState(8.5);
  const [cargoValueUsd, setCargoValueUsd] = useState(32000);
  const [includeInsurance, setIncludeInsurance] = useState(true);

  const route = ROUTES.find((r) => r.id === routeId) || ROUTES[0];

  const quotes = useMemo(() => {
    const safeKg = Math.max(10, weightKg || 100);
    const safeCbm = Math.max(0.5, volumeCbm || 1);
    const safeVal = Math.max(500, cargoValueUsd || 1000);

    // Chargeable air weight = max(actual kg, CBM * 167)
    const airChargeableKg = Math.max(safeKg, Math.ceil(safeCbm * 167));
    // Ocean revenue ton = max(CBM, metric tons)
    const seaBillableUnits = Math.max(safeCbm, safeKg / 1000);
    const localThcVnUsd = 185;

    const buildMode = (
      id: 'sea' | 'rail' | 'sea_air' | 'air',
      titleVi: string,
      titleEn: string,
      tagVi: string,
      tagEn: string,
      days: string,
      baseFreightUsd: number,
      co2Kg: number,
      available: boolean,
    ) => {
      const cifBase = safeVal + baseFreightUsd + localThcVnUsd;
      const insuredSumUsd = Number((cifBase * 1.1).toFixed(2));
      const insuranceUsd = includeInsurance ? Number((insuredSumUsd * 0.0035).toFixed(2)) : 0;
      const totalUsd = Number((baseFreightUsd + localThcVnUsd + insuranceUsd).toFixed(2));
      return {
        id,
        titleVi,
        titleEn,
        tagVi,
        tagEn,
        days,
        baseFreightUsd: Number(baseFreightUsd.toFixed(2)),
        localThcVnUsd,
        insuredSumUsd,
        insuranceUsd,
        totalUsd,
        co2Kg: Math.round(co2Kg),
        available,
      };
    };

    return [
      buildMode(
        'sea',
        'Đường biển (LCL / FCL)',
        'Ocean Freight (LCL / FCL)',
        'Tiết kiệm tối đa · CO2 thấp nhất',
        'Lowest Cost · Lowest CO2',
        route.seaDays,
        seaBillableUnits * route.seaRatePerCbmUsd,
        safeKg * 0.14,
        true,
      ),
      buildMode(
        'rail',
        'Đường sắt Liên vận Á – Âu',
        'Eurasia Intermodal Rail',
        'Nhanh hơn biển 35% · Ổn định lịch',
        '35% Faster Than Ocean',
        route.railDays,
        route.railAvailable ? seaBillableUnits * route.railRatePerCbmUsd : 0,
        safeKg * 0.36,
        route.railAvailable,
      ),
      buildMode(
        'sea_air',
        'Kết hợp Biển + Hàng không (Sea-Air)',
        'Hybrid Sea-Air (via Singapore / Dubai)',
        'Cân bằng chi phí & tốc độ',
        'Best Cost-Speed Balance',
        route.seaAirDays,
        airChargeableKg * route.seaAirRatePerKgUsd,
        safeKg * 1.35,
        true,
      ),
      buildMode(
        'air',
        'Đường Hàng không Tốc hành (Air Cargo)',
        'Direct Air Cargo Express',
        'Nhanh nhất cho hàng mẫu & gấp',
        'Fastest Urgent Transit',
        route.airDays,
        airChargeableKg * route.airRatePerKgUsd,
        safeKg * 4.2,
        true,
      ),
    ];
  }, [route, weightKg, volumeCbm, cargoValueUsd, includeInsurance]);

  const iconForMode = (id: string) => {
    if (id === 'sea') return Ship;
    if (id === 'rail') return TrainFront;
    if (id === 'sea_air') return Zap;
    return Plane;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="vs-hero-surface border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
            <Ship className="w-4 h-4" />
            {isVi
              ? 'Cổng So sánh Cước Đa Phương thức & Bảo hiểm Hàng hóa 110% CIF'
              : 'Multimodal Freight Comparison (Sea · Rail · Air) & 110% CIF Insurance'}
          </div>
          <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
            {isVi
              ? 'Đối chiếu tức thời Đường biển · Đường sắt · Biển-Bay · Hàng không & Bảo hiểm All-Risks'
              : 'Instant Side-by-Side Ocean, Rail, Sea-Air & Air Cargo Quotes with All-Risks Coverage'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            {isVi
              ? 'Tính chính xác cước vận tải, trọng lượng quy đổi hàng không (1 CBM = 167 kg), phí bảo hiểm mọi rủi ro 110% giá trị CIF (0.35%) và ước lượng phát thải CO2e cho báo cáo CBAM.'
              : 'Calculates billable freight, air volumetric weight (1 CBM = 167 kg), optional 110% CIF All-Risks marine insurance (0.35%), and CO2e carbon footprint.'}
          </p>
        </div>

        {/* Inputs Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <label className="md:col-span-4 block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Tuyến xuất khẩu từ Việt Nam' : 'Vietnam Export Corridor'}
            </span>
            <select
              value={routeId}
              onChange={(e) => setRouteId(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl"
            >
              {ROUTES.map((r) => (
                <option key={r.id} value={r.id}>
                  {isVi ? r.labelVi : r.labelEn}
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-2 block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Trọng lượng (kg)' : 'Weight (kg)'}
            </span>
            <input
              type="number"
              min={10}
              step={100}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value) || 10)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-xl"
            />
          </label>

          <label className="md:col-span-2 block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Thể tích (CBM)' : 'Volume (CBM)'}
            </span>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={volumeCbm}
              onChange={(e) => setVolumeCbm(Number(e.target.value) || 0.5)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-xl"
            />
          </label>

          <label className="md:col-span-2 block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Giá trị hàng (USD)' : 'Cargo Value (USD)'}
            </span>
            <input
              type="number"
              min={500}
              step={1000}
              value={cargoValueUsd}
              onChange={(e) => setCargoValueUsd(Number(e.target.value) || 500)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-xl"
            />
          </label>

          <label className="md:col-span-2 flex items-center gap-2 p-2.5 bg-white border border-[#BFDBFE] rounded-xl cursor-pointer self-end">
            <input
              type="checkbox"
              checked={includeInsurance}
              onChange={(e) => setIncludeInsurance(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8]"
            />
            <span className="text-[11px] font-semibold text-[#0F294A] leading-tight">
              {isVi ? 'Bảo hiểm 110% CIF (0.35%)' : '110% CIF Insurance'}
            </span>
          </label>
        </div>
      </div>

      {/* 4-Mode Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {quotes.map((q) => {
          const Icon = iconForMode(q.id);
          return (
            <article
              key={q.id}
              className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                q.available
                  ? 'border-slate-200 vs-card-luxury shadow-[0_4px_16px_rgba(15,41,74,0.03)]'
                  : 'border-slate-200/70 opacity-60'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono-num font-bold text-[#0284C7]">
                    {q.available ? `${q.days} ${isVi ? 'ngày' : 'days'}` : isVi ? 'Không áp dụng' : 'N/A'}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    {isVi ? q.titleVi : q.titleEn}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isVi ? q.tagVi : q.tagEn}
                  </p>
                </div>

                {q.available ? (
                  <>
                    <div className="pt-2 border-t border-slate-100">
                      <div className="text-[11px] text-slate-500">
                        {isVi ? 'Tổng chi phí vận tải ước tính' : 'Est. Total Logistics Cost'}
                      </div>
                      <div className="text-xl font-mono-num font-bold text-[#1D4ED8]">
                        {formatMoney(q.totalUsd, currency)}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-slate-600 bg-[#F8FAFC] rounded-xl p-3 border border-slate-100">
                      <div className="flex justify-between">
                        <span>{isVi ? 'Cước vận chuyển chính' : 'Main Freight'}</span>
                        <span className="font-mono-num font-medium text-[#0F294A]">
                          {formatMoney(q.baseFreightUsd, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>{isVi ? 'Phụ phí cảng / sân bay VN' : 'VN Local THC'}</span>
                        <span className="font-mono-num font-medium text-[#0F294A]">
                          {formatMoney(q.localThcVnUsd, currency)}
                        </span>
                      </div>
                      {includeInsurance && (
                        <div className="flex justify-between text-emerald-700 font-medium">
                          <span>{isVi ? 'Bảo hiểm 110% CIF' : '110% CIF Ins.'}</span>
                          <span className="font-mono-num">
                            {formatMoney(q.insuranceUsd, currency)}
                          </span>
                        </div>
                      )}
                      <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Leaf className="w-3 h-3 text-emerald-600" />
                          CO2e
                        </span>
                        <span className="font-mono-num">{q.co2Kg.toLocaleString()} kg</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 py-4">
                    {isVi
                      ? 'Đường sắt liên vận Á–Âu áp dụng cho các tuyến đi Châu Âu & Vương quốc Anh.'
                      : 'Eurasia rail applies to EU and UK overland corridors.'}
                  </p>
                )}
              </div>

              {q.available && onStartRfqWithRoute && (
                <button
                  type="button"
                  onClick={() =>
                    onStartRfqWithRoute({
                      title: isVi
                        ? `Báo giá CIF kèm vận tải ${q.titleVi} → ${route.portNameVi}`
                        : `CIF Sourcing with ${q.titleEn} → ${route.portNameEn}`,
                      category: 'packaging_logistics',
                      destinationPort: isVi ? route.portNameVi : route.portNameEn,
                      details: isVi
                        ? `Phương thức vận chuyển: ${q.titleVi} (${q.days} ngày) | Khối lượng: ${weightKg}kg / ${volumeCbm} CBM | Ước tính cước: $${q.totalUsd}${includeInsurance ? ` (Đã gồm Bảo hiểm All-Risks 110% CIF trị giá $${q.insuredSumUsd})` : ''}.`
                        : `Mode: ${q.titleEn} (${q.days}d) | Cargo: ${weightKg}kg / ${volumeCbm} CBM | Est. Logistics: $${q.totalUsd}${includeInsurance ? ` (Includes 110% CIF All-Risks coverage for $${q.insuredSumUsd})` : ''}.`,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl hover:bg-[#1D4ED8] hover:text-white transition-colors"
                >
                  {isVi ? 'Chọn tuyến & tạo RFQ' : 'Select & Launch RFQ'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </article>
          );
        })}
      </div>

      {/* Insurance Coverage Assurance Footer */}
      {includeInsurance && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-emerald-950">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong className="font-bold">
              {isVi ? 'Bảo hiểm Hàng hóa Xuất khẩu All-Risks (ICC-A · 110% CIF):' : 'ICC-A All-Risks Marine Insurance (110% CIF):'}
            </strong>{' '}
            {isVi
              ? `Bảo vệ toàn diện giá trị hàng hóa cộng 10% lợi nhuận kỳ vọng (tổng mức bảo vệ ~${formatMoney(
                  quotes[0].insuredSumUsd,
                  currency,
                )}) trước mọi rủi ro ẩm mốc, vỡ hỏng, mất cắp hoặc thiên tai suốt chặng từ xưởng Việt Nam tới cảng đích.`
              : `Covers 110% of CIF invoice value (~${formatMoney(
                  quotes[0].insuredSumUsd,
                  currency,
                )}) against transit damage, moisture, theft, and marine perils door-to-port.`}
          </div>
        </div>
      )}
    </div>
  );
}
