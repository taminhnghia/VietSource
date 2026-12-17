import { useMemo, useState } from 'react';
import { Award, CheckCircle2, Scale, Ship, X } from 'lucide-react';
import {
  CurrencyCode,
  LangCode,
  ProductListing,
  RfqQuote,
  RfqRequest,
  SupplierStorefront,
} from '../types';
import { formatMoney } from '../i18n/translations';
import { matchQualifiedSuppliersForRfq } from '../lib/rfqMatcher';

interface RfqQuoteMatrixModalProps {
  rfq: RfqRequest;
  quotes: RfqQuote[];
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
  canAccept: boolean;
  busy: boolean;
  onAcceptQuote: (quote: RfqQuote) => void;
  onClose: () => void;
}

type FtaMarketKey = 'EVFTA' | 'CPTPP' | 'RCEP' | 'US_MFN';

const FTA_PROFILES: Record<
  FtaMarketKey,
  {
    labelVi: string;
    labelEn: string;
    dutyPct: number;
    freightPerUnitUsd: number;
    transitDays: number;
  }
> = {
  EVFTA: {
    labelVi: 'Châu Âu (EVFTA · Thuế 0%)',
    labelEn: 'EU (EVFTA · 0% Duty)',
    dutyPct: 0,
    freightPerUnitUsd: 0.42,
    transitDays: 28,
  },
  CPTPP: {
    labelVi: 'Nhật / Úc / Canada (CPTPP · Thuế 0%)',
    labelEn: 'Japan / AU / CA (CPTPP · 0% Duty)',
    dutyPct: 0,
    freightPerUnitUsd: 0.28,
    transitDays: 12,
  },
  RCEP: {
    labelVi: 'Hàn Quốc / ASEAN (RCEP · Thuế 1.5%)',
    labelEn: 'Korea / ASEAN (RCEP · 1.5% Duty)',
    dutyPct: 1.5,
    freightPerUnitUsd: 0.22,
    transitDays: 9,
  },
  US_MFN: {
    labelVi: 'Hoa Kỳ (Thuế MFN · 4.2%)',
    labelEn: 'United States (MFN · 4.2% Duty)',
    dutyPct: 4.2,
    freightPerUnitUsd: 0.55,
    transitDays: 19,
  },
};

interface MatrixRow {
  key: string;
  isLiveQuote: boolean;
  quote?: RfqQuote;
  supplierName: string;
  province: string;
  fobUnitUsd: number;
  freightUnitUsd: number;
  insuranceUnitUsd: number;
  dutyUnitUsd: number;
  landedUnitUsd: number;
  totalLandedUsd: number;
  productionDays: number;
  totalEtaDays: number;
  moq: number;
  certs: string[];
  trustPct: number;
}

export function RfqQuoteMatrixModal({
  rfq,
  quotes,
  suppliers,
  products,
  lang,
  currency,
  canAccept,
  busy,
  onAcceptQuote,
  onClose,
}: RfqQuoteMatrixModalProps) {
  const isVi = lang === 'vi';
  const [ftaKey, setFtaKey] = useState<FtaMarketKey>('EVFTA');
  const fta = FTA_PROFILES[ftaKey];

  const rows = useMemo<MatrixRow[]>(() => {
    const scaleFreight = (unitPrice: number) =>
      Number(Math.max(fta.freightPerUnitUsd, unitPrice * 0.045).toFixed(2));

    const fromQuotes: MatrixRow[] = quotes.map((q) => {
      const sup = suppliers.find((s) => s.id === q.supplierId);
      const freightU = q.incoterm === 'CIF' || q.incoterm === 'DDP' ? 0 : scaleFreight(q.unitPriceUsd);
      const insU = Number(((q.unitPriceUsd + freightU) * 0.005).toFixed(2));
      const dutyU = Number(((q.unitPriceUsd + freightU + insU) * (fta.dutyPct / 100)).toFixed(2));
      const landedU = Number((q.unitPriceUsd + freightU + insU + dutyU).toFixed(2));
      return {
        key: `q_${q.id}`,
        isLiveQuote: true,
        quote: q,
        supplierName: q.supplierName,
        province: sup?.province || 'Việt Nam',
        fobUnitUsd: q.unitPriceUsd,
        freightUnitUsd: freightU,
        insuranceUnitUsd: insU,
        dutyUnitUsd: dutyU,
        landedUnitUsd: landedU,
        totalLandedUsd: Number((landedU * rfq.targetQty).toFixed(2)),
        productionDays: q.leadTimeDays,
        totalEtaDays: q.leadTimeDays + fta.transitDays,
        moq: q.moq,
        certs: sup?.certifications.slice(0, 3) || ['ISO 9001'],
        trustPct: sup?.responseRatePct || 96,
      };
    });

    // Supplement with matched factory catalog benchmarks so buyer can compare immediately even before 2+ bids arrive
    const quotedSupIds = new Set(quotes.map((q) => q.supplierId));
    const matched = matchQualifiedSuppliersForRfq(rfq, suppliers, products)
      .filter((c) => !quotedSupIds.has(c.supplier.id))
      .slice(0, Math.max(0, 3 - fromQuotes.length));

    const fromBenchmarks: MatrixRow[] = matched.map((cand, i) => {
      const baseUnit = cand.bestUnitPriceUsd || Number((rfq.targetPriceUsd * (0.97 + i * 0.04)).toFixed(2));
      const freightU = scaleFreight(baseUnit);
      const insU = Number(((baseUnit + freightU) * 0.005).toFixed(2));
      const dutyU = Number(((baseUnit + freightU + insU) * (fta.dutyPct / 100)).toFixed(2));
      const landedU = Number((baseUnit + freightU + insU + dutyU).toFixed(2));
      const prodDays = 14 + i * 3;
      return {
        key: `bm_${cand.supplier.id}`,
        isLiveQuote: false,
        supplierName: cand.supplier.companyName,
        province: cand.supplier.province,
        fobUnitUsd: baseUnit,
        freightUnitUsd: freightU,
        insuranceUnitUsd: insU,
        dutyUnitUsd: dutyU,
        landedUnitUsd: landedU,
        totalLandedUsd: Number((landedU * rfq.targetQty).toFixed(2)),
        productionDays: prodDays,
        totalEtaDays: prodDays + fta.transitDays,
        moq: Math.min(rfq.targetQty, 150 + i * 50),
        certs: cand.supplier.certifications.slice(0, 3),
        trustPct: cand.supplier.responseRatePct,
      };
    });

    return [...fromQuotes, ...fromBenchmarks].sort((a, b) => a.totalLandedUsd - b.totalLandedUsd);
  }, [quotes, suppliers, products, rfq, fta]);

  const bestCostKey = rows[0]?.key;
  const fastestRow = [...rows].sort((a, b) => a.totalEtaDays - b.totalEtaDays)[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F294A]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Bảng so sánh tổng chi phí về kho' : 'Multi-Factory Landed-Cost Matrix'}
    >
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Top Obsidian Bar */}
        <div className="px-5 py-4 bg-[#0F294A] text-[#F8FAFC] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#7DD3FC] inline-flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" />
              {isVi ? 'Bảng So sánh Tổng chi phí về kho (FOB + Cước biển + Thuế FTA)' : 'Multi-Factory Total Landed-Cost Matrix'}
            </div>
            <h2 className="text-sm sm:text-base font-bold truncate mt-0.5">{rfq.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
            className="p-1.5 text-[#CBD5E1] hover:text-white rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* FTA & Route Selector */}
        <div className="px-5 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600">
            {isVi ? 'Lô hàng:' : 'Lot:'}{' '}
            <strong className="font-mono-num text-[#0F294A]">
              {rfq.targetQty.toLocaleString()} {rfq.unit}
            </strong>{' '}
            · {isVi ? 'Cảng đích:' : 'Destination:'} <strong>{rfq.destinationPort}</strong>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Ship className="w-4 h-4 text-[#1D4ED8]" />
            <span className="font-semibold text-[#0F294A]">
              {isVi ? 'Hiệp định thuế nhập khẩu:' : 'FTA Tariff Profile:'}
            </span>
            <select
              value={ftaKey}
              onChange={(e) => setFtaKey(e.target.value as FtaMarketKey)}
              className="px-2.5 py-1.5 bg-white border border-[#CBD5E1] rounded-lg font-semibold text-[#0F294A]"
            >
              {(Object.keys(FTA_PROFILES) as FtaMarketKey[]).map((k) => (
                <option key={k} value={k}>
                  {isVi ? FTA_PROFILES[k].labelVi : FTA_PROFILES[k].labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="p-5 overflow-auto flex-1">
          {rows.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              {isVi ? 'Chưa có nhà máy nào báo giá cho yêu cầu này.' : 'No factory quotes available to compare yet.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[740px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-slate-500">
                    <th className="py-2.5 pr-3 font-semibold">{isVi ? 'Nhà máy Việt Nam' : 'Vietnamese Factory'}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{isVi ? 'Giá FOB gốc' : 'Base FOB'}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{isVi ? 'Cước biển & BH' : 'Freight & Ins.'}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">
                      {isVi ? `Thuế (${fta.dutyPct}%)` : `Duty (${fta.dutyPct}%)`}
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-right text-[#0F294A]">
                      {isVi ? 'Giá về kho / ĐV' : 'Landed / Unit'}
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-right text-[#1D4ED8]">
                      {isVi ? 'Tổng cả lô về kho' : 'Total Landed'}
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-right">{isVi ? 'Tổng ngày giao' : 'Total ETA'}</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">{isVi ? 'Chọn chốt đơn' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0]">
                  {rows.map((r) => {
                    const isBestCost = r.key === bestCostKey;
                    const isFastest = fastestRow && r.key === fastestRow.key;
                    return (
                      <tr key={r.key} className={isBestCost ? 'bg-[#EFF6FF]/70' : 'hover:bg-[#F8FAFC]'}>
                        <td className="py-3.5 pr-3">
                          <div className="font-bold text-[#0F294A]">{r.supplierName}</div>
                          <div className="text-[11px] text-slate-500">
                            {r.province} · {r.certs.join(', ')} ·{' '}
                            {r.isLiveQuote
                              ? isVi
                                ? 'Báo giá chính thức'
                                : 'Live Quote'
                              : isVi
                                ? 'Ước tính từ bảng giá xưởng'
                                : 'Catalog Benchmark'}
                          </div>
                          {(isBestCost || isFastest) && (
                            <div className="mt-1 text-[11px] font-semibold text-[#1D4ED8] inline-flex items-center gap-1">
                              <Award className="w-3 h-3" />
                              {isBestCost && isFastest
                                ? isVi
                                  ? 'Tối ưu chi phí & Giao nhanh nhất'
                                  : 'Lowest Cost & Fastest ETA'
                                : isBestCost
                                  ? isVi
                                    ? 'Tối ưu chi phí về kho nhất'
                                    : 'Best Landed Cost'
                                  : isVi
                                    ? 'Thời gian giao nhanh nhất'
                                    : 'Fastest Delivery'}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-num text-slate-800">
                          {formatMoney(r.fobUnitUsd, currency)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-num text-slate-600">
                          {formatMoney(r.freightUnitUsd + r.insuranceUnitUsd, currency)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-num text-emerald-800">
                          {formatMoney(r.dutyUnitUsd, currency)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-num font-bold text-[#0F294A]">
                          {formatMoney(r.landedUnitUsd, currency)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-num font-bold text-[#1D4ED8] text-sm">
                          {formatMoney(r.totalLandedUsd, currency)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono-num text-slate-700">
                          {r.totalEtaDays} {isVi ? 'ngày' : 'days'}
                          <div className="text-[10px] text-slate-400">
                            ({r.productionDays}d SX + {fta.transitDays}d tàu)
                          </div>
                        </td>
                        <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                          {r.isLiveQuote && r.quote && canAccept && r.quote.status === 'submitted' ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onAcceptQuote(r.quote!)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {isVi ? 'Chốt & Ký quỹ' : 'Award'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500">
                              {r.isLiveQuote
                                ? isVi
                                  ? 'Đã ghi nhận'
                                  : 'Recorded'
                                : isVi
                                  ? 'Tham chiếu'
                                  : 'Benchmark'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
