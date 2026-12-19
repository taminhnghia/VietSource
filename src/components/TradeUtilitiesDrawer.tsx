import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Download,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { CurrencyCode, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';

export interface SourcingBoardItem {
  productId: string;
  title: string;
  supplierName: string;
  supplierProvince: string;
  imageUrl: string;
  unit: string;
  hsCode: string;
  qty: number;
  targetPriceUsd: number;
  note: string;
}

interface TradeUtilitiesDrawerProps {
  open: boolean;
  initialTab?: 'converter' | 'board';
  lang: LangCode;
  currency: CurrencyCode;
  boardItems: SourcingBoardItem[];
  onClose: () => void;
  onUpdateBoardItem: (productId: string, patch: Partial<SourcingBoardItem>) => void;
  onRemoveBoardItem: (productId: string) => void;
  onClearBoard: () => void;
}

export function TradeUtilitiesDrawer({
  open,
  initialTab = 'converter',
  lang,
  currency,
  boardItems,
  onClose,
  onUpdateBoardItem,
  onRemoveBoardItem,
  onClearBoard,
}: TradeUtilitiesDrawerProps) {
  const isVi = lang === 'vi';
  const [tab, setTab] = useState<'converter' | 'board'>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  // Unit converter state
  const [tons, setTons] = useState(18);
  const [lenCm, setLenCm] = useState(60);
  const [widCm, setWidCm] = useState(40);
  const [heiCm, setHeiCm] = useState(38);
  const [cartons, setCartons] = useState(120);
  const [grossKgPerCarton, setGrossKgPerCarton] = useState(14.5);
  const [cmInput, setCmInput] = useState(100);
  const [cbmInput, setCbmInput] = useState(28);
  const [tempC, setTempC] = useState(4);

  if (!open) return null;

  const totalKg = tons * 1000;
  const totalLbs = totalKg * 2.20462;
  const bags60kg = totalKg / 60;
  const cont20ftEst = totalKg / 21500;
  const cont40hcEst = totalKg / 26500;

  const singleCbm = (lenCm * widCm * heiCm) / 1_000_000;
  const totalCbm = singleCbm * cartons;
  const totalActualKg = grossKgPerCarton * cartons;
  const airVol6000Kg = (lenCm * widCm * heiCm * cartons) / 6000;
  const courierVol5000Kg = (lenCm * widCm * heiCm * cartons) / 5000;
  const chargeableAirKg = Math.max(totalActualKg, airVol6000Kg);

  const totalBoardBudgetUsd = boardItems.reduce(
    (sum, item) => sum + item.qty * item.targetPriceUsd,
    0,
  );

  const handleExportCsv = () => {
    const header = isVi
      ? ['Mã SP', 'Sản phẩm', 'Nhà máy', 'Tỉnh', 'HS Code', 'SL mục tiêu', 'Đơn vị', 'Giá mục tiêu USD', 'Tổng USD', 'Ghi chú']
      : ['SKU', 'Product', 'Factory', 'Province', 'HS Code', 'Target Qty', 'Unit', 'Target USD', 'Total USD', 'Note'];
    const rows = boardItems.map((i) => [
      i.productId,
      i.title,
      i.supplierName,
      i.supplierProvince,
      i.hsCode,
      String(i.qty),
      i.unit,
      i.targetPriceUsd.toFixed(2),
      (i.qty * i.targetPriceUsd).toFixed(2),
      i.note,
    ]);
    const csv =
      '\uFEFF' +
      [header, ...rows]
        .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vietsource_bang_tuyen_chon_nguon_hang.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Tiện ích XNK & Bảng Tuyển chọn Nguồn hàng' : 'Trade Utilities & Sourcing Board'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2 bg-[#F8FBFF]">
          <div className="font-bold text-sm sm:text-base text-[#0F294A]">
            {isVi ? 'Tiện ích XNK & Bảng Tuyển chọn' : 'Trade Utilities & Sourcing Board'}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
            className="p-1.5 text-slate-500 hover:text-[#0F294A] rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-2 bg-slate-100 border-b border-slate-200 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setTab('converter')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              tab === 'converter' ? 'bg-white text-[#1D4ED8] shadow-xs' : 'text-slate-600'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {isVi ? 'Quy đổi Đơn vị XNK' : 'Unit Converter'}
          </button>
          <button
            type="button"
            onClick={() => setTab('board')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
              tab === 'board' ? 'bg-white text-[#1D4ED8] shadow-xs' : 'text-slate-600'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            {isVi ? `Bảng Tuyển chọn (${boardItems.length})` : `Sourcing Board (${boardItems.length})`}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'converter' ? (
            <>
              {/* Weight & Container Conversion */}
              <section className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                <h3 className="font-bold text-[#0F294A]">
                  {isVi ? '1. Tấn ↔ kg ↔ Bao 60kg ↔ Container' : '1. Tons ↔ kg ↔ 60kg Bags ↔ Container'}
                </h3>
                <label className="block">
                  <span className="text-slate-600 block mb-1">{isVi ? 'Nhập số Tấn (MT)' : 'Metric Tons (MT)'}</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={tons}
                    onChange={(e) => setTons(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono-num font-semibold"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2 font-mono-num">
                  <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
                    <span className="text-[10px] text-slate-500 font-sans block">Kilogram</span>
                    <strong>{totalKg.toLocaleString()} kg</strong>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
                    <span className="text-[10px] text-slate-500 font-sans block">Pound (lb)</span>
                    <strong>{totalLbs.toFixed(0)} lb</strong>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
                    <span className="text-[10px] text-slate-500 font-sans block">{isVi ? 'Bao 60kg (Cà phê/Gạo)' : '60kg Bags'}</span>
                    <strong>{bags60kg.toFixed(1)} {isVi ? 'bao' : 'bags'}</strong>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
                    <span className="text-[10px] text-slate-500 font-sans block">20ft / 40HC</span>
                    <strong>{cont20ftEst.toFixed(2)} / {cont40hcEst.toFixed(2)} cont</strong>
                  </div>
                </div>
              </section>

              {/* CBM & Air Chargeable Weight */}
              <section className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                <h3 className="font-bold text-[#0F294A]">
                  {isVi ? '2. Thể tích CBM ↔ Trọng lượng tính cước Hàng không' : '2. CBM ↔ Air Chargeable Weight'}
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  <label>
                    <span className="text-slate-600 block mb-1">{isVi ? 'Dài (cm)' : 'L (cm)'}</span>
                    <input type="number" value={lenCm} onChange={(e) => setLenCm(Math.max(1, Number(e.target.value) || 1))} className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg font-mono-num" />
                  </label>
                  <label>
                    <span className="text-slate-600 block mb-1">{isVi ? 'Rộng (cm)' : 'W (cm)'}</span>
                    <input type="number" value={widCm} onChange={(e) => setWidCm(Math.max(1, Number(e.target.value) || 1))} className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg font-mono-num" />
                  </label>
                  <label>
                    <span className="text-slate-600 block mb-1">{isVi ? 'Cao (cm)' : 'H (cm)'}</span>
                    <input type="number" value={heiCm} onChange={(e) => setHeiCm(Math.max(1, Number(e.target.value) || 1))} className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded-lg font-mono-num" />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span className="text-slate-600 block mb-1">{isVi ? 'Số thùng carton' : 'Cartons'}</span>
                    <input type="number" value={cartons} onChange={(e) => setCartons(Math.max(1, Number(e.target.value) || 1))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono-num" />
                  </label>
                  <label>
                    <span className="text-slate-600 block mb-1">{isVi ? 'Nặng mỗi thùng (kg)' : 'Gross kg / carton'}</span>
                    <input type="number" step="0.5" value={grossKgPerCarton} onChange={(e) => setGrossKgPerCarton(Math.max(0.1, Number(e.target.value) || 0.1))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono-num" />
                  </label>
                </div>
                <div className="p-3 bg-white border border-blue-200 rounded-xl space-y-1.5 font-mono-num">
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">{isVi ? 'Tổng thể tích (CBM):' : 'Total CBM:'}</span>
                    <strong className="text-[#1D4ED8]">{totalCbm.toFixed(2)} m³</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">{isVi ? 'Trọng lượng thực:' : 'Actual Gross Wt:'}</span>
                    <strong>{totalActualKg.toFixed(1)} kg</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">{isVi ? 'Quy đổi bay (÷6000):' : 'Air Vol (÷6000):'}</span>
                    <strong>{airVol6000Kg.toFixed(1)} kg</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">{isVi ? 'Chuyển phát nhanh (÷5000):' : 'DHL/FedEx (÷5000):'}</span>
                    <strong>{courierVol5000Kg.toFixed(1)} kg</strong>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-slate-100 text-emerald-700 font-bold">
                    <span className="font-sans">{isVi ? 'Trọng lượng tính cước bay:' : 'Chargeable Air Wt:'}</span>
                    <span>{chargeableAirKg.toFixed(1)} kg</span>
                  </div>
                </div>
              </section>

              {/* Quick Misc Conversions */}
              <section className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs">
                <h3 className="font-bold text-[#0F294A]">
                  {isVi ? '3. Quy đổi Nhanh Kích thước & Kho lạnh' : '3. Quick Dimension & Reefer Temp'}
                </h3>
                <div className="grid grid-cols-3 gap-2 font-mono-num">
                  <div className="p-2 bg-white border border-slate-200 rounded-lg space-y-1">
                    <span className="font-sans text-[10px] text-slate-500 block">cm → inch</span>
                    <input type="number" value={cmInput} onChange={(e) => setCmInput(Number(e.target.value) || 0)} className="w-full px-1.5 py-1 border border-slate-200 rounded text-xs" />
                    <div className="font-bold text-[#1D4ED8]">{(cmInput / 2.54).toFixed(2)} in</div>
                  </div>
                  <div className="p-2 bg-white border border-slate-200 rounded-lg space-y-1">
                    <span className="font-sans text-[10px] text-slate-500 block">m³ → ft³</span>
                    <input type="number" value={cbmInput} onChange={(e) => setCbmInput(Number(e.target.value) || 0)} className="w-full px-1.5 py-1 border border-slate-200 rounded text-xs" />
                    <div className="font-bold text-[#1D4ED8]">{(cbmInput * 35.3147).toFixed(1)} ft³</div>
                  </div>
                  <div className="p-2 bg-white border border-slate-200 rounded-lg space-y-1">
                    <span className="font-sans text-[10px] text-slate-500 block">°C → °F</span>
                    <input type="number" value={tempC} onChange={(e) => setTempC(Number(e.target.value) || 0)} className="w-full px-1.5 py-1 border border-slate-200 rounded text-xs" />
                    <div className="font-bold text-[#1D4ED8]">{((tempC * 9) / 5 + 32).toFixed(1)} °F</div>
                  </div>
                </div>
              </section>
            </>
          ) : boardItems.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-xs text-slate-500">
              <Bookmark className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-700">
                {isVi ? 'Bảng Tuyển chọn Nguồn hàng đang trống' : 'Your Sourcing Board is empty'}
              </p>
              <p>
                {isVi
                  ? 'Nhấn "Lưu vào Bảng Tuyển chọn" từ Máy tính Giá vốn hoặc chi tiết sản phẩm để gom báo giá nhiều xưởng và xuất file Excel/PDF.'
                  : 'Save products from the Landed Cost Calculator or product detail pages to compile a multi-factory shortlist.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {boardItems.map((item) => (
                <div key={item.productId} className="p-3.5 border border-slate-200 rounded-xl space-y-2.5 text-xs">
                  <div className="flex items-start gap-3">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-14 h-14 rounded-lg object-cover shrink-0 bg-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[#0F294A] line-clamp-2">{item.title}</div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {item.supplierName} · {item.supplierProvince} · HS {item.hsCode}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveBoardItem(item.productId)}
                      aria-label={isVi ? 'Xóa' : 'Remove'}
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label>
                      <span className="text-[10px] text-slate-500 block">{isVi ? `SL (${item.unit})` : `Qty (${item.unit})`}</span>
                      <input
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) => onUpdateBoardItem(item.productId, { qty: Math.max(1, Number(e.target.value) || 1) })}
                        className="w-full px-2 py-1 border border-slate-300 rounded-lg font-mono-num"
                      />
                    </label>
                    <label>
                      <span className="text-[10px] text-slate-500 block">{isVi ? 'Giá mục tiêu (USD)' : 'Target USD'}</span>
                      <input
                        type="number"
                        step="0.01"
                        min={0.01}
                        value={item.targetPriceUsd}
                        onChange={(e) =>
                          onUpdateBoardItem(item.productId, { targetPriceUsd: Math.max(0.01, Number(e.target.value) || 0.01) })
                        }
                        className="w-full px-2 py-1 border border-slate-300 rounded-lg font-mono-num"
                      />
                    </label>
                  </div>
                  <input
                    value={item.note}
                    onChange={(e) => onUpdateBoardItem(item.productId, { note: e.target.value })}
                    placeholder={isVi ? 'Ghi chú nội bộ (VD: ưu tiên giao tháng 3)...' : 'Internal procurement note...'}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px]"
                  />
                  <div className="text-right font-mono-num font-bold text-[#1D4ED8]">
                    {formatMoney(item.qty * item.targetPriceUsd, currency)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {tab === 'board' && boardItems.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between text-sm font-bold text-[#0F294A]">
              <span>{isVi ? 'Tổng ngân sách dự kiến' : 'Est. Total Budget'}</span>
              <span className="font-mono-num text-[#1D4ED8]">
                {formatMoney(totalBoardBudgetUsd, currency)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-white vs-btn-royal rounded-xl"
              >
                <Download className="w-3.5 h-3.5" />
                {isVi ? 'Xuất Excel (CSV)' : 'Export CSV'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-xl hover:bg-slate-100"
              >
                <Printer className="w-3.5 h-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={onClearBoard}
                className="py-2 px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl"
              >
                {isVi ? 'Xóa hết' : 'Clear'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
