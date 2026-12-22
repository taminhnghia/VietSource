import { Info, ShieldCheck, FlaskConical, Database } from 'lucide-react';
import type { DataProvenance, LangCode } from '../types';

interface DataProvenanceBadgeProps {
  provenance: DataProvenance;
  lang: LangCode;
  source?: string;
  updatedAt?: string;
  compact?: boolean;
}

export function DataProvenanceBadge({
  provenance,
  lang,
  source,
  updatedAt,
  compact = false,
}: DataProvenanceBadgeProps) {
  const isVi = lang === 'vi';

  const config = {
    live_verified: {
      label: isVi ? 'Xác thực trực tiếp' : 'Live Verified',
      cls: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      Icon: ShieldCheck,
    },
    estimated: {
      label: isVi ? 'Dữ liệu ước tính' : 'Estimated',
      cls: 'bg-sky-50 border-sky-200 text-sky-800',
      Icon: Info,
    },
    demo_sample: {
      label: isVi ? 'Dữ liệu mẫu minh họa' : 'Demo Sample',
      cls: 'bg-amber-50 border-amber-200 text-amber-800',
      Icon: Database,
    },
    sandbox: {
      label: isVi ? 'Chế độ Sandbox (Không tiền thật)' : 'Sandbox Mode (No Real Funds)',
      cls: 'bg-orange-50 border-orange-200 text-orange-800',
      Icon: FlaskConical,
    },
  }[provenance];

  const Icon = config.Icon;

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-medium ${config.cls}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span className="font-semibold">{config.label}</span>
      {!compact && source && (
        <span className="opacity-80">
          · {isVi ? 'Nguồn:' : 'Source:'} {source}
        </span>
      )}
      {!compact && updatedAt && (
        <span className="font-mono-num opacity-75">
          · {isVi ? 'Cập nhật:' : 'Updated:'} {updatedAt}
        </span>
      )}
    </div>
  );
}
