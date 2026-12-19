import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CurrencyCode,
  Incoterm,
  LangCode,
  ProductCategory,
  ProductListing,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';

interface QuoteTemplate {
  id: string;
  name: string;
  market: string;
  incoterm: Incoterm;
  validityDays: number;
  paymentTerms: string;
  leadTimeDays: number;
  note: string;
}

interface CapacitySlot {
  month: string;
  totalUnits: number;
  bookedUnits: number;
  unitLabel: string;
  status: 'open' | 'limited' | 'full';
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function downloadCsv(filename: string, header: string[], rows: string[][]) {
  const csv =
    '\uFEFF' +
    [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const DEFAULT_TEMPLATES: QuoteTemplate[] = [
  {
    id: 'tpl_eu',
    name: 'Báo giá Xuất khẩu EU (EVFTA)',
    market: 'EU / Rotterdam',
    incoterm: 'FOB',
    validityDays: 14,
    paymentTerms: '30% đặt cọc Escrow / 70% theo bản sao vận đơn B/L',
    leadTimeDays: 18,
    note: 'Cấp C/O Form EUR.1 / REX ưu đãi thuế nhập khẩu 0%–2%.',
  },
  {
    id: 'tpl_us',
    name: 'Báo giá Xuất khẩu Mỹ (FOB/CIF)',
    market: 'Hoa Kỳ / Los Angeles',
    incoterm: 'CIF',
    validityDays: 10,
    paymentTerms: 'L/C trả ngay (at Sight) hoặc Escrow 30/70',
    leadTimeDays: 22,
    note: 'Bao gồm hồ sơ FDA & kiểm định trước xuất AQL 2.5.',
  },
  {
    id: 'tpl_jp',
    name: 'Báo giá Nhật Bản (CPTPP)',
    market: 'Nhật Bản / Yokohama',
    incoterm: 'FOB',
    validityDays: 21,
    paymentTerms: 'Escrow 100% hoặc T/T 30/70 sau QC',
    leadTimeDays: 15,
    note: 'Cấp C/O Form CPTPP, đóng gói chống ẩm chuẩn siêu thị Nhật.',
  },
];

const DEFAULT_CAPACITY: CapacitySlot[] = [
  { month: '01/2027', totalUnits: 120, bookedUnits: 108, unitLabel: 'tấn', status: 'limited' },
  { month: '02/2027', totalUnits: 90, bookedUnits: 90, unitLabel: 'tấn', status: 'full' },
  { month: '03/2027', totalUnits: 140, bookedUnits: 52, unitLabel: 'tấn', status: 'open' },
  { month: '04/2027', totalUnits: 140, bookedUnits: 30, unitLabel: 'tấn', status: 'open' },
  { month: '05/2027', totalUnits: 150, bookedUnits: 18, unitLabel: 'tấn', status: 'open' },
  { month: '06/2027', totalUnits: 150, bookedUnits: 0, unitLabel: 'tấn', status: 'open' },
];

export function SupplierPriceTemplatesTool({
  supplier,
  products,
  lang,
  currency,
}: {
  supplier: SupplierStorefront;
  products: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
}) {
  const isVi = lang === 'vi';
  const storageKey = `vs_sup_templates_${supplier.id}`;
  const [templates, setTemplates] = useState<QuoteTemplate[]>(() =>
    loadJson(storageKey, DEFAULT_TEMPLATES),
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newMarket, setNewMarket] = useState('Hàn Quốc / Busan');
  const [newIncoterm, setNewIncoterm] = useState<Incoterm>('FOB');
  const [newValidity, setNewValidity] = useState(14);
  const [newPayment, setNewPayment] = useState('Escrow 30/70');
  const [newLead, setNewLead] = useState(16);

  // Bulk price adjustment calculator
  const [catFilter, setCatFilter] = useState<ProductCategory | 'all'>('all');
  const [adjustPct, setAdjustPct] = useState(5);

  useEffect(() => {
    setTemplates(loadJson(storageKey, DEFAULT_TEMPLATES));
  }, [storageKey]);

  const updateTemplates = (next: QuoteTemplate[]) => {
    setTemplates(next);
    saveJson(storageKey, next);
  };

  const handleAddTemplate = () => {
    if (!newName.trim()) return;
    updateTemplates([
      {
        id: `tpl_${Date.now()}`,
        name: newName.trim(),
        market: newMarket,
        incoterm: newIncoterm,
        validityDays: newValidity,
        paymentTerms: newPayment,
        leadTimeDays: newLead,
        note: '',
      },
      ...templates,
    ]);
    setNewName('');
  };

  const handleCopyTemplate = (tpl: QuoteTemplate) => {
    const text = `${supplier.companyName} — ${tpl.name}\nThị trường: ${tpl.market} | Incoterm: ${tpl.incoterm}\nHiệu lực báo giá: ${tpl.validityDays} ngày | Giao hàng: ${tpl.leadTimeDays} ngày\nThanh toán: ${tpl.paymentTerms}\nGhi chú: ${tpl.note || 'Cấp đầy đủ C/O xuất xứ Việt Nam'}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(tpl.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const affectedProducts = useMemo(
    () =>
      products.filter((p) => (catFilter === 'all' ? true : p.category === catFilter)),
    [products, catFilter],
  );

  const multiplier = 1 + adjustPct / 100;

  const handleExportAdjustedCsv = () => {
    const header = isVi
      ? ['Mã SP', 'Tên sản phẩm', 'Đơn vị', 'Giá bậc 1 cũ (USD)', 'Giá bậc 1 mới (USD)', 'Giá bậc 3 mới (USD)', 'Mức chỉnh %']
      : ['SKU', 'Title', 'Unit', 'Old Tier1 USD', 'New Tier1 USD', 'New Tier3 USD', 'Adjust %'];
    const rows = affectedProducts.map((p) => [
      p.id,
      p.title,
      p.unit,
      p.tier1PriceUsd.toFixed(2),
      (p.tier1PriceUsd * multiplier).toFixed(2),
      (p.tier3PriceUsd * multiplier).toFixed(2),
      `${adjustPct > 0 ? '+' : ''}${adjustPct}%`,
    ]);
    downloadCsv(`bang_gia_si_${supplier.id}.csv`, header, rows);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Saved Quote Templates */}
        <div className="lg:col-span-7 space-y-3">
          <h3 className="text-sm font-bold text-[#0F294A]">
            {isVi ? 'Mẫu báo giá chuẩn theo thị trường' : 'Reusable Market Quote Templates'}
          </h3>
          <div className="space-y-2.5">
            {templates.map((tpl) => (
              <div key={tpl.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[#0F294A]">{tpl.name}</div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyTemplate(tpl)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 font-semibold text-[#1D4ED8] hover:bg-blue-50"
                    >
                      {copiedId === tpl.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === tpl.id ? (isVi ? 'Đã chép' : 'Copied') : (isVi ? 'Chép mẫu' : 'Copy')}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTemplates(templates.filter((t) => t.id !== tpl.id))}
                      aria-label={isVi ? 'Xóa mẫu' : 'Delete template'}
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-slate-600">
                  <strong>{tpl.market}</strong> · {tpl.incoterm} · {isVi ? `Hiệu lực ${tpl.validityDays} ngày` : `Valid ${tpl.validityDays}d`} · {isVi ? `Giao ${tpl.leadTimeDays} ngày` : `Lead ${tpl.leadTimeDays}d`}
                </div>
                <div className="text-slate-600">{tpl.paymentTerms}</div>
                {tpl.note && <div className="text-[11px] text-emerald-700 font-medium">{tpl.note}</div>}
              </div>
            ))}
          </div>
        </div>

        {/* Add Template Form */}
        <div className="lg:col-span-5 p-4 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl space-y-3 text-xs">
          <h3 className="text-sm font-bold text-[#0F294A]">
            {isVi ? 'Thêm mẫu báo giá mới' : 'Create New Quote Template'}
          </h3>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={isVi ? 'Tên mẫu (VD: Báo giá Hàn Quốc VKFTA)...' : 'Template name...'}
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={newMarket}
              onChange={(e) => setNewMarket(e.target.value)}
              placeholder={isVi ? 'Thị trường' : 'Market'}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
            />
            <select
              value={newIncoterm}
              onChange={(e) => setNewIncoterm(e.target.value as Incoterm)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
            >
              {(['EXW', 'FOB', 'CIF', 'DDP'] as Incoterm[]).map((inc) => (
                <option key={inc} value={inc}>{inc}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={newValidity}
              onChange={(e) => setNewValidity(Math.max(1, Number(e.target.value) || 1))}
              placeholder={isVi ? 'Hiệu lực (ngày)' : 'Valid days'}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono-num"
            />
            <input
              type="number"
              min={1}
              value={newLead}
              onChange={(e) => setNewLead(Math.max(1, Number(e.target.value) || 1))}
              placeholder={isVi ? 'Giao (ngày)' : 'Lead days'}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono-num"
            />
          </div>
          <input
            value={newPayment}
            onChange={(e) => setNewPayment(e.target.value)}
            placeholder={isVi ? 'Điều khoản thanh toán' : 'Payment terms'}
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
          />
          <button
            type="button"
            onClick={handleAddTemplate}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white vs-btn-royal rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" />
            {isVi ? 'Lưu mẫu báo giá' : 'Save Template'}
          </button>
        </div>
      </div>

      {/* Bulk Price Adjuster */}
      <div className="pt-5 border-t border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F294A]">
              {isVi ? 'Điều chỉnh bảng giá sỉ hàng loạt theo %' : 'Bulk Wholesale Price Adjuster (%)'}
            </h3>
            <p className="text-xs text-slate-500">
              {isVi
                ? 'Tính nhanh giá mới khi biến động chi phí nguyên liệu / tỷ giá và xuất tệp Excel bảng giá.'
                : 'Preview percentage markups/markdowns across your catalog and export an updated Excel CSV price list.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value as ProductCategory | 'all')}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">{isVi ? 'Tất cả ngành' : 'All categories'}</option>
              {(Object.keys(CATEGORY_LABELS.vi) as ProductCategory[]).map((c) => (
                <option key={c} value={c}>{CATEGORY_LABELS[lang][c]}</option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-100 rounded-lg font-mono-num">
              <span className="font-sans text-slate-600">{isVi ? 'Điều chỉnh:' : 'Adj:'}</span>
              <input
                type="number"
                min={-50}
                max={100}
                value={adjustPct}
                onChange={(e) => setAdjustPct(Number(e.target.value) || 0)}
                className="w-14 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-center font-bold"
              />
              <span>%</span>
            </label>
            <button
              type="button"
              onClick={handleExportAdjustedCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-[#0F294A] hover:bg-[#1D4ED8] rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              {isVi ? 'Xuất bảng giá CSV' : 'Export CSV'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-left border-collapse min-w-[600px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="p-3 font-semibold">{isVi ? 'Sản phẩm' : 'Product'}</th>
                <th className="p-3 font-semibold text-right">{isVi ? 'Giá cũ (Bậc 1)' : 'Old Tier 1'}</th>
                <th className="p-3 font-semibold text-right">{isVi ? 'Giá mới (Bậc 1)' : 'New Tier 1'}</th>
                <th className="p-3 font-semibold text-right">{isVi ? 'Giá mới (Container)' : 'New Tier 3'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {affectedProducts.slice(0, 8).map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-medium text-[#0F294A] max-w-[260px] truncate">{p.title}</td>
                  <td className="p-3 text-right font-mono-num text-slate-500">
                    {formatMoney(p.tier1PriceUsd, currency)}
                  </td>
                  <td className="p-3 text-right font-mono-num font-bold text-[#1D4ED8]">
                    {formatMoney(p.tier1PriceUsd * multiplier, currency)}
                  </td>
                  <td className="p-3 text-right font-mono-num font-semibold text-emerald-700">
                    {formatMoney(p.tier3PriceUsd * multiplier, currency)}
                  </td>
                </tr>
              ))}
              {affectedProducts.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-5 text-center text-slate-500">
                    {isVi ? 'Không có sản phẩm nào trong nhóm đã chọn.' : 'No SKUs in selected filter.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SupplierCapacityBoardTool({
  supplier,
  products,
  lang,
}: {
  supplier: SupplierStorefront;
  products: ProductListing[];
  lang: LangCode;
}) {
  const isVi = lang === 'vi';
  const storageKey = `vs_sup_capacity_${supplier.id}`;
  const oemKey = `vs_sup_oem_open_${supplier.id}`;
  const [slots, setSlots] = useState<CapacitySlot[]>(() => loadJson(storageKey, DEFAULT_CAPACITY));
  const [acceptingOem, setAcceptingOem] = useState<boolean>(() => loadJson(oemKey, true));

  useEffect(() => {
    setSlots(loadJson(storageKey, DEFAULT_CAPACITY));
    setAcceptingOem(loadJson(oemKey, true));
  }, [storageKey, oemKey]);

  const updateSlot = (idx: number, patch: Partial<CapacitySlot>) => {
    const next = slots.map((s, i) => {
      if (i !== idx) return s;
      const merged = { ...s, ...patch };
      const ratio = merged.bookedUnits / Math.max(1, merged.totalUnits);
      merged.status = ratio >= 1 ? 'full' : ratio >= 0.8 ? 'limited' : 'open';
      return merged;
    });
    setSlots(next);
    saveJson(storageKey, next);
  };

  const toggleOem = () => {
    const next = !acceptingOem;
    setAcceptingOem(next);
    saveJson(oemKey, next);
  };

  const lowStockProducts = useMemo(
    () => products.filter((p) => (p.stockQty ?? 100) <= 50),
    [products],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl text-xs">
        <div>
          <div className="font-bold text-[#0F294A] text-sm">
            {isVi ? 'Trạng thái tiếp nhận đơn hàng gia công OEM/ODM' : 'OEM/ODM Order Intake Status'}
          </div>
          <p className="text-slate-600 mt-0.5">
            {acceptingOem
              ? isVi
                ? 'Đang mở nhận đơn hàng mới và đặt mẫu thử nghiệm từ khách quốc tế.'
                : 'Currently accepting new OEM production orders & sampling.'
              : isVi
                ? 'Đang tạm ngưng nhận đơn OEM mới để ưu tiên trả lịch hiện tại.'
                : 'Temporarily paused for new OEM intake.'}
          </p>
        </div>
        <button
          type="button"
          onClick={toggleOem}
          className={`px-4 py-2 rounded-xl font-semibold transition-colors ${
            acceptingOem
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-slate-300 text-slate-800 hover:bg-slate-400'
          }`}
        >
          {acceptingOem ? (isVi ? 'Đang mở nhận đơn OEM' : 'Accepting OEM') : (isVi ? 'Tạm ngưng OEM' : 'OEM Paused')}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {slots.map((slot, idx) => {
          const pct = Math.min(100, Math.round((slot.bookedUnits / Math.max(1, slot.totalUnits)) * 100));
          const freeUnits = Math.max(0, slot.totalUnits - slot.bookedUnits);
          return (
            <div key={slot.month} className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm font-mono-num text-[#0F294A]">
                  {isVi ? `Tháng ${slot.month}` : slot.month}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md font-semibold text-[11px] ${
                    slot.status === 'full'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : slot.status === 'limited'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {slot.status === 'full'
                    ? isVi ? 'Đã kín lịch' : 'Fully Booked'
                    : slot.status === 'limited'
                      ? isVi ? 'Sắp đầy' : 'Limited'
                      : isVi ? `Trống ${freeUnits} ${slot.unitLabel}` : `${freeUnits} open`}
                </span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    slot.status === 'full' ? 'bg-rose-500' : slot.status === 'limited' ? 'bg-amber-500' : 'bg-[#1D4ED8]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className="text-[10px] text-slate-500 block">{isVi ? `Đã đặt (${slot.unitLabel})` : 'Booked'}</span>
                  <input
                    type="number"
                    min={0}
                    value={slot.bookedUnits}
                    onChange={(e) => updateSlot(idx, { bookedUnits: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full px-2 py-1 border border-slate-300 rounded-lg font-mono-num"
                  />
                </label>
                <label>
                  <span className="text-[10px] text-slate-500 block">{isVi ? `Tổng công suất` : 'Max Cap.'}</span>
                  <input
                    type="number"
                    min={1}
                    value={slot.totalUnits}
                    onChange={(e) => updateSlot(idx, { totalUnits: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full px-2 py-1 border border-slate-300 rounded-lg font-mono-num"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* Low-stock alert */}
      <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2 text-xs">
        <div className="font-bold text-amber-900 inline-flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4" />
          {isVi
            ? `Cảnh báo tồn kho bán lẻ / hàng mẫu thấp (${lowStockProducts.length} mã hàng)`
            : `Low Retail / Sample Stock Alert (${lowStockProducts.length} SKUs)`}
        </div>
        {lowStockProducts.length === 0 ? (
          <p className="text-amber-800">
            {isVi ? 'Toàn bộ mã hàng đang duy trì mức tồn kho an toàn (> 50 đơn vị).' : 'All SKUs currently hold healthy stock (>50 units).'}
          </p>
        ) : (
          <div className="divide-y divide-amber-200/80">
            {lowStockProducts.slice(0, 5).map((p) => (
              <div key={p.id} className="py-1.5 flex items-center justify-between gap-2">
                <span className="font-medium text-amber-950 truncate">{p.title}</span>
                <span className="font-mono-num font-bold text-rose-700 shrink-0">
                  {p.stockQty} {p.unit}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function SupplierListingGraderTool({
  supplier,
  products,
  lang,
}: {
  supplier: SupplierStorefront;
  products: ProductListing[];
  lang: LangCode;
}) {
  const isVi = lang === 'vi';

  const graded = useMemo(() => {
    return products.map((p) => {
      const checks = [
        { ok: Boolean(p.imageUrl && !p.imageUrl.includes('placeholder')), labelVi: 'Ảnh thật', labelEn: 'Photo', pts: 20 },
        { ok: Boolean(p.hsCode && p.hsCode.length >= 6), labelVi: 'Mã HS chuẩn', labelEn: 'HS Code', pts: 15 },
        { ok: p.tier1PriceUsd > p.tier3PriceUsd && p.tier3PriceUsd > 0, labelVi: 'Giá 3 bậc', labelEn: '3-Tier Price', pts: 15 },
        { ok: p.certifications.length >= 2, labelVi: '≥2 Chứng chỉ', labelEn: '2+ Certs', pts: 15 },
        { ok: p.specsSummary.length >= 40, labelVi: 'Mô tả kỹ thuật chi tiết', labelEn: 'Rich Specs', pts: 15 },
        { ok: p.oemAvailable, labelVi: 'Bật OEM/ODM', labelEn: 'OEM Ready', pts: 10 },
        { ok: p.sampleAvailable, labelVi: 'Cho đặt mẫu', labelEn: 'Sample OK', pts: 10 },
      ];
      const score = checks.reduce((s, c) => s + (c.ok ? c.pts : 0), 0);
      const missing = checks.filter((c) => !c.ok).map((c) => (isVi ? c.labelVi : c.labelEn));
      return { product: p, score, missing };
    });
  }, [products, isVi]);

  const avgScore = graded.length
    ? Math.round(graded.reduce((s, g) => s + g.score, 0) / graded.length)
    : 0;

  const handleExportAudit = () => {
    const header = isVi
      ? ['Mã SP', 'Tên sản phẩm', 'Điểm /100', 'Mục còn thiếu']
      : ['SKU', 'Product', 'Score /100', 'Missing Items'];
    const rows = graded.map((g) => [
      g.product.id,
      g.product.title,
      String(g.score),
      g.missing.join(', ') || (isVi ? 'Đạt chuẩn tối ưu' : 'Fully Optimized'),
    ]);
    downloadCsv(`diem_chuan_san_pham_${supplier.id}.csv`, header, rows);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-4 bg-[#0F294A] text-white rounded-xl">
          <div className="text-sky-200">{isVi ? 'Điểm chất lượng trung bình' : 'Avg Listing Score'}</div>
          <div className="text-2xl font-bold font-mono-num mt-1">{avgScore} / 100</div>
        </div>
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
          <div className="text-emerald-800 font-semibold">{isVi ? 'Đạt chuẩn xuất khẩu (≥85)' : 'Export-Ready (≥85)'}</div>
          <div className="text-2xl font-bold font-mono-num text-emerald-700 mt-1">
            {graded.filter((g) => g.score >= 85).length}
          </div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-2">
          <div>
            <div className="text-slate-500">{isVi ? 'Cần tối ưu thêm' : 'Needs Tuning'}</div>
            <div className="text-2xl font-bold font-mono-num text-amber-700 mt-1">
              {graded.filter((g) => g.score < 85).length}
            </div>
          </div>
          <button
            type="button"
            onClick={handleExportAudit}
            className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
        {graded.map(({ product, score, missing }) => (
          <div key={product.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="font-bold text-[#0F294A] truncate">{product.title}</div>
              <div className="text-[11px] text-slate-500">
                {missing.length === 0
                  ? isVi ? 'Đạt tối ưu hiển thị & hồ sơ xuất khẩu.' : 'Fully optimized for global buyers.'
                  : `${isVi ? 'Nên bổ sung:' : 'Missing:'} ${missing.join(' · ')}`}
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    score >= 85 ? 'bg-emerald-600' : score >= 65 ? 'bg-[#1D4ED8]' : 'bg-amber-500'
                  }`}
                  style={{ width: `${score}%` }}
                />
              </div>
              <span className="font-mono-num font-bold w-11 text-right text-[#0F294A]">
                {score}%
              </span>
            </div>
          </div>
        ))}
        {graded.length === 0 && (
          <div className="p-6 text-center text-xs text-slate-500">
            {isVi ? 'Chưa có sản phẩm nào để chấm điểm.' : 'No products found to grade.'}
          </div>
        )}
      </div>
    </div>
  );
}
