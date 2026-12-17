import { useMemo, useState } from 'react';
import { Anchor, ArrowRight, Calculator, Ship } from 'lucide-react';
import { CurrencyCode, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';
import {
  ContainerType,
  GLOBAL_DEST_PORTS,
  VESSEL_SAILINGS,
  VesselSailing,
  VN_ORIGIN_PORTS,
} from '../data/vesselSchedules';

interface VesselSchedulePanelProps {
  lang: LangCode;
  currency: CurrencyCode;
  onRequestRfqWithRoute?: () => void;
}

const CONTAINER_OPTIONS: { value: ContainerType; labelVi: string; labelEn: string }[] = [
  { value: '20GP', labelVi: 'Container 20 feet khô (20GP)', labelEn: '20ft Dry (20GP)' },
  { value: '40GP', labelVi: 'Container 40 feet khô (40GP)', labelEn: '40ft Dry (40GP)' },
  { value: '40HC', labelVi: 'Container 40 feet cao (40HC)', labelEn: '40ft High Cube (40HC)' },
  { value: '40RF', labelVi: 'Container 40 feet lạnh (40RF)', labelEn: '40ft Reefer (40RF)' },
];

export function VesselSchedulePanel({
  lang,
  currency,
  onRequestRfqWithRoute,
}: VesselSchedulePanelProps) {
  const isVi = lang === 'vi';
  const [origin, setOrigin] = useState<string>(VN_ORIGIN_PORTS[0]);
  const [dest, setDest] = useState<string>(GLOBAL_DEST_PORTS[0]);
  const [containerType, setContainerType] = useState<ContainerType>('40HC');
  const [directOnly, setDirectOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'price' | 'transit'>('price');
  const [selectedId, setSelectedId] = useState<string>(VESSEL_SAILINGS[0].id);
  const [cargoValueUsd, setCargoValueUsd] = useState<number>(45000);
  const [containerQty, setContainerQty] = useState<number>(1);

  const filtered = useMemo(() => {
    const list = VESSEL_SAILINGS.filter((s) => {
      if (origin !== VN_ORIGIN_PORTS[0] && s.originPort !== origin) return false;
      if (dest !== GLOBAL_DEST_PORTS[0] && s.destPort !== dest) return false;
      if (directOnly && !s.direct) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'transit') return a.transitDays - b.transitDays;
      return a.ratesUsd[containerType] - b.ratesUsd[containerType];
    });
  }, [origin, dest, directOnly, sortBy, containerType]);

  const activeSailing: VesselSailing | null =
    filtered.find((s) => s.id === selectedId) || filtered[0] || null;

  const oceanFreightTotalUsd = activeSailing
    ? activeSailing.ratesUsd[containerType] * containerQty
    : 0;
  const localChargesTotalUsd = activeSailing ? activeSailing.localThcUsd * containerQty : 0;
  const marineInsuranceUsd = Number((cargoValueUsd * 0.0035).toFixed(2));
  const estLandedTotalUsd = Number(
    (cargoValueUsd + oceanFreightTotalUsd + localChargesTotalUsd + marineInsuranceUsd).toFixed(2),
  );

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#C2410C] inline-flex items-center gap-1.5">
              <Ship className="w-4 h-4" />
              {isVi
                ? 'Lịch tàu xuất khẩu từ các cảng lớn Việt Nam'
                : 'Vietnam Export Port Container Vessel Schedules'}
            </p>
            <h2 className="text-base sm:text-xl font-bold text-slate-900">
              {isVi
                ? 'Tra cứu lịch tàu container & so sánh cước biển theo tuyến cảng'
                : 'Container Sailing Schedule & Port-to-Port Sea Freight Comparator'}
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-mono-num">
            {isVi ? `Hiển thị ${filtered.length} chuyến tàu dự kiến` : `${filtered.length} scheduled sailings`}
          </span>
        </div>

        {/* Route & Container Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <label>
            <span className="font-medium text-slate-600 block mb-1">
              {isVi ? 'Cảng đi (Việt Nam)' : 'Origin Port (Vietnam)'}
            </span>
            <select
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
            >
              {VN_ORIGIN_PORTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="font-medium text-slate-600 block mb-1">
              {isVi ? 'Cảng đích toàn cầu' : 'Destination Port'}
            </span>
            <select
              value={dest}
              onChange={(e) => setDest(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
            >
              {GLOBAL_DEST_PORTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="font-medium text-slate-600 block mb-1">
              {isVi ? 'Loại Container' : 'Container Size'}
            </span>
            <select
              value={containerType}
              onChange={(e) => setContainerType(e.target.value as ContainerType)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 font-mono-num"
            >
              {CONTAINER_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {isVi ? c.labelVi : c.labelEn}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span className="font-medium text-slate-600 block mb-1">
              {isVi ? 'Sắp xếp ưu tiên' : 'Sort By'}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'price' | 'transit')}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
            >
              <option value="price">{isVi ? 'Cước biển thấp nhất' : 'Lowest Ocean Rate'}</option>
              <option value="transit">{isVi ? 'Thời gian hành trình nhanh nhất' : 'Fastest Transit Time'}</option>
            </select>
          </label>

          <div className="flex items-end">
            <label className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg cursor-pointer">
              <span className="font-medium text-slate-700">
                {isVi ? 'Chỉ tàu đi thẳng' : 'Direct Only'}
              </span>
              <input
                type="checkbox"
                checked={directOnly}
                onChange={(e) => setDirectOnly(e.target.checked)}
                className="w-4 h-4 accent-[#C2410C]"
              />
            </label>
          </div>
        </div>

        {/* Sailing Comparison Table */}
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            {isVi
              ? 'Không tìm thấy chuyến tàu khớp bộ lọc. Hãy thử mở rộng cảng đi hoặc tắt chế độ chỉ tàu đi thẳng.'
              : 'No sailings match this filter. Try broadening ports or allowing transshipment.'}
          </div>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">{isVi ? 'Hãng tàu & Chuyến' : 'Carrier & Vessel'}</th>
                  <th className="py-2.5 px-3 font-semibold">{isVi ? 'Tuyến cảng' : 'Port Corridor'}</th>
                  <th className="py-2.5 px-3 font-semibold font-mono-num">{isVi ? 'Rời cảng (ETD)' : 'ETD'}</th>
                  <th className="py-2.5 px-3 font-semibold font-mono-num">{isVi ? 'Cập cảng (ETA)' : 'ETA'}</th>
                  <th className="py-2.5 px-3 font-semibold">{isVi ? 'Hành trình' : 'Transit'}</th>
                  <th className="py-2.5 px-3 font-semibold font-mono-num text-right">
                    {isVi ? `Cước ${containerType}` : `${containerType} Rate`}
                  </th>
                  <th className="py-2.5 pl-3 font-semibold text-right">{isVi ? 'Dự tính' : 'Select'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((s) => {
                  const isSelected = activeSailing?.id === s.id;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedId(s.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-orange-50/50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 pr-3">
                        <div className="font-bold text-slate-900">{s.carrier}</div>
                        <div className="text-[11px] font-mono-num text-slate-500">
                          {s.vesselName} · {s.voyage}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800 flex items-center gap-1.5">
                          <span>{s.originPort.split('(')[0].trim()}</span>
                          <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{s.destPort.split('(')[0].trim()}</span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {isVi ? 'Chốt chứng từ SI/VGM:' : 'Cut-off:'}{' '}
                          <span className="font-mono-num">{s.siCutoff}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-num font-semibold text-slate-900">
                        {s.etd}
                      </td>
                      <td className="py-3 px-3 font-mono-num font-semibold text-emerald-800">
                        {s.eta}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono-num font-semibold text-slate-900">
                          {s.transitDays} {isVi ? 'ngày' : 'days'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {s.direct
                            ? isVi
                              ? 'Đi thẳng (Direct)'
                              : 'Direct Sailing'
                            : isVi
                              ? `Chuyển tải tại ${s.transshipVia}`
                              : `Via ${s.transshipVia}`}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num">
                        <div className="font-bold text-[#C2410C] text-sm">
                          {formatMoney(s.ratesUsd[containerType], currency)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          +{formatMoney(s.localThcUsd, currency)} THC
                        </div>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedId(s.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                            isSelected
                              ? 'bg-[#C2410C] text-white'
                              : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                          }`}
                        >
                          {isSelected
                            ? isVi
                              ? 'Đang chọn'
                              : 'Selected'
                            : isVi
                              ? 'Tính chi phí'
                              : 'Estimate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Instant Landed Cost & Arrival Estimator */}
      {activeSailing && (
        <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 space-y-3.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Calculator className="w-4 h-4 text-[#C2410C]" />
              {isVi
                ? 'Dự toán tổng chi phí CIF về cảng đích theo chuyến tàu đang chọn'
                : 'Port-to-Port CIF Landed Cost Estimator'}
            </div>
            <p className="text-xs text-slate-600">
              <strong>{activeSailing.carrier}</strong> ({activeSailing.vesselName}) ·{' '}
              {activeSailing.originPort} → {activeSailing.destPort} ·{' '}
              {isVi ? 'Dự kiến cập cảng:' : 'Est. ETA:'}{' '}
              <strong className="font-mono-num text-emerald-700">{activeSailing.eta}</strong>
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label>
                <span className="font-medium text-slate-600 block mb-1">
                  {isVi ? 'Giá trị lô hàng FOB (USD)' : 'FOB Cargo Value (USD)'}
                </span>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={cargoValueUsd}
                  onChange={(e) => setCargoValueUsd(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num text-sm"
                />
              </label>
              <label>
                <span className="font-medium text-slate-600 block mb-1">
                  {isVi ? `Số lượng Container (${containerType})` : `Containers (${containerType})`}
                </span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={containerQty}
                  onChange={(e) => setContainerQty(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono-num text-sm"
                />
              </label>
            </div>
          </div>

          <div className="lg:col-span-5 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>{isVi ? 'Giá trị lô hàng tại cảng đi (FOB)' : 'FOB Goods Value'}</span>
              <span className="font-mono-num text-slate-900">{formatMoney(cargoValueUsd, currency)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>
                {isVi ? `Cước tàu biển (${containerQty} × ${containerType})` : `Ocean Freight (${containerQty} × ${containerType})`}
              </span>
              <span className="font-mono-num text-slate-900">{formatMoney(oceanFreightTotalUsd, currency)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{isVi ? 'Phụ phí cảng đi & Chứng từ (THC/Docs)' : 'Origin THC & Docs'}</span>
              <span className="font-mono-num text-slate-900">{formatMoney(localChargesTotalUsd, currency)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{isVi ? 'Bảo hiểm hàng hải quốc tế (0,35%)' : 'Marine Insurance (0.35%)'}</span>
              <span className="font-mono-num text-slate-900">{formatMoney(marineInsuranceUsd, currency)}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-slate-900">
              <span>{isVi ? 'Tổng dự toán giao đến cảng đích' : 'Estimated CIF Total'}</span>
              <span className="font-mono-num text-[#C2410C]">{formatMoney(estLandedTotalUsd, currency)}</span>
            </div>
            {onRequestRfqWithRoute && (
              <button
                type="button"
                onClick={onRequestRfqWithRoute}
                className="w-full mt-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] transition-colors"
              >
                <Anchor className="w-3.5 h-3.5" />
                {isVi ? 'Đăng yêu cầu báo giá kèm tuyến tàu này' : 'Post RFQ for This Port Route'}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
