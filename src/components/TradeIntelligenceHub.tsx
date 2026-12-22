import { useMemo } from 'react';
import { BarChart3, CheckCircle2, Globe2, TrendingUp } from 'lucide-react';
import type { LangCode, ProductCategory, ProductListing, SupplierStorefront } from '../types';
import { CATEGORY_LABELS } from '../i18n/translations';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface TradeIntelligenceHubProps {
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  lang: LangCode;
}

const REFERENCE_DEMAND_INDEX: Record<ProductCategory, { growthPct: number; topMarket: string; hsHint: string }> = {
  agri_coffee: { growthPct: 14, topMarket: 'EU / US / JP', hsHint: '0901 · 0904 · 0801' },
  wood_furniture: { growthPct: 11, topMarket: 'US / EU / AU', hsHint: '9403 · 4409' },
  garment_textile: { growthPct: 9, topMarket: 'US / EU / KR', hsHint: '6109 · 6205' },
  cnc_electronics: { growthPct: 18, topMarket: 'JP / KR / DE', hsHint: '8534 · 8466' },
  ceramics_craft: { growthPct: 8, topMarket: 'EU / US / JP', hsHint: '6912 · 4602' },
  packaging_logistics: { growthPct: 16, topMarket: 'EU / US / SG', hsHint: '4819 · 4817' },
};

export function TradeIntelligenceHub({ suppliers, products, lang }: TradeIntelligenceHubProps) {
  const isVi = lang === 'vi';

  const summary = useMemo(() => {
    const byCategory = new Map<ProductCategory, { suppliers: number; skus: number; verified: number; avgResp: number }>();
    const cats = Object.keys(REFERENCE_DEMAND_INDEX) as ProductCategory[];
    for (const c of cats) {
      const catSups = suppliers.filter((s) => s.mainCategory === c);
      const catSkus = products.filter((p) => p.category === c);
      const verified = catSups.filter((s) => s.status === 'verified' && !s.isDemo).length;
      const avgResp =
        catSups.length > 0
          ? Math.round(catSups.reduce((sum, s) => sum + (s.responseRatePct || 0), 0) / catSups.length)
          : 0;
      byCategory.set(c, { suppliers: catSups.length, skus: catSkus.length, verified, avgResp });
    }
    const provinceCounts = new Map<string, number>();
    for (const s of suppliers) {
      provinceCounts.set(s.province, (provinceCounts.get(s.province) || 0) + 1);
    }
    const topProvinces = Array.from(provinceCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    return { cats, byCategory, topProvinces };
  }, [suppliers, products]);

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-[#0F294A] inline-flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#1D4ED8]" />
              {isVi ? 'Trung tâm Tình báo Giao thương (Trade Intelligence)' : 'Unified Trade Intelligence Center'}
            </h2>
            <DataProvenanceBadge provenance="estimated" lang={lang} compact />
          </div>
          <p className="text-xs text-slate-600">
            {isVi
              ? 'Phân tách rõ: số nhà cung cấp/SKU đếm trực tiếp từ danh mục hiện có; chỉ số tăng trưởng thị trường đích là dữ liệu tham khảo ước tính.'
              : 'Clearly separated: supplier/SKU counts derive directly from the active catalog; export demand growth indices are reference estimates.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-2 pr-3">{isVi ? 'Ngành hàng' : 'Category'}</th>
                <th className="py-2 px-2 text-right">{isVi ? 'DN (Danh mục)' : 'Suppliers'}</th>
                <th className="py-2 px-2 text-right">{isVi ? 'SKU (Danh mục)' : 'SKUs'}</th>
                <th className="py-2 px-2 text-right">{isVi ? 'Phản hồi TB' : 'Avg Resp'}</th>
                <th className="py-2 px-2">{isVi ? 'HS tham khảo' : 'HS Ref'}</th>
                <th className="py-2 pl-2 text-right">{isVi ? 'Nhu cầu (Ước tính)' : 'Demand (Est.)'}</th>
              </tr>
            </thead>
            <tbody>
              {summary.cats.map((c) => {
                const stats = summary.byCategory.get(c)!;
                const ref = REFERENCE_DEMAND_INDEX[c];
                return (
                  <tr key={c} className="border-b border-slate-100">
                    <td className="py-2 pr-3 font-semibold text-[#0F294A]">
                      {CATEGORY_LABELS[lang][c]}
                    </td>
                    <td className="py-2 px-2 text-right font-mono-num">{stats.suppliers}</td>
                    <td className="py-2 px-2 text-right font-mono-num">{stats.skus}</td>
                    <td className="py-2 px-2 text-right font-mono-num">{stats.avgResp}%</td>
                    <td className="py-2 px-2 font-mono-num text-slate-500">{ref.hsHint}</td>
                    <td className="py-2 pl-2 text-right font-mono-num font-bold text-emerald-700">
                      +{ref.growthPct}% ({ref.topMarket})
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
            <Globe2 className="w-4 h-4 text-[#1D4ED8]" />
            {isVi ? 'Mật độ nguồn cung theo tỉnh/TP' : 'Supply Density by Province'}
          </div>
          <div className="space-y-2">
            {summary.topProvinces.map(([province, count]) => (
              <div key={province} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700">{province}</span>
                  <span className="font-mono-num font-bold text-[#0F294A]">{count}</span>
                </div>
                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8]"
                    style={{ width: `${Math.min(100, Math.round((count / Math.max(1, suppliers.length)) * 300))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 space-y-1">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {isVi ? 'Tổng DN trong danh mục:' : 'Catalog suppliers:'} {suppliers.length}
            </div>
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#0284C7]" />
              {isVi ? 'Lưu ý: tăng trưởng +HS là dữ liệu tham khảo.' : 'Note: growth & HS hints are reference data.'}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
