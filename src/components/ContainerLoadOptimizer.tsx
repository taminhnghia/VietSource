import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  CheckCircle2,
  Container,
  Layers,
  Scale,
  Ship,
} from 'lucide-react';
import { CurrencyCode, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';

interface ContainerLoadOptimizerProps {
  lang: LangCode;
  currency: CurrencyCode;
  onJumpToLcl?: () => void;
  onJumpToFreight?: () => void;
}

type ContainerTypeId = '20DC' | '40DC' | '40HC';

interface ContainerSpec {
  id: ContainerTypeId;
  labelVi: string;
  labelEn: string;
  innerL: number; // cm
  innerW: number; // cm
  innerH: number; // cm
  maxPayloadKg: number;
  volumeCbm: number;
  estOceanUsd: number;
}

interface CartonPreset {
  id: string;
  nameVi: string;
  nameEn: string;
  l: number;
  w: number;
  h: number;
  weightKg: number;
  qty: number;
}

const CONTAINERS: ContainerSpec[] = [
  {
    id: '20DC',
    labelVi: "Container 20' Tiêu chuẩn (20' DC)",
    labelEn: "20' Standard Dry (20' DC)",
    innerL: 590,
    innerW: 235,
    innerH: 239,
    maxPayloadKg: 28200,
    volumeCbm: 33.2,
    estOceanUsd: 1680,
  },
  {
    id: '40DC',
    labelVi: "Container 40' Tiêu chuẩn (40' DC)",
    labelEn: "40' Standard Dry (40' DC)",
    innerL: 1203,
    innerW: 235,
    innerH: 239,
    maxPayloadKg: 28600,
    volumeCbm: 67.7,
    estOceanUsd: 2650,
  },
  {
    id: '40HC',
    labelVi: "Container 40' Cao (40' HC)",
    labelEn: "40' High Cube (40' HC)",
    innerL: 1203,
    innerW: 235,
    innerH: 269,
    maxPayloadKg: 28560,
    volumeCbm: 76.3,
    estOceanUsd: 2890,
  },
];

const CARTON_PRESETS: CartonPreset[] = [
  {
    id: 'coffee_box',
    nameVi: 'Thùng Cà phê 20kg',
    nameEn: '20kg Coffee Carton',
    l: 50,
    w: 38,
    h: 34,
    weightKg: 20.8,
    qty: 500,
  },
  {
    id: 'cashew_box',
    nameVi: 'Thùng Hạt điều 50lbs',
    nameEn: '50lbs Cashew Box',
    l: 48,
    w: 32,
    h: 30,
    weightKg: 23.4,
    qty: 650,
  },
  {
    id: 'wood_kd',
    nameVi: 'Thùng Đồ gỗ phẳng FSC',
    nameEn: 'FSC Flat-Pack Furniture',
    l: 92,
    w: 58,
    h: 22,
    weightKg: 24,
    qty: 320,
  },
  {
    id: 'garment_box',
    nameVi: 'Thùng Dệt may xuất EU',
    nameEn: 'EU Export Garment Box',
    l: 60,
    w: 40,
    h: 40,
    weightKg: 14.5,
    qty: 420,
  },
  {
    id: 'ceramic_box',
    nameVi: 'Thùng Gốm sứ ISTA-3A',
    nameEn: 'ISTA-3A Ceramic Carton',
    l: 45,
    w: 45,
    h: 36,
    weightKg: 18.2,
    qty: 400,
  },
];

export function ContainerLoadOptimizer({
  lang,
  currency,
  onJumpToLcl,
  onJumpToFreight,
}: ContainerLoadOptimizerProps) {
  const isVi = lang === 'vi';
  const [containerId, setContainerId] = useState<ContainerTypeId>('40HC');
  const [cartonL, setCartonL] = useState(50);
  const [cartonW, setCartonW] = useState(38);
  const [cartonH, setCartonH] = useState(34);
  const [cartonWeightKg, setCartonWeightKg] = useState(20.8);
  const [totalCartons, setTotalCartons] = useState(500);
  const [palletized, setPalletized] = useState(false);

  const spec = CONTAINERS.find((c) => c.id === containerId) || CONTAINERS[2];

  const calc = useMemo(() => {
    const safeL = Math.max(5, cartonL || 10);
    const safeW = Math.max(5, cartonW || 10);
    const safeH = Math.max(5, cartonH || 10);
    const safeWeight = Math.max(0.1, cartonWeightKg || 1);
    const safeQty = Math.max(1, Math.round(totalCartons || 1));

    // Reserve 15cm floor height & 10% lateral clearance when palletized on EUR/ISPM-15 pallets
    const usableL = palletized ? Math.floor(spec.innerL * 0.94) : spec.innerL;
    const usableW = palletized ? Math.floor(spec.innerW * 0.94) : spec.innerW;
    const usableH = palletized ? Math.max(50, spec.innerH - 16) : spec.innerH;

    // Test both horizontal orientations and select the higher packing density
    const colsA = Math.floor(usableL / safeL);
    const rowsA = Math.floor(usableW / safeW);
    const perLayerA = colsA * rowsA;

    const colsB = Math.floor(usableL / safeW);
    const rowsB = Math.floor(usableW / safeL);
    const perLayerB = colsB * rowsB;

    const rotated = perLayerB > perLayerA;
    const cols = Math.max(1, rotated ? colsB : colsA);
    const rows = Math.max(1, rotated ? rowsB : rowsA);
    const perLayer = rotated ? perLayerB : perLayerA;
    const maxLayers = Math.max(0, Math.floor(usableH / safeH));

    const maxByVolume = Math.max(1, perLayer * maxLayers);
    const maxByWeight = Math.max(1, Math.floor(spec.maxPayloadKg / safeWeight));
    const maxPerContainer = Math.min(maxByVolume, maxByWeight);
    const weightLimited = maxByWeight < maxByVolume;

    const unitCbm = (safeL * safeW * safeH) / 1_000_000;
    const totalShipmentCbm = Number((unitCbm * safeQty).toFixed(2));
    const totalShipmentKg = Number((safeWeight * safeQty).toFixed(1));
    const containersNeeded = Math.max(1, Math.ceil(safeQty / maxPerContainer));

    const packedInFirst = Math.min(safeQty, maxPerContainer);
    const volumeFillPct = Math.min(
      100,
      Math.round(((packedInFirst * unitCbm) / spec.volumeCbm) * 100),
    );
    const weightFillPct = Math.min(
      100,
      Math.round(((packedInFirst * safeWeight) / spec.maxPayloadKg) * 100),
    );
    const spareCbm = Math.max(0, Number((spec.volumeCbm - packedInFirst * unitCbm).toFixed(2)));
    const estFreightTotalUsd = containersNeeded * spec.estOceanUsd;
    const estFreightPerCartonUsd = Number((estFreightTotalUsd / safeQty).toFixed(2));
    const recommendLcl = totalShipmentCbm < 16 && containersNeeded === 1;

    return {
      cols,
      rows,
      perLayer,
      maxLayers,
      rotated,
      maxByVolume,
      maxByWeight,
      maxPerContainer,
      weightLimited,
      unitCbm,
      totalShipmentCbm,
      totalShipmentKg,
      containersNeeded,
      packedInFirst,
      volumeFillPct,
      weightFillPct,
      spareCbm,
      estFreightTotalUsd,
      estFreightPerCartonUsd,
      recommendLcl,
    };
  }, [spec, cartonL, cartonW, cartonH, cartonWeightKg, totalCartons, palletized]);

  const applyPreset = (p: CartonPreset) => {
    setCartonL(p.l);
    setCartonW(p.w);
    setCartonH(p.h);
    setCartonWeightKg(p.weightKg);
    setTotalCartons(p.qty);
  };

  // Visual 3D fill ratio for isometric SVG container
  const fillFraction = Math.max(0.06, Math.min(1, calc.volumeFillPct / 100));
  const filledWidth = Math.round(280 * fillFraction);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="vs-hero-surface border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
            <Container className="w-4 h-4" />
            {isVi
              ? 'Công cụ Tính Xếp hàng Container 3D (CBM & Pallet Optimizer)'
              : '3D Container Load, CBM & Pallet Yield Optimizer'}
          </div>
          <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
            {isVi
              ? 'Tối ưu số thùng xếp vào Container 20ft · 40ft · 40HC & Cước trên mỗi thùng'
              : 'Maximize 20ft / 40ft / 40HC Container Packing & Cut Freight per Carton'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            {isVi
              ? 'Tự động xoay chiều thùng carton để đạt mật độ xếp cao nhất, kiểm tra giới hạn tải trọng cầu cảng và gợi ý chuyển sang Ghép LCL khi hàng chưa đầy container.'
              : 'Auto-tests carton orientation for peak yield, checks gross payload limits, and flags LCL pooling savings when utilization is low.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onJumpToFreight && (
            <button
              type="button"
              onClick={onJumpToFreight}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl whitespace-nowrap"
            >
              <Ship className="w-4 h-4" />
              {isVi ? 'So sánh Cước Biển / Bay' : 'Compare Sea / Air Freight'}
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Inputs (5 cols) + 3D Visual & Analytics (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Controls */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.03)]">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F294A] pb-3 border-b border-slate-100">
            <Calculator className="w-4 h-4 text-[#1D4ED8]" />
            {isVi ? 'Thông số Container & Thùng Carton' : 'Container & Export Carton Specs'}
          </div>

          {/* Container Type Selector */}
          <div className="grid grid-cols-3 gap-2">
            {CONTAINERS.map((c) => {
              const active = c.id === containerId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setContainerId(c.id)}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    active
                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#0F294A] shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-[#93C5FD]'
                  }`}
                >
                  <div className="text-xs font-mono-num font-bold">{c.id}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{c.volumeCbm} CBM</div>
                </button>
              );
            })}
          </div>

          {/* Quick Vietnam Export Presets */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-700 block">
              {isVi ? 'Chọn nhanh quy cách thùng xuất khẩu Việt Nam:' : 'Quick Vietnam Export Carton Presets:'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CARTON_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="px-2.5 py-1.5 text-[11px] font-medium text-[#0F294A] bg-[#F8FAFC] border border-slate-200 rounded-lg hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
                >
                  {isVi ? p.nameVi : p.nameEn}
                </button>
              ))}
            </div>
          </div>

          {/* Carton L × W × H */}
          <div className="grid grid-cols-3 gap-2.5">
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Dài (cm)' : 'Length (cm)'}
              </span>
              <input
                type="number"
                min={5}
                max={230}
                value={cartonL}
                onChange={(e) => setCartonL(Number(e.target.value) || 10)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Rộng (cm)' : 'Width (cm)'}
              </span>
              <input
                type="number"
                min={5}
                max={230}
                value={cartonW}
                onChange={(e) => setCartonW(Number(e.target.value) || 10)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Cao (cm)' : 'Height (cm)'}
              </span>
              <input
                type="number"
                min={5}
                max={250}
                value={cartonH}
                onChange={(e) => setCartonH(Number(e.target.value) || 10)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          {/* Weight & Carton Count */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Trọng lượng / thùng (kg)' : 'Gross Weight / Carton (kg)'}
              </span>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={cartonWeightKg}
                onChange={(e) => setCartonWeightKg(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Tổng số thùng dự kiến' : 'Total Cartons to Ship'}
              </span>
              <input
                type="number"
                min={1}
                step={20}
                value={totalCartons}
                onChange={(e) => setTotalCartons(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          {/* Palletized vs Floor Loaded */}
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 cursor-pointer">
            <div className="text-xs">
              <div className="font-semibold text-[#0F294A]">
                {isVi ? 'Đóng Pallet gỗ hun trùng ISPM-15' : 'ISPM-15 Export Palletized Load'}
              </div>
              <div className="text-[11px] text-slate-500">
                {isVi
                  ? 'Bật để trừ hao chiều cao đế pallet (16cm) & khoảng hở xe nâng'
                  : 'Reserves 16cm pallet base height & forklift margin'}
              </div>
            </div>
            <input
              type="checkbox"
              checked={palletized}
              onChange={(e) => setPalletized(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#2563EB]"
            />
          </label>
        </div>

        {/* Right: 3D Isometric Container Visualizer & Yield Metrics */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.03)]">
          {/* 3D Isometric SVG Container Diagram */}
          <div className="rounded-2xl bg-gradient-to-br from-[#F8FAFC] via-[#EFF6FF] to-[#E0F2FE]/60 border border-[#DCE7F7] p-5 flex flex-col items-center">
            <div className="w-full flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-[#0F294A]">
                {isVi ? spec.labelVi : spec.labelEn}
              </span>
              <span className="font-mono-num font-bold text-[#1D4ED8]">
                {calc.volumeFillPct}% {isVi ? 'thể tích' : 'volume'} · {calc.weightFillPct}%{' '}
                {isVi ? 'tải trọng' : 'payload'}
              </span>
            </div>

            <svg
              viewBox="0 0 460 220"
              className="w-full max-w-[460px] h-auto"
              role="img"
              aria-label={isVi ? 'Mô phỏng xếp hàng container 3D' : '3D Container load diagram'}
            >
              {/* Back Isometric Shell */}
              <polygon
                points="90,34 370,34 420,66 140,66"
                fill="#EFF6FF"
                stroke="#93C5FD"
                strokeWidth="1.5"
              />
              <polygon
                points="90,34 140,66 140,186 90,154"
                fill="#DBEAFE"
                stroke="#93C5FD"
                strokeWidth="1.5"
              />
              <rect
                x="90"
                y="34"
                width="280"
                height="120"
                fill="rgba(255,255,255,0.55)"
                stroke="#93C5FD"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />

              {/* Packed Cargo 3D Block */}
              <g>
                {/* Top face of packed cartons */}
                <polygon
                  points={`90,${154 - Math.round(108 * Math.min(1, calc.maxLayers / Math.max(1, calc.maxLayers)))} ${90 + filledWidth},${154 - Math.round(108 * Math.min(1, calc.maxLayers / Math.max(1, calc.maxLayers)))} ${140 + filledWidth},${186 - Math.round(108 * Math.min(1, calc.maxLayers / Math.max(1, calc.maxLayers)))} 140,${186 - Math.round(108 * Math.min(1, calc.maxLayers / Math.max(1, calc.maxLayers)))}`}
                  fill="#38BDF8"
                  fillOpacity="0.88"
                  stroke="#0284C7"
                  strokeWidth="1.2"
                />
                {/* Front face of packed cartons */}
                <rect
                  x="140"
                  y="78"
                  width={filledWidth}
                  height="108"
                  fill="#1D4ED8"
                  fillOpacity="0.85"
                  stroke="#0F294A"
                  strokeWidth="1.2"
                />
                {/* Side face of packed cartons */}
                <polygon
                  points="90,46 140,78 140,186 90,154"
                  fill="#0F294A"
                  fillOpacity="0.88"
                  stroke="#0F294A"
                  strokeWidth="1.2"
                />
                {/* Subtle carton grid lines */}
                {[0.25, 0.5, 0.75].map((ratio) => (
                  <line
                    key={ratio}
                    x1="140"
                    y1={78 + Math.round(108 * ratio)}
                    x2={140 + filledWidth}
                    y2={78 + Math.round(108 * ratio)}
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="1"
                  />
                ))}
                {[0.2, 0.4, 0.6, 0.8].map((ratio) => (
                  <line
                    key={ratio}
                    x1={140 + Math.round(filledWidth * ratio)}
                    y1="78"
                    x2={140 + Math.round(filledWidth * ratio)}
                    y2="186"
                    stroke="rgba(255,255,255,0.3)"
                    strokeWidth="1"
                  />
                ))}
              </g>

              {/* Outer Container Wireframe Overlay */}
              <rect
                x="140"
                y="66"
                width="280"
                height="120"
                fill="none"
                stroke="#0F294A"
                strokeWidth="2"
              />
              <line x1="370" y1="34" x2="420" y2="66" stroke="#0F294A" strokeWidth="1.5" />
              <line x1="370" y1="154" x2="420" y2="186" stroke="#93C5FD" strokeWidth="1.2" />

              {/* Dimension labels */}
              <text x="280" y="206" textAnchor="middle" fill="#0F294A" fontSize="11" fontWeight="700">
                {spec.innerL / 100}m × {spec.innerW / 100}m × {spec.innerH / 100}m ({spec.volumeCbm} CBM)
              </text>
            </svg>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {isVi
                  ? `Xếp ${calc.cols} × ${calc.rows} = ${calc.perLayer} thùng/lớp · Tối đa ${calc.maxLayers} lớp`
                  : `${calc.cols} × ${calc.rows} = ${calc.perLayer} boxes/layer · ${calc.maxLayers} layers max`}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-[#0284C7]" />
                {calc.rotated
                  ? isVi
                    ? 'Tự động xoay ngang 90° (+tối ưu)'
                    : 'Auto-rotated 90° for higher yield'
                  : isVi
                    ? 'Hướng xếp dọc tiêu chuẩn'
                    : 'Standard lengthwise orientation'}
              </span>
            </div>
          </div>

          {/* 4-Card Analytical KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
              <div className="text-[11px] text-slate-500">
                {isVi ? 'Sức chứa tối đa / Cont' : 'Max Cartons / Cont'}
              </div>
              <div className="mt-1 text-lg font-mono-num font-bold text-[#0F294A]">
                {calc.maxPerContainer.toLocaleString()}
              </div>
              <div className="text-[10px] text-[#1D4ED8]">
                {calc.weightLimited
                  ? isVi
                    ? 'Giới hạn bởi tải trọng'
                    : 'Weight-limited'
                  : isVi
                    ? 'Giới hạn bởi thể tích'
                    : 'Volume-limited'}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
              <div className="text-[11px] text-slate-500">
                {isVi ? 'Tổng thể tích lô hàng' : 'Total Shipment CBM'}
              </div>
              <div className="mt-1 text-lg font-mono-num font-bold text-[#1D4ED8]">
                {calc.totalShipmentCbm} <span className="text-xs font-normal">CBM</span>
              </div>
              <div className="text-[10px] text-slate-500">
                {calc.totalShipmentKg.toLocaleString()} kg
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
              <div className="text-[11px] text-slate-500">
                {isVi ? 'Số Container cần thuê' : 'Containers Needed'}
              </div>
              <div className="mt-1 text-lg font-mono-num font-bold text-[#0F294A]">
                {calc.containersNeeded} × {spec.id}
              </div>
              <div className="text-[10px] text-slate-500">
                {isVi ? `Còn dư ${calc.spareCbm} CBM` : `${calc.spareCbm} CBM spare`}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
              <div className="text-[11px] text-[#1D4ED8] font-medium">
                {isVi ? 'Cước biển / 1 thùng' : 'Est. Ocean / Carton'}
              </div>
              <div className="mt-1 text-lg font-mono-num font-bold text-[#0F294A]">
                {formatMoney(calc.estFreightPerCartonUsd, currency)}
              </div>
              <div className="text-[10px] text-slate-600">
                {isVi ? 'Tổng:' : 'Total:'} {formatMoney(calc.estFreightTotalUsd, currency)}
              </div>
            </div>
          </div>

          {/* Smart Logistics Recommendation Banner */}
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              calc.recommendLcl
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs">
              {calc.recommendLcl ? (
                <Scale className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed">
                {calc.recommendLcl
                  ? isVi
                    ? `Lô hàng chỉ chiếm ${calc.totalShipmentCbm} CBM (< 16 CBM). Chuyển sang Ghép Container LCL sẽ tiết kiệm tới 38% chi phí cước biển so với thuê nguyên container.`
                    : `Your shipment is ${calc.totalShipmentCbm} CBM (< 16 CBM). Switching to LCL Container Pooling can save up to 38% vs booking a full container.`
                  : isVi
                    ? `Hiệu suất đóng container đạt ${calc.volumeFillPct}% thể tích (${calc.weightFillPct}% tải trọng) — rất tối ưu để xuất nguyên container FCL trực tiếp từ Cảng Cát Lái / Hải Phòng.`
                    : `Container fill reaches ${calc.volumeFillPct}% volume (${calc.weightFillPct}% payload) — ideal for direct FCL export from Vietnam ports.`}
              </span>
            </div>

            {calc.recommendLcl && onJumpToLcl && (
              <button
                type="button"
                onClick={onJumpToLcl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
              >
                {isVi ? 'Mở Ghép LCL ngay' : 'Open LCL Pooling'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
