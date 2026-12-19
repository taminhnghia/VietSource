import { useMemo, useState } from 'react';
import { Award, Building2, Printer, X } from 'lucide-react';
import { LangCode, ProductListing, SupplierStorefront } from '../types';
import { CATEGORY_LABELS } from '../i18n/translations';
import {
  estimateInlandLogistics,
  resolvePrimaryPort,
  resolveProvinceCoords,
} from '../lib/vietnamLogisticsMap';
import { computeFactoryTrustScorecard } from '../data/vesselSchedules';
import { CompanyLogoBadge } from './CompanyLogoBadge';

interface FactoryAuditMatrixHubProps {
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  lang: LangCode;
  onSelectSupplier: (id: string) => void;
}

export function FactoryAuditMatrixHub({
  suppliers,
  products,
  lang,
  onSelectSupplier,
}: FactoryAuditMatrixHubProps) {
  const isVi = lang === 'vi';
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    suppliers.slice(0, 3).map((s) => s.id),
  );
  const [pickerId, setPickerId] = useState<string>('');

  const compared = useMemo(
    () =>
      selectedIds
        .map((id) => suppliers.find((s) => s.id === id))
        .filter((s): s is SupplierStorefront => Boolean(s)),
    [selectedIds, suppliers],
  );

  const enriched = useMemo(
    () =>
      compared.map((sup, idx) => {
        const coords = resolveProvinceCoords(sup.province, idx);
        const port = resolvePrimaryPort(sup.exportPorts);
        const inland = estimateInlandLogistics(coords, port);
        const score = computeFactoryTrustScorecard(sup, [], []);
        const skuCount = products.filter((p) => p.supplierId === sup.id).length;
        return { sup, port, inland, score, skuCount };
      }),
    [compared, products],
  );

  const bestOtd = Math.max(...enriched.map((e) => e.score.onTimeDeliveryPct), 0);
  const shortestKm = Math.min(...enriched.map((e) => e.inland.roadKm), 99999);
  const oldestYear = Math.min(...enriched.map((e) => e.sup.yearEstablished), 2099);
  const mostCerts = Math.max(...enriched.map((e) => e.sup.certifications.length), 0);

  const handleAdd = (id: string) => {
    if (!id || selectedIds.includes(id)) return;
    if (selectedIds.length >= 4) {
      setSelectedIds([...selectedIds.slice(1), id]);
    } else {
      setSelectedIds([...selectedIds, id]);
    }
    setPickerId('');
  };

  const applyPreset = (category: string) => {
    const matches = suppliers.filter((s) => s.mainCategory === category).slice(0, 3);
    if (matches.length >= 2) setSelectedIds(matches.map((s) => s.id));
  };

  return (
    <div className="space-y-5">
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4" />
              {isVi ? 'Ma trận So sánh Nhà máy Chuyên sâu' : 'Side-by-Side Factory Audit Matrix'}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A]">
              {isVi
                ? 'So sánh trực diện 2–4 Nhà máy Việt Nam'
                : 'Compare 2–4 Vietnamese Factories Side-by-Side'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              {isVi
                ? 'Đối chiếu năm thành lập, khoảng cách thực tế tới cảng biển, tỷ lệ giao đúng hẹn OTD, chứng chỉ quốc tế và xuất bảng PDF trình duyệt nội bộ.'
                : 'Benchmark heritage, port road distance, on-time delivery, certifications, and print a clean PDF approval sheet.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl whitespace-nowrap self-start md:self-auto"
          >
            <Printer className="w-4 h-4" />
            {isVi ? 'In bảng so sánh PDF' : 'Print Matrix PDF'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <select
            value={pickerId}
            onChange={(e) => handleAdd(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white min-w-[240px]"
          >
            <option value="">
              {isVi ? '+ Thêm nhà máy vào bảng so sánh (Tối đa 4)' : '+ Add factory to compare (max 4)'}
            </option>
            {suppliers
              .filter((s) => !selectedIds.includes(s.id))
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.companyName} — {s.province}
                </option>
              ))}
          </select>

          <button
            type="button"
            onClick={() => applyPreset('agri_coffee')}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
          >
            {isVi ? 'Top 3 Nông sản & Thủy sản' : 'Top 3 Agri & Seafood'}
          </button>
          <button
            type="button"
            onClick={() => applyPreset('garment_textile')}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
          >
            {isVi ? 'Top 3 Dệt may OEM' : 'Top 3 Apparel OEM'}
          </button>
          <button
            type="button"
            onClick={() => applyPreset('wood_furniture')}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
          >
            {isVi ? 'Top 3 Gỗ & Nội thất' : 'Top 3 Wood & Furniture'}
          </button>
        </div>
      </section>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-[#F8FBFF] border-b border-slate-200">
                <th className="p-4 text-left font-bold text-slate-500 w-44">
                  {isVi ? 'Tiêu chí đánh giá' : 'Audit Criterion'}
                </th>
                {enriched.map(({ sup }) => (
                  <th key={sup.id} className="p-4 text-left align-top border-l border-slate-200">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <CompanyLogoBadge
                          supplierId={sup.id}
                          companyName={sup.companyName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelectSupplier(sup.id)}
                            className="font-bold text-[#0F294A] hover:text-[#1D4ED8] text-left leading-snug line-clamp-2"
                          >
                            {sup.companyName}
                          </button>
                          <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                            {sup.province}
                          </div>
                        </div>
                      </div>
                      {enriched.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setSelectedIds((prev) => prev.filter((i) => i !== sup.id))}
                          aria-label={isVi ? 'Bỏ khỏi bảng so sánh' : 'Remove from matrix'}
                          className="p-1 text-slate-400 hover:text-rose-600 print:hidden"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="p-3.5 font-semibold text-slate-600 bg-slate-50/60">
                  {isVi ? 'Ngành hàng chính' : 'Primary Sector'}
                </td>
                {enriched.map(({ sup }) => (
                  <td key={sup.id} className="p-3.5 border-l border-slate-200 text-[#0F294A] font-medium">
                    {CATEGORY_LABELS[lang][sup.mainCategory]}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-semibold text-slate-600 bg-slate-50/60">
                  {isVi ? 'Năm thành lập' : 'Established'}
                </td>
                {enriched.map(({ sup }) => {
                  const isBest = sup.yearEstablished === oldestYear;
                  return (
                    <td key={sup.id} className={`p-3.5 border-l border-slate-200 font-mono-num ${isBest ? 'bg-emerald-50/50 font-bold text-emerald-800' : ''}`}>
                      {sup.yearEstablished} ({2026 - sup.yearEstablished} {isVi ? 'năm' : 'yrs'})
                      {isBest && <Award className="w-3.5 h-3.5 inline ml-1 text-emerald-600" />}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-3.5 font-semibold text-slate-600 bg-slate-50/60">
                  {isVi ? 'Quy mô nhân sự' : 'Workforce'}
                </td>
                {enriched.map(({ sup }) => (
                  <td key={sup.id} className="p-3.5 border-l border-slate-200">{sup.employeeRange}</td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-semibold text-slate-600 bg-slate-50/60">
                  {isVi ? 'Kim ngạch xuất khẩu/năm' : 'Annual Export'}
                </td>
                {enriched.map(({ sup }) => (
                  <td key={sup.id} className="p-3.5 border-l border-slate-200 font-mono-num font-bold text-[#1D4ED8]">
                    {sup.annualExportUsd}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-semibold text-slate-600 bg-slate-50/60">
                  {isVi ? 'Khoảng cách tới cảng biển' : 'Distance to Port'}
                </td>
                {enriched.map(({ sup, port, inland }) => {
                  const isBest = inland.roadKm === shortestKm;
                  return (
                    <td key={sup.id} className={`p-3.5 border-l border-slate-200 ${isBest ? 'bg-emerald-50/50' : ''}`}>
                      <div className={`font-mono-num font-bold ${isBest ? 'text-emerald-800' : 'text-[#0F294A]'}`}>
                        ~{inland.roadKm} km · {inland.transitHours}h
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {isVi ? port.nameVi : port.nameEn}
                      </div>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-3.5 font-semibold text-slate-600 bg-slate-50/60">
                  {isVi ? 'Tỷ lệ giao đúng hẹn (OTD)' : 'On-Time Delivery'}
                </td>
                {enriched.map(({ sup, score }) => {
                  const isBest = score.onTimeDeliveryPct === bestOtd;
                  return (
                    <td key={sup.id} className={`p-3.5 border-l border-slate-200 font-mono-num ${isBest ? 'bg-emerald-50/50 font-bold text-emerald-800' : ''}`}>
                      {score.onTimeDeliveryPct}%
                      {isBest && <Award className="w-3.5 h-3.5 inline ml-1 text-emerald-600" />}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-3.5 font-semibold text-slate-600 bg-slate-50/60">
                  {isVi ? 'Tỷ lệ khách đặt lại' : 'Buyer Reorder Rate'}
                </td>
                {enriched.map(({ sup, score }) => (
                  <td key={sup.id} className="p-3.5 border-l border-slate-200 font-mono-num font-semibold">
                    {score.reorderRatePct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3.5 font-semibold text-slate-600 bg-slate-50/60">
                  {isVi ? 'Chứng chỉ quốc tế' : 'Certifications'}
                </td>
                {enriched.map(({ sup }) => {
                  const isBest = sup.certifications.length === mostCerts;
                  return (
                    <td key={sup.id} className={`p-3.5 border-l border-slate-200 ${isBest ? 'bg-emerald-50/50' : ''}`}>
                      <div className="font-bold text-[#0F294A] mb-1">
                        {sup.certifications.length} {isVi ? 'chứng chỉ' : 'certs'}
                      </div>
                      <div className="text-[11px] text-slate-600 leading-relaxed">
                        {sup.certifications.join(' · ')}
                      </div>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-3.5 font-semibold text-slate-600 bg-slate-50/60">
                  {isVi ? 'Gia công OEM/ODM & Số mã hàng' : 'OEM/ODM & Catalog'}
                </td>
                {enriched.map(({ sup, skuCount }) => (
                  <td key={sup.id} className="p-3.5 border-l border-slate-200">
                    <div className="font-semibold text-emerald-700">
                      {sup.oemOdm ? (isVi ? 'Nhận gia công OEM/ODM' : 'Full OEM/ODM') : (isVi ? 'Hàng tiêu chuẩn' : 'Standard')}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                      {skuCount} {isVi ? 'sản phẩm trên sàn' : 'listed SKUs'}
                      {sup.retailEnabled ? (isVi ? ' · Có bán lẻ' : ' · Retail OK') : ''}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
