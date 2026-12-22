import { useMemo, useState } from 'react';
import { DataProvenanceBadge } from './DataProvenanceBadge';
import { ArrowRight, BookmarkPlus, Calculator, ShieldCheck, TrendingUp } from 'lucide-react';
import { CurrencyCode, LangCode, ProductCategory, ProductListing } from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { calculateContainerLoad, VIETNAM_FTA_MARKETS } from '../lib/tradeCalculators';

interface LandedCostCalculatorHubProps {
  products: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
  onAddToSourcingBoard?: (product: ProductListing, qty: number, targetUsd: number, note: string) => void;
  onStartRfq?: (preset: {
    title: string;
    category: ProductCategory;
    destinationPort: string;
    details: string;
  }) => void;
}

const PORT_BASE_SEA_40HC_USD: Record<string, number> = {
  eu_evfta: 2680,
  jp_cptpp: 790,
  uk_ukvfta: 2790,
  kr_vkfta: 640,
  au_cptpp: 1450,
  us_mfn: 2950,
};

export function LandedCostCalculatorHub({
  products,
  lang,
  currency,
  onAddToSourcingBoard,
  onStartRfq,
}: LandedCostCalculatorHubProps) {
  const isVi = lang === 'vi';
  const b2bProducts = useMemo(
    () => products.filter((p) => p.channel !== 'retail'),
    [products],
  );
  const [selectedId, setSelectedId] = useState<string>(b2bProducts[0]?.id || products[0]?.id || '');
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) || b2bProducts[0] || products[0],
    [products, b2bProducts, selectedId],
  );

  const [marketIdx, setMarketIdx] = useState(0);
  const [quantity, setQuantity] = useState(selectedProduct?.moq || 500);
  const [customFobUsd, setCustomFobUsd] = useState<number>(selectedProduct?.tier1PriceUsd || 8);
  const [shipMode, setShipMode] = useState<'sea' | 'air'>('sea');
  const [customsBrokerUsd, setCustomsBrokerUsd] = useState(260);
  const [localInlandUsd, setLocalInlandUsd] = useState(320);
  const [targetResellUsd, setTargetResellUsd] = useState<number>(
    Number(((selectedProduct?.tier1PriceUsd || 8) * 1.9).toFixed(2)),
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSelectProduct = (id: string) => {
    setSelectedId(id);
    const prod = products.find((p) => p.id === id);
    if (prod) {
      setQuantity(prod.moq);
      setCustomFobUsd(prod.tier1PriceUsd);
      setTargetResellUsd(Number((prod.tier1PriceUsd * 1.95).toFixed(2)));
    }
    setSavedNotice(false);
  };

  const market = VIETNAM_FTA_MARKETS[marketIdx];
  const category: ProductCategory = selectedProduct?.category || 'agri_coffee';

  const calc = useMemo(() => {
    const qty = Math.max(1, quantity);
    const fobSubtotal = qty * Math.max(0.01, customFobUsd);
    const load = calculateContainerLoad(qty, category);
    const base40hc = PORT_BASE_SEA_40HC_USD[market.id] || 2200;

    let freightUsd = 0;
    if (shipMode === 'sea') {
      if (load.totalCbm >= 55) freightUsd = base40hc;
      else if (load.totalCbm >= 28) freightUsd = Math.round(base40hc * 0.72);
      else freightUsd = Math.max(190, Math.round((load.totalCbm / 28) * base40hc * 0.78));
    } else {
      const airRate = market.id === 'jp_cptpp' || market.id === 'kr_vkfta' ? 3.1 : 4.8;
      freightUsd = Math.max(180, Math.round(load.totalWeightKg * airRate));
    }

    // Standard ICC (A) marine insurance = 110% CIF * 0.35%
    const cifBase = fobSubtotal + freightUsd;
    const insuranceUsd = Number((cifBase * 1.1 * 0.0035).toFixed(2));
    const dutiableValue = cifBase + insuranceUsd;

    const mfnPct = market.mfnRates[category];
    const ftaPct = market.ftaRates[category];
    const mfnDutyUsd = (dutiableValue * mfnPct) / 100;
    const ftaDutyUsd = (dutiableValue * ftaPct) / 100;
    const dutySavingsUsd = Math.max(0, mfnDutyUsd - ftaDutyUsd);

    const clearanceUsd = Math.max(0, customsBrokerUsd) + Math.max(0, localInlandUsd);
    const totalLandedUsd = fobSubtotal + freightUsd + insuranceUsd + ftaDutyUsd + clearanceUsd;
    const landedPerUnit = totalLandedUsd / qty;

    const revenueTotal = qty * Math.max(0, targetResellUsd);
    const netProfitTotal = revenueTotal - totalLandedUsd;
    const netProfitPerUnit = targetResellUsd - landedPerUnit;
    const marginPct = revenueTotal > 0 ? (netProfitTotal / revenueTotal) * 100 : 0;
    const roiPct = totalLandedUsd > 0 ? (netProfitTotal / totalLandedUsd) * 100 : 0;

    return {
      qty,
      load,
      fobSubtotal,
      freightUsd,
      insuranceUsd,
      mfnPct,
      ftaPct,
      ftaDutyUsd,
      dutySavingsUsd,
      clearanceUsd,
      totalLandedUsd,
      landedPerUnit,
      revenueTotal,
      netProfitTotal,
      netProfitPerUnit,
      marginPct,
      roiPct,
    };
  }, [quantity, customFobUsd, category, market, shipMode, customsBrokerUsd, localInlandUsd, targetResellUsd]);

  const breakdown = [
    { labelVi: 'Tiền hàng FOB', labelEn: 'FOB Goods', value: calc.fobSubtotal, color: 'bg-[#0F294A]' },
    { labelVi: 'Cước vận tải', labelEn: 'Freight', value: calc.freightUsd, color: 'bg-[#1D4ED8]' },
    { labelVi: 'Thuế NK (FTA)', labelEn: 'FTA Duty', value: calc.ftaDutyUsd, color: 'bg-[#0284C7]' },
    { labelVi: 'Thông quan & Nội địa', labelEn: 'Customs & Inland', value: calc.clearanceUsd, color: 'bg-emerald-600' },
    { labelVi: 'Bảo hiểm 110%', labelEn: 'Insurance 110%', value: calc.insuranceUsd, color: 'bg-amber-500' },
  ];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
            <Calculator className="w-4 h-4" />
            {isVi ? 'Công cụ Phân tích Giá vốn Về kho' : 'Door-to-Door Landed Cost Analyzer'}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A]">
            {isVi
              ? 'Máy tính Giá vốn Thực tế & Biên lợi nhuận Ròng'
              : 'End-to-End Landed Cost & Net Margin Calculator'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            {isVi
              ? 'Tự động cộng FOB + Cước biển/bay + Bảo hiểm 110% + Thuế ưu đãi FTA (EVFTA/CPTPP) + Thông quan & Nội địa để biết chính xác giá vốn 1 sản phẩm khi về tới kho.'
              : 'Instantly add FOB + Ocean/Air Freight + 110% Insurance + FTA Duty + Customs & Local Inland to verify exact unit cost and net margin.'}
          </p>
          <div className="pt-1">
            <DataProvenanceBadge
              provenance="estimated"
              lang={lang}
              source={isVi ? 'Mô hình ước tính chi phí XNK nội bộ' : 'Internal landed cost estimator model'}
              updatedAt="21/12/2026"
            />
          </div>
        </div>
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 shrink-0">
          <div className="font-semibold">{market.agreement}</div>
          <div className="font-mono-num text-[11px] text-emerald-700 mt-0.5">{market.coForm}</div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Input Controls */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
          <h2 className="text-sm font-bold text-[#0F294A]">
            {isVi ? '1. Thông số Lô hàng & Thị trường đích' : '1. Shipment & Destination Inputs'}
          </h2>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Chọn nhanh sản phẩm xuất khẩu' : 'Pick Vietnamese Export Product'}
            </span>
            <select
              value={selectedId}
              onChange={(e) => handleSelectProduct(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              {b2bProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({formatMoney(p.tier1PriceUsd, currency)} / {p.unit})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Thị trường & Cảng nhập khẩu' : 'Destination Market & Port'}
            </span>
            <select
              value={marketIdx}
              onChange={(e) => setMarketIdx(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              {VIETNAM_FTA_MARKETS.map((m, idx) => (
                <option key={m.id} value={idx}>
                  {m.marketLabel} — {m.agreement}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label>
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? `Số lượng (${selectedProduct?.unit || 'sp'})` : `Quantity (${selectedProduct?.unit || 'unit'})`}
              </span>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-num"
              />
            </label>
            <label>
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Đơn giá FOB (USD)' : 'FOB Unit Price (USD)'}
              </span>
              <input
                type="number"
                step="0.01"
                min={0.01}
                value={customFobUsd}
                onChange={(e) => setCustomFobUsd(Math.max(0.01, Number(e.target.value) || 0.01))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-num"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShipMode('sea')}
              className={`py-2 px-3 rounded-xl font-semibold border transition-colors ${
                shipMode === 'sea'
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {isVi ? 'Đường biển (FCL / LCL)' : 'Ocean Freight'}
            </button>
            <button
              type="button"
              onClick={() => setShipMode('air')}
              className={`py-2 px-3 rounded-xl font-semibold border transition-colors ${
                shipMode === 'air'
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {isVi ? 'Đường hàng không' : 'Air Freight'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label>
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Phí thông quan (USD)' : 'Customs Clearance (USD)'}
              </span>
              <input
                type="number"
                min={0}
                value={customsBrokerUsd}
                onChange={(e) => setCustomsBrokerUsd(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-num"
              />
            </label>
            <label>
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Vận tải nội địa đích (USD)' : 'Inland Delivery (USD)'}
              </span>
              <input
                type="number"
                min={0}
                value={localInlandUsd}
                onChange={(e) => setLocalInlandUsd(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-num"
              />
            </label>
          </div>

          <label className="block text-xs pt-2 border-t border-slate-100">
            <span className="font-bold text-emerald-800 block mb-1">
              {isVi ? 'Giá dự kiến bán ra tại thị trường đích (USD/sp)' : 'Target Local Selling Price (USD/unit)'}
            </span>
            <input
              type="number"
              step="0.1"
              min={0.1}
              value={targetResellUsd}
              onChange={(e) => setTargetResellUsd(Math.max(0.1, Number(e.target.value) || 0.1))}
              className="w-full px-3 py-2.5 border-2 border-emerald-300 rounded-xl font-mono-num font-bold text-[#0F294A] bg-emerald-50/40"
            />
          </label>
        </section>

        {/* Results Dashboard */}
        <section className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-[#0F294A] text-white rounded-2xl p-4 sm:p-5">
              <div className="text-xs text-sky-200">
                {isVi ? 'Giá vốn thực tế / 1 sp' : 'Exact Landed Cost / Unit'}
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono-num mt-1">
                {formatMoney(calc.landedPerUnit, currency)}
              </div>
              <div className="text-[11px] text-sky-200/90 mt-1 font-mono-num">
                FOB: {formatMoney(customFobUsd, currency)}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
              <div className="text-xs text-slate-500">
                {isVi ? 'Biên lợi nhuận ròng' : 'Net Profit Margin'}
              </div>
              <div
                className={`text-xl sm:text-2xl font-bold font-mono-num mt-1 ${
                  calc.marginPct >= 20
                    ? 'text-emerald-700'
                    : calc.marginPct >= 0
                      ? 'text-amber-700'
                      : 'text-rose-600'
                }`}
              >
                {calc.marginPct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-slate-600 mt-1 font-mono-num">
                {isVi ? 'Lãi/sp:' : 'Profit/unit:'} {formatMoney(calc.netProfitPerUnit, currency)}
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5">
              <div className="text-xs font-semibold text-emerald-800 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                {isVi ? 'Tiết kiệm thuế nhờ FTA' : 'FTA Duty Savings'}
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono-num text-emerald-700 mt-1">
                {formatMoney(calc.dutySavingsUsd, currency)}
              </div>
              <div className="text-[11px] text-emerald-800 mt-1 font-mono-num">
                MFN {calc.mfnPct}% → FTA {calc.ftaPct}%
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F294A]">
                {isVi ? '2. Cơ cấu Chi phí Về kho Toàn lô' : '2. Full Shipment Cost Breakdown'}
              </h2>
              <span className="text-xs font-mono-num text-slate-500">
                {calc.load.recommendedContainer} · {calc.load.totalCbm} m³ · {calc.load.totalWeightKg} kg
              </span>
            </div>

            {/* Stacked Visual Proportion Bar */}
            <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100">
              {breakdown.map((seg) => {
                const pct = (seg.value / Math.max(1, calc.totalLandedUsd)) * 100;
                if (pct <= 0.2) return null;
                return (
                  <div
                    key={seg.labelEn}
                    title={`${isVi ? seg.labelVi : seg.labelEn}: ${pct.toFixed(1)}%`}
                    className={`${seg.color} h-full`}
                    style={{ width: `${pct}%` }}
                  />
                );
              })}
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {breakdown.map((seg) => {
                const pct = (seg.value / Math.max(1, calc.totalLandedUsd)) * 100;
                return (
                  <div key={seg.labelEn} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-sm ${seg.color}`} />
                      <span className="font-medium text-slate-700">
                        {isVi ? seg.labelVi : seg.labelEn}
                      </span>
                    </div>
                    <div className="font-mono-num flex items-center gap-3">
                      <span className="text-slate-400 text-[11px]">{pct.toFixed(1)}%</span>
                      <span className="font-bold text-[#0F294A] w-28 text-right">
                        {formatMoney(seg.value, currency)}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div className="pt-3 flex items-center justify-between text-sm font-bold text-[#0F294A]">
                <span>{isVi ? 'Tổng giá vốn về kho (CIF + Thuế + Nội địa)' : 'Total Landed Cost'}</span>
                <span className="font-mono-num text-[#1D4ED8]">
                  {formatMoney(calc.totalLandedUsd, currency)}
                </span>
              </div>
              <div className="pt-2.5 flex items-center justify-between text-sm font-bold">
                <span className="inline-flex items-center gap-1.5 text-emerald-800">
                  <TrendingUp className="w-4 h-4" />
                  {isVi ? 'Tổng lợi nhuận ròng dự kiến' : 'Projected Net Profit'} (ROI {calc.roiPct.toFixed(1)}%)
                </span>
                <span
                  className={`font-mono-num ${
                    calc.netProfitTotal >= 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {formatMoney(calc.netProfitTotal, currency)}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2.5">
              {selectedProduct && onAddToSourcingBoard && (
                <button
                  type="button"
                  onClick={() => {
                    onAddToSourcingBoard(
                      selectedProduct,
                      calc.qty,
                      customFobUsd,
                      isVi
                        ? `${market.marketLabel} · Giá vốn ${formatMoney(calc.landedPerUnit, currency)}/sp · Lãi ${calc.marginPct.toFixed(1)}%`
                        : `${market.marketLabel} · Landed ${formatMoney(calc.landedPerUnit, currency)}/u · Margin ${calc.marginPct.toFixed(1)}%`,
                    );
                    setSavedNotice(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] rounded-xl"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  {savedNotice
                    ? isVi
                      ? 'Đã lưu vào Bảng Tuyển chọn'
                      : 'Saved to Sourcing Board'
                    : isVi
                      ? 'Lưu vào Bảng Tuyển chọn'
                      : 'Save to Sourcing Board'}
                </button>
              )}

              {selectedProduct && onStartRfq && (
                <button
                  type="button"
                  onClick={() =>
                    onStartRfq({
                      title: `${selectedProduct.title} (${calc.qty} ${selectedProduct.unit})`,
                      category: selectedProduct.category,
                      destinationPort: market.marketLabel,
                      details: isVi
                        ? `Ngành: ${CATEGORY_LABELS.vi[selectedProduct.category]}. Mục tiêu FOB ${customFobUsd} USD/${selectedProduct.unit}. Yêu cầu hồ sơ ${market.coForm} (${market.agreement}).`
                        : `Target FOB ${customFobUsd} USD/${selectedProduct.unit}. Requires ${market.coForm} (${market.agreement}).`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl"
                >
                  {isVi ? 'Chuyển thành Báo giá RFQ' : 'Launch RFQ with Cost Specs'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
