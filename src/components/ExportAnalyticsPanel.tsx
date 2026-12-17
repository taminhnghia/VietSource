import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download } from 'lucide-react';
import { CurrencyCode, EscrowOrder, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';

interface ExportAnalyticsPanelProps {
  orders: EscrowOrder[];
  title: string;
  lang: LangCode;
  currency: CurrencyCode;
}

const BASELINE_MONTHS = [
  { monthVi: 'Th7', monthEn: 'Jul', b2b: 42000, retail: 6400 },
  { monthVi: 'Th8', monthEn: 'Aug', b2b: 51500, retail: 7900 },
  { monthVi: 'Th9', monthEn: 'Sep', b2b: 58200, retail: 9100 },
  { monthVi: 'Th10', monthEn: 'Oct', b2b: 66800, retail: 11200 },
  { monthVi: 'Th11', monthEn: 'Nov', b2b: 79400, retail: 13600 },
  { monthVi: 'Th12', monthEn: 'Dec', b2b: 88000, retail: 15800 },
];

export function ExportAnalyticsPanel({
  orders,
  title,
  lang,
  currency,
}: ExportAnalyticsPanelProps) {
  const isVi = lang === 'vi';

  const summary = useMemo(() => {
    const liveB2b = orders
      .filter((o) => o.orderType === 'b2b_wholesale')
      .reduce((s, o) => s + o.totalUsd, 0);
    const liveRetail = orders
      .filter((o) => o.orderType !== 'b2b_wholesale')
      .reduce((s, o) => s + o.totalUsd, 0);
    const heldUsd = orders
      .filter((o) => ['held_in_vault', 'partial_30_held', 'dispute_hold'].includes(o.escrowStatus))
      .reduce((s, o) => s + o.totalUsd, 0);
    const releasedUsd = orders
      .filter((o) => o.escrowStatus === 'released_to_supplier')
      .reduce((s, o) => s + o.totalUsd, 0);
    const feeTotal = orders.reduce((s, o) => s + o.escrowFeeUsd, 0);

    const monthlySeries = BASELINE_MONTHS.map((m, idx) => {
      const isLatest = idx === BASELINE_MONTHS.length - 1;
      return {
        label: isVi ? m.monthVi : m.monthEn,
        b2b: Math.round(m.b2b + (isLatest ? liveB2b : 0)),
        retail: Math.round(m.retail + (isLatest ? liveRetail : 0)),
      };
    });

    const marketTotals: Record<string, number> = {
      'EU (EVFTA)': 128000,
      'Hoa Kỳ': 94000,
      'Nhật Bản (CPTPP)': 72000,
      'Hàn Quốc (VKFTA)': 54000,
      'ASEAN & Khác': 38000,
    };

    orders.forEach((o) => {
      const c = o.buyerCountry.toLowerCase();
      if (c.includes('germany') || c.includes('eu') || c.includes('france') || c.includes('nether')) {
        marketTotals['EU (EVFTA)'] += o.totalUsd;
      } else if (c.includes('us') || c.includes('america') || c.includes('mỹ')) {
        marketTotals['Hoa Kỳ'] += o.totalUsd;
      } else if (c.includes('japan') || c.includes('nhật')) {
        marketTotals['Nhật Bản (CPTPP)'] += o.totalUsd;
      } else if (c.includes('korea') || c.includes('hàn')) {
        marketTotals['Hàn Quốc (VKFTA)'] += o.totalUsd;
      } else {
        marketTotals['ASEAN & Khác'] += o.totalUsd;
      }
    });

    const marketSeries = Object.entries(marketTotals).map(([market, volume]) => ({
      market: isVi
        ? market
        : market
            .replace('Hoa Kỳ', 'United States')
            .replace('Nhật Bản', 'Japan')
            .replace('Hàn Quốc', 'South Korea')
            .replace('Khác', 'Other'),
      volume: Math.round(volume),
    }));

    return {
      liveTotal: liveB2b + liveRetail,
      heldUsd,
      releasedUsd,
      feeTotal,
      monthlySeries,
      marketSeries,
    };
  }, [orders, isVi]);

  const handleExportFinancialCsv = () => {
    const header = isVi
      ? [
          'Mã đơn hàng',
          'Kênh giao dịch',
          'Phương thức thanh toán',
          'Khách mua',
          'Quốc gia',
          'Nhà máy Việt Nam',
          'Tổng giá trị (USD)',
          'Phí bảo vệ ký quỹ (USD)',
          'Trạng thái đơn',
          'Trạng thái ký quỹ',
          'Tỷ giá khóa',
        ]
      : [
          'Order Code',
          'Channel',
          'Settlement Method',
          'Buyer',
          'Country',
          'Vietnam Factory',
          'Total USD',
          'Escrow Fee USD',
          'Order Status',
          'Escrow Status',
          'Locked FX',
        ];
    const rows = orders.map((o) => [
      o.orderCode,
      o.orderType,
      o.settlementMethod || o.paymentPlan || 'escrow_vault',
      o.buyerName,
      o.buyerCountry,
      o.supplierName,
      o.totalUsd.toFixed(2),
      o.escrowFeeUsd.toFixed(2),
      o.status,
      o.escrowStatus,
      o.fxLockedCurrency ? `${o.fxLockedCurrency} (${o.fxLockedRate || 1})` : 'USD (1)',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao_cao_kim_ngach_vietsource.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C]">
            <BarChart3 className="w-4 h-4" />
            {isVi ? 'Phân tích Kim ngạch & Dòng tiền Ký quỹ' : 'Export Volume & Escrow Cashflow'}
          </div>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
        </div>

        <button
          type="button"
          onClick={handleExportFinancialCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          {isVi ? 'Xuất Báo cáo Tài chính (CSV)' : 'Export Financial Report (CSV)'}
        </button>
      </div>

      {/* Live Cashflow Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
          <span className="text-slate-500 block">
            {isVi ? 'Tổng giá trị đơn thực tế' : 'Live Orders GMV'}
          </span>
          <span className="mt-1 block text-base font-bold font-mono-num text-slate-900">
            {formatMoney(summary.liveTotal, currency)}
          </span>
        </div>
        <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-lg">
          <span className="text-emerald-800 block">
            {isVi ? 'Đang khóa trong Kho Ký quỹ' : 'Held in Escrow Vault'}
          </span>
          <span className="mt-1 block text-base font-bold font-mono-num text-emerald-800">
            {formatMoney(summary.heldUsd, currency)}
          </span>
        </div>
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
          <span className="text-slate-500 block">
            {isVi ? 'Đã giải ngân cho nhà máy' : 'Released to Factories'}
          </span>
          <span className="mt-1 block text-base font-bold font-mono-num text-slate-900">
            {formatMoney(summary.releasedUsd, currency)}
          </span>
        </div>
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
          <span className="text-slate-500 block">
            {isVi ? 'Phí bảo vệ ký quỹ (1,5%)' : 'Escrow Assurance Fees'}
          </span>
          <span className="mt-1 block text-base font-bold font-mono-num text-slate-900">
            {formatMoney(summary.feeTotal, currency)}
          </span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-700">
            {isVi
              ? 'Tăng trưởng Kim ngạch Xuất khẩu 6 tháng (Sỉ vs. Bán lẻ · USD)'
              : '6-Month Export Growth (Wholesale vs. Retail · USD)'}
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.monthlySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => `$${Number(value).toLocaleString('en-US')}`}
                  contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }}
                />
                <Area
                  type="monotone"
                  dataKey="b2b"
                  name={isVi ? 'Bán sỉ xuất khẩu' : 'B2B Wholesale'}
                  stroke="#C2410C"
                  fill="#FFEDD5"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="retail"
                  name={isVi ? 'Bán lẻ VietExpress' : 'VietExpress Retail'}
                  stroke="#0F766E"
                  fill="#CCFBF1"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-700">
            {isVi
              ? 'Phân bổ Kim ngạch theo Thị trường Hiệp định Thương mại (USD)'
              : 'Export Volume by FTA Trade Market (USD)'}
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.marketSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="market" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => `$${Number(value).toLocaleString('en-US')}`}
                  contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#E2E8F0' }}
                />
                <Bar
                  dataKey="volume"
                  name={isVi ? 'Kim ngạch (USD)' : 'Volume (USD)'}
                  fill="#0F172A"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
