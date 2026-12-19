import {
  CheckCircle2,
  ClipboardCheck,
  Container,
  Factory,
  Landmark,
  Package,
  Ship,
  Wallet,
} from 'lucide-react';
import { EscrowOrder, LangCode } from '../types';

interface OrderProductionTimelineProps {
  order: EscrowOrder;
  lang: LangCode;
}

const STAGES = [
  { key: 'escrow', labelVi: 'Ký quỹ', labelEn: 'Escrow', icon: Wallet },
  { key: 'material', labelVi: 'Nguyên liệu', labelEn: 'Materials', icon: Package },
  { key: 'production', labelVi: 'Sản xuất', labelEn: 'Production', icon: Factory },
  { key: 'qc', labelVi: 'Kiểm định QC', labelEn: 'QC Audit', icon: ClipboardCheck },
  { key: 'container', labelVi: 'Đóng cont', labelEn: 'Loading', icon: Container },
  { key: 'bl', labelVi: 'Vận đơn B/L', labelEn: 'Shipped B/L', icon: Ship },
  { key: 'released', labelVi: 'Giải ngân', labelEn: 'Released', icon: Landmark },
] as const;

function resolveActiveStageIndex(order: EscrowOrder): number {
  const hasDocs = (order.tradeDocs?.length || 0) > 0;
  const hasTracking = Boolean(order.trackingNumber);
  switch (order.status) {
    case 'completed':
      return 7;
    case 'shipped':
      return 6;
    case 'in_production':
      if (hasDocs || hasTracking) return 4;
      return 2;
    case 'escrow_funded':
      return 1;
    case 'pending_deposit':
      return 0;
    case 'disputed':
      return 3;
    case 'refunded':
      return 0;
    default:
      return 1;
  }
}

export function OrderProductionTimeline({ order, lang }: OrderProductionTimelineProps) {
  const isVi = lang === 'vi';
  const completedCount = resolveActiveStageIndex(order);
  const isDisputed = order.status === 'disputed';
  const isRefunded = order.status === 'refunded';

  return (
    <div className="bg-slate-50/90 border border-slate-200/80 rounded-xl p-3 sm:p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-[#0F294A]">
          {isVi ? 'Tiến độ sản xuất & giao hàng trực quan' : 'Visual Production & Fulfillment Timeline'}
        </span>
        <span
          className={`font-mono-num font-semibold ${
            isDisputed
              ? 'text-rose-600'
              : isRefunded
                ? 'text-slate-500'
                : completedCount >= 7
                  ? 'text-emerald-700'
                  : 'text-[#1D4ED8]'
          }`}
        >
          {isDisputed
            ? isVi
              ? 'Đang tạm dừng để phân xử tranh chấp'
              : 'Paused for dispute arbitration'
            : isRefunded
              ? isVi
                ? 'Đã hoàn tiền ký quỹ'
                : 'Escrow refunded'
              : `${Math.min(7, completedCount)} / 7 ${isVi ? 'chặng hoàn tất' : 'stages completed'}`}
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="flex items-start min-w-[540px]">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const done = !isRefunded && idx < completedCount;
            const current = !isRefunded && idx === completedCount;
            const lineActive = !isRefunded && idx < completedCount - 1;
            return (
              <div key={stage.key} className="flex-1 flex flex-col items-center relative">
                {idx < STAGES.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={`absolute top-3.5 left-1/2 w-full h-0.5 ${
                      lineActive ? 'bg-emerald-500' : current || done ? 'bg-[#93C5FD]' : 'bg-slate-200'
                    }`}
                  />
                )}
                <div
                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center border transition-colors ${
                    done
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : current
                        ? isDisputed
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'bg-[#1D4ED8] border-[#1D4ED8] text-white ring-4 ring-blue-100'
                        : 'bg-white border-slate-300 text-slate-400'
                  }`}
                >
                  {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                </div>
                <span
                  className={`mt-1.5 text-[10px] sm:text-[11px] text-center leading-tight px-1 ${
                    done
                      ? 'font-semibold text-emerald-800'
                      : current
                        ? 'font-bold text-[#0F294A]'
                        : 'text-slate-500'
                  }`}
                >
                  {isVi ? stage.labelVi : stage.labelEn}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
