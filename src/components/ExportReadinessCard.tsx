import { ArrowRight, CheckCircle2, CircleAlert, ShieldCheck } from 'lucide-react';
import { LangCode, ProductListing, SupplierStorefront } from '../types';
import { computeExportReadiness, ReadinessCheckItem } from '../lib/exportReadiness';

interface ExportReadinessCardProps {
  supplier: SupplierStorefront;
  products: ProductListing[];
  lang: LangCode;
  compact?: boolean;
  onActionTab?: (tab: NonNullable<ReadinessCheckItem['studioTab']>) => void;
}

export function ExportReadinessCard({
  supplier,
  products,
  lang,
  compact = false,
  onActionTab,
}: ExportReadinessCardProps) {
  const isVi = lang === 'vi';
  const report = computeExportReadiness(supplier, products);
  const pendingItems = report.checks.filter((c) => !c.passed);

  return (
    <div className="bg-gradient-to-br from-[#F8FBFF] via-white to-[#EFF6FF] border border-[#DCE7F7] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
            <ShieldCheck className="w-4 h-4" />
            {isVi ? 'Thước đo Độ Uy tín & Sẵn sàng Xuất khẩu' : 'Storefront Export Readiness Score'}
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono-num text-[#0F294A]">
              {report.score}
              <span className="text-sm font-semibold text-slate-400">/100</span>
            </span>
            <span className={`text-xs sm:text-sm font-bold ${report.colorClass}`}>
              {isVi ? report.tierVi : report.tierEn}
            </span>
          </div>
        </div>

        <div className="w-full sm:w-56 space-y-1.5">
          <div className="h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${report.barClass}`}
              style={{ width: `${report.score}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500 font-mono-num">
            <span>{isVi ? 'Hoàn thiện hồ sơ' : 'Completeness'}</span>
            <span>
              {report.checks.filter((c) => c.passed).length}/{report.checks.length}{' '}
              {isVi ? 'tiêu chí đạt' : 'passed'}
            </span>
          </div>
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/80">
          {report.checks.map((item) => (
            <div
              key={item.id}
              className={`p-3 rounded-xl border text-xs flex flex-col justify-between gap-2 ${
                item.passed
                  ? 'bg-white border-emerald-200/80'
                  : 'bg-amber-50/50 border-amber-200/80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  {item.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <CircleAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <span className="font-semibold text-[#0F294A] leading-snug">
                    {isVi ? item.labelVi : item.labelEn}
                  </span>
                </div>
                <span className="font-mono-num font-bold text-[11px] text-[#1D4ED8] shrink-0">
                  {item.points}/{item.maxPoints}
                </span>
              </div>

              {!item.passed && (
                <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-600">
                  <span className="line-clamp-2">{isVi ? item.hintVi : item.hintEn}</span>
                  {onActionTab && item.studioTab && (
                    <button
                      type="button"
                      onClick={() => onActionTab(item.studioTab!)}
                      className="inline-flex items-center gap-0.5 text-[#1D4ED8] font-semibold hover:underline shrink-0"
                    >
                      {isVi ? 'Tối ưu' : 'Fix'}
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {compact && pendingItems.length > 0 && onActionTab && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-xs">
          <span className="text-slate-600">
            {isVi
              ? `Gợi ý tăng nhanh +${pendingItems[0].maxPoints - pendingItems[0].points} điểm: ${pendingItems[0].hintVi}`
              : `Quick boost +${pendingItems[0].maxPoints - pendingItems[0].points} pts: ${pendingItems[0].hintEn}`}
          </span>
          {pendingItems[0].studioTab && (
            <button
              type="button"
              onClick={() => onActionTab(pendingItems[0].studioTab!)}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1D4ED8] text-white font-semibold rounded-lg text-[11px]"
            >
              {isVi ? 'Hoàn thiện ngay' : 'Optimize Now'}
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
