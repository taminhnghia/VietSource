import { useEffect, useState } from 'react';
import { Check, Copy, Plus, Printer, Trash2 } from 'lucide-react';
import { CurrencyCode, LangCode, ProductListing, SupplierStorefront } from '../types';
import { formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { CompanyLogoBadge } from './CompanyLogoBadge';

interface CampaignItem {
  id: string;
  code: string;
  title: string;
  kind: 'first_order' | 'free_sample_ship' | 'container_rebate' | 'sample_combo';
  discountLabel: string;
  minOrderNote: string;
  validUntil: string;
  active: boolean;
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

function MiniQrMatrix({ seed }: { seed: string }) {
  // Deterministic 11x11 visual QR placeholder for printed lookbooks
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const cells: boolean[] = [];
  for (let y = 0; y < 11; y++) {
    for (let x = 0; x < 11; x++) {
      const corner =
        (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7);
      const border =
        corner && (x === 0 || x === 2 || x === 8 || x === 10 || y === 0 || y === 2 || y === 8 || y === 10 || (x === 1 && y === 1) || (x === 9 && y === 1) || (x === 1 && y === 9));
      const bit = ((hash >>> ((x * 7 + y * 13) % 24)) & 1) === 1;
      cells.push(corner ? border : bit);
    }
  }
  return (
    <svg width="72" height="72" viewBox="0 0 11 11" className="bg-white p-1 border border-slate-300 rounded-lg shrink-0" aria-hidden="true">
      {cells.map((on, i) =>
        on ? (
          <rect
            key={i}
            x={i % 11}
            y={Math.floor(i / 11)}
            width="0.95"
            height="0.95"
            fill="#0F294A"
          />
        ) : null,
      )}
    </svg>
  );
}

const DEFAULT_CAMPAIGNS: CampaignItem[] = [
  {
    id: 'cmp_1',
    code: 'WELCOME5',
    title: 'Giảm 5% cho đơn sỉ đầu tiên',
    kind: 'first_order',
    discountLabel: '-5% FOB',
    minOrderNote: 'Từ MOQ tiêu chuẩn trở lên',
    validUntil: '2027-03-31',
    active: true,
  },
  {
    id: 'cmp_2',
    code: 'SAMPLEFREE',
    title: 'Miễn phí cước bay gói Combo 3 mẫu',
    kind: 'free_sample_ship',
    discountLabel: 'Freeship DHL',
    minOrderNote: 'Khấu trừ 100% khi lên đơn sỉ',
    validUntil: '2027-06-30',
    active: true,
  },
  {
    id: 'cmp_3',
    code: 'CONT40VIP',
    title: 'Chiết khấu trực tiếp đơn đủ 1 Cont 40HC',
    kind: 'container_rebate',
    discountLabel: '-$800 / cont',
    minOrderNote: 'Áp dụng thanh toán Escrow 30/70 hoặc L/C',
    validUntil: '2027-12-31',
    active: true,
  },
];

export function SupplierLookbookTool({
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
  const [headline, setHeadline] = useState(
    isVi ? 'Hồ sơ Năng lực & Catalog Xuất khẩu 2027' : 'Export Capability Lookbook 2027',
  );
  const [accentHex, setAccentHex] = useState('#1D4ED8');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    products.slice(0, 6).map((p) => p.id),
  );
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setSelectedIds(products.slice(0, 6).map((p) => p.id));
  }, [supplier.id]);

  const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/?factory=${supplier.id}&catalog=2027`;
  const featured = products.filter((p) => selectedIds.includes(p.id));

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-4 space-y-3.5 text-xs print:hidden">
        <label className="block">
          <span className="font-semibold text-slate-700 block mb-1">
            {isVi ? 'Tiêu đề trang bìa Catalog' : 'Cover Headline'}
          </span>
          <input
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
        </label>

        <div>
          <span className="font-semibold text-slate-700 block mb-1.5">
            {isVi ? 'Màu nhấn thương hiệu' : 'Brand Accent Color'}
          </span>
          <div className="flex items-center gap-2">
            {['#1D4ED8', '#0F294A', '#047857', '#B45309', '#9F1239'].map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setAccentHex(hex)}
                className={`w-7 h-7 rounded-full border-2 ${accentHex === hex ? 'border-slate-900 scale-110' : 'border-white shadow'}`}
                style={{ backgroundColor: hex }}
                aria-label={hex}
              />
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="font-semibold text-slate-700 block">
            {isVi ? `Chọn sản phẩm đưa vào Catalog (${featured.length})` : `Included Products (${featured.length})`}
          </span>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-xl">
            {products.map((p) => {
              const on = selectedIds.includes(p.id);
              return (
                <label key={p.id} className="flex items-center gap-2.5 p-2.5 cursor-pointer hover:bg-slate-50">
                  <input type="checkbox" checked={on} onChange={() => toggleProduct(p.id)} />
                  <span className="truncate font-medium text-[#0F294A]">{p.title}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 font-semibold text-white vs-btn-royal rounded-xl"
          >
            <Printer className="w-4 h-4" />
            {isVi ? 'In / Lưu Catalog PDF' : 'Print / Save PDF Catalog'}
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(shareUrl).catch(() => {});
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 1800);
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedLink ? (isVi ? 'Đã chép liên kết chia sẻ' : 'Link Copied') : (isVi ? 'Sao chép liên kết riêng tư' : 'Copy Private Share Link')}
          </button>
        </div>
      </div>

      {/* Printable Lookbook Preview */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div
          className="p-6 text-white flex flex-wrap items-center justify-between gap-4"
          style={{ backgroundColor: accentHex }}
        >
          <div className="flex items-center gap-3.5">
            <CompanyLogoBadge supplierId={supplier.id} companyName={supplier.companyName} size="lg" />
            <div>
              <div className="text-[11px] uppercase tracking-wider opacity-85">{headline}</div>
              <h3 className="text-lg sm:text-xl font-bold mt-0.5">{supplier.companyName}</h3>
              <div className="text-xs opacity-90 mt-0.5">
                {supplier.industrialZone} · {supplier.province}, Vietnam
              </div>
            </div>
          </div>
          <MiniQrMatrix seed={shareUrl} />
        </div>

        <div className="p-6 space-y-5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-slate-500">{isVi ? 'Thành lập' : 'Est.'}</div>
              <div className="font-bold font-mono-num text-[#0F294A]">{supplier.yearEstablished}</div>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-slate-500">{isVi ? 'Nhân sự' : 'Staff'}</div>
              <div className="font-bold text-[#0F294A]">{supplier.employeeRange}</div>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-slate-500">{isVi ? 'Kim ngạch' : 'Export'}</div>
              <div className="font-bold font-mono-num text-[#0F294A]">{supplier.annualExportUsd}</div>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-slate-500">{isVi ? 'Chứng chỉ' : 'Certs'}</div>
              <div className="font-bold text-emerald-700">{supplier.certifications.length}</div>
            </div>
          </div>

          <p className="text-slate-600 leading-relaxed">{supplier.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {featured.map((p) => (
              <div key={p.id} className="flex gap-3 p-3 border border-slate-200 rounded-xl">
                <SafeImage
                  src={p.imageUrl}
                  alt={p.title}
                  className="w-16 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="font-bold text-[#0F294A] line-clamp-2">{p.title}</div>
                  <div className="font-mono-num font-bold" style={{ color: accentHex }}>
                    {formatMoney(p.fobPriceMinUsd, currency)} – {formatMoney(p.fobPriceMaxUsd, currency)}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono-num">
                    MOQ {p.moq} {p.unit} · HS {p.hsCode}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SupplierCampaignsTool({
  supplier,
  lang,
}: {
  supplier: SupplierStorefront;
  lang: LangCode;
}) {
  const isVi = lang === 'vi';
  const storageKey = `vs_sup_campaigns_${supplier.id}`;
  const [campaigns, setCampaigns] = useState<CampaignItem[]>(() =>
    loadJson(storageKey, DEFAULT_CAMPAIGNS),
  );
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<CampaignItem['kind']>('first_order');
  const [discountLabel, setDiscountLabel] = useState('-5% FOB');
  const [validUntil, setValidUntil] = useState('2027-06-30');

  useEffect(() => {
    setCampaigns(loadJson(storageKey, DEFAULT_CAMPAIGNS));
  }, [storageKey]);

  const updateList = (next: CampaignItem[]) => {
    setCampaigns(next);
    saveJson(storageKey, next);
  };

  const handleCreate = () => {
    if (!code.trim() || !title.trim()) return;
    updateList([
      {
        id: `cmp_${Date.now()}`,
        code: code.trim().toUpperCase(),
        title: title.trim(),
        kind,
        discountLabel: discountLabel.trim() || 'Ưu đãi B2B',
        minOrderNote: isVi ? 'Áp dụng cho khách đặt trực tiếp trên VietSource' : 'Direct VietSource orders only',
        validUntil,
        active: true,
      },
      ...campaigns,
    ]);
    setCode('');
    setTitle('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 space-y-2.5">
        {campaigns.map((c) => (
          <div
            key={c.id}
            className={`p-4 border rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              c.active ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-65'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] font-mono-num font-bold text-[#1D4ED8]">
                  {c.code}
                </span>
                <span className="font-bold text-emerald-700">{c.discountLabel}</span>
              </div>
              <div className="font-bold text-[#0F294A]">{c.title}</div>
              <div className="text-[11px] text-slate-500">
                {c.minOrderNote} · {isVi ? `HSD: ${c.validUntil}` : `Expires: ${c.validUntil}`}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  updateList(campaigns.map((x) => (x.id === c.id ? { ...x, active: !x.active } : x)))
                }
                className={`px-3 py-1.5 rounded-lg font-semibold ${
                  c.active ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {c.active ? (isVi ? 'Đang chạy' : 'Active') : (isVi ? 'Tạm tắt' : 'Paused')}
              </button>
              <button
                type="button"
                onClick={() => updateList(campaigns.filter((x) => x.id !== c.id))}
                aria-label={isVi ? 'Xóa mã' : 'Delete campaign'}
                className="p-1.5 text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="lg:col-span-5 p-4 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl space-y-3 text-xs">
        <h3 className="text-sm font-bold text-[#0F294A]">
          {isVi ? 'Tạo mã ưu đãi / Combo mẫu mới' : 'Create B2B Voucher / Sample Combo'}
        </h3>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as CampaignItem['kind'])}
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
        >
          <option value="first_order">{isVi ? 'Giảm giá khách đặt lần đầu' : 'First-Order Discount'}</option>
          <option value="free_sample_ship">{isVi ? 'Miễn phí gửi hàng mẫu' : 'Free Sample Shipping'}</option>
          <option value="container_rebate">{isVi ? 'Chiết khấu đơn đủ Container' : 'Container Volume Rebate'}</option>
          <option value="sample_combo">{isVi ? 'Combo 3–5 mẫu dùng thử' : 'Multi-SKU Sample Combo'}</option>
        </select>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={isVi ? 'Mã ưu đãi (VD: EXPORT10)...' : 'Promo code (e.g. EXPORT10)...'}
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono-num uppercase"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isVi ? 'Tên chương trình ưu đãi...' : 'Campaign title...'}
          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            value={discountLabel}
            onChange={(e) => setDiscountLabel(e.target.value)}
            placeholder={isVi ? 'Mức giảm (-5%)' : 'Reward label'}
            className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
          />
          <input
            type="date"
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono-num"
          />
        </div>
        <button
          type="button"
          onClick={handleCreate}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white vs-btn-royal rounded-lg"
        >
          <Plus className="w-3.5 h-3.5" />
          {isVi ? 'Phát hành chương trình' : 'Publish Campaign'}
        </button>
      </div>
    </div>
  );
}
