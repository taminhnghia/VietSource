import { useEffect, useState } from 'react';
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react';
import {
  CurrencyCode,
  EscrowOrder,
  LangCode,
  ProductListing,
  SupplierStorefront,
  TradeInquiry,
} from '../types';
import { formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';

type LeadStage = 'new' | 'negotiating' | 'sample_sent' | 'won' | 'repeat';

interface CrmLead {
  id: string;
  buyerName: string;
  country: string;
  productInterest: string;
  stage: LeadStage;
  assignee: string;
  followUpDate: string;
  note: string;
}

interface MediaAsset {
  id: string;
  label: string;
  url: string;
  kind: 'photo' | 'video';
}

interface FaqItem {
  id: string;
  qVi: string;
  aVi: string;
  qEn: string;
  aEn: string;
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

const STAGE_META: Record<LeadStage, { vi: string; en: string; cls: string }> = {
  new: { vi: 'Khách mới', en: 'New Lead', cls: 'bg-slate-100 text-slate-700' },
  negotiating: { vi: 'Đang thương lượng', en: 'Negotiating', cls: 'bg-blue-50 text-[#1D4ED8]' },
  sample_sent: { vi: 'Đã gửi mẫu', en: 'Sample Sent', cls: 'bg-amber-50 text-amber-800' },
  won: { vi: 'Đã chốt hợp đồng', en: 'Won', cls: 'bg-emerald-50 text-emerald-700' },
  repeat: { vi: 'Khách đặt lại', en: 'Repeat Buyer', cls: 'bg-purple-50 text-purple-700' },
};

const DEFAULT_LEADS: CrmLead[] = [
  {
    id: 'lead_1',
    buyerName: 'Nordic Roasters AB',
    country: 'Thụy Điển',
    productInterest: 'Cà phê / Nông sản đóng bao 60kg',
    stage: 'sample_sent',
    assignee: 'Trưởng phòng XK',
    followUpDate: '2026-12-24',
    note: 'Đã gửi mẫu DHL, chờ phản hồi kiểm định cupping.',
  },
  {
    id: 'lead_2',
    buyerName: 'Pacific Living Retail',
    country: 'Nhật Bản',
    productInterest: 'Đơn hàng OEM nhãn riêng quý 1/2027',
    stage: 'negotiating',
    assignee: 'Chuyên viên Nhật',
    followUpDate: '2026-12-20',
    note: 'Yêu cầu báo giá CPTPP 2 phương án bao bì.',
  },
];

const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq_1',
    qVi: 'Thời gian gửi hàng mẫu là bao lâu?',
    aVi: 'Hàng mẫu sẵn kho gửi DHL/FedEx trong 2–3 ngày làm việc và được hoàn 100% khi chốt đơn sỉ.',
    qEn: 'How fast do you ship samples?',
    aEn: 'Standard samples ship via DHL/FedEx in 2–3 business days and are 100% refundable upon bulk PO.',
  },
  {
    id: 'faq_2',
    qVi: 'Nhà máy có hỗ trợ C/O ưu đãi thuế EU/Nhật không?',
    aVi: 'Có. Chúng tôi phát hành đầy đủ C/O Form EUR.1 (EVFTA), CPTPP, Form D và bộ chứng từ kiểm định SGS.',
    qEn: 'Do you issue preferential C/O certificates?',
    aEn: 'Yes. We provide EUR.1 (EVFTA), CPTPP, Form D, and third-party SGS inspection packs.',
  },
];

export function SupplierCrmTool({
  supplier,
  inquiries,
  orders,
  lang,
}: {
  supplier: SupplierStorefront;
  inquiries: TradeInquiry[];
  orders: EscrowOrder[];
  lang: LangCode;
}) {
  const isVi = lang === 'vi';
  const storageKey = `vs_sup_crm_${supplier.id}`;
  const [leads, setLeads] = useState<CrmLead[]>(() => {
    const saved = loadJson<CrmLead[] | null>(storageKey, null);
    if (saved) return saved;
    const fromInq: CrmLead[] = inquiries.slice(0, 5).map((q) => ({
      id: `inq_${q.id}`,
      buyerName: q.buyerName,
      country: 'Quốc tế',
      productInterest: q.productTitle,
      stage: 'negotiating',
      assignee: 'Đội Xuất khẩu',
      followUpDate: '2026-12-26',
      note: q.subject,
    }));
    const fromOrd: CrmLead[] = orders.slice(0, 3).map((o) => ({
      id: `ord_${o.id}`,
      buyerName: o.buyerName,
      country: o.buyerCountry,
      productInterest: o.productTitle,
      stage: o.status === 'completed' ? 'won' : 'sample_sent',
      assignee: 'Kinh doanh B2B',
      followUpDate: '2026-12-28',
      note: `Đơn ${o.orderCode}`,
    }));
    return [...fromInq, ...fromOrd, ...DEFAULT_LEADS];
  });

  const [buyerName, setBuyerName] = useState('');
  const [country, setCountry] = useState('Đức');
  const [interest, setInterest] = useState('');
  const [followDate, setFollowDate] = useState('2026-12-26');

  const updateLeads = (next: CrmLead[]) => {
    setLeads(next);
    saveJson(storageKey, next);
  };

  useEffect(() => {
    const saved = loadJson<CrmLead[] | null>(storageKey, null);
    if (saved) setLeads(saved);
  }, [storageKey]);

  const handleAddLead = () => {
    if (!buyerName.trim()) return;
    updateLeads([
      {
        id: `lead_${Date.now()}`,
        buyerName: buyerName.trim(),
        country,
        productInterest: interest.trim() || (isVi ? 'Hỏi giá sỉ' : 'Wholesale inquiry'),
        stage: 'new',
        assignee: isVi ? 'Đội Xuất khẩu' : 'Export Team',
        followUpDate: followDate,
        note: '',
      },
      ...leads,
    ]);
    setBuyerName('');
    setInterest('');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
        {(Object.keys(STAGE_META) as LeadStage[]).map((st) => (
          <div key={st} className={`p-3 rounded-xl border border-slate-200/80 ${STAGE_META[st].cls}`}>
            <div className="font-semibold">{isVi ? STAGE_META[st].vi : STAGE_META[st].en}</div>
            <div className="text-lg font-bold font-mono-num mt-0.5">
              {leads.filter((l) => l.stage === st).length}
            </div>
          </div>
        ))}
      </div>

      <div className="p-3.5 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl flex flex-wrap items-center gap-2 text-xs">
        <input
          value={buyerName}
          onChange={(e) => setBuyerName(e.target.value)}
          placeholder={isVi ? 'Tên công ty khách hàng...' : 'Buyer company name...'}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg flex-1 min-w-[160px]"
        />
        <input
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          placeholder={isVi ? 'Quốc gia' : 'Country'}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg w-28"
        />
        <input
          value={interest}
          onChange={(e) => setInterest(e.target.value)}
          placeholder={isVi ? 'Nhu cầu sản phẩm...' : 'Product interest...'}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg flex-1 min-w-[160px]"
        />
        <input
          type="date"
          value={followDate}
          onChange={(e) => setFollowDate(e.target.value)}
          className="px-2.5 py-2 bg-white border border-slate-300 rounded-lg font-mono-num"
        />
        <button
          type="button"
          onClick={handleAddLead}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 font-semibold text-white vs-btn-royal rounded-lg"
        >
          <Plus className="w-3.5 h-3.5" />
          {isVi ? 'Thêm khách' : 'Add Lead'}
        </button>
      </div>

      <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
        {leads.map((lead) => (
          <div key={lead.id} className="p-3.5 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-bold text-[#0F294A]">{lead.buyerName}</span>
                <span className="text-slate-500"> · {lead.country} · {lead.productInterest}</span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={lead.stage}
                  onChange={(e) =>
                    updateLeads(
                      leads.map((l) =>
                        l.id === lead.id ? { ...l, stage: e.target.value as LeadStage } : l,
                      ),
                    )
                  }
                  className="px-2 py-1 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  {(Object.keys(STAGE_META) as LeadStage[]).map((st) => (
                    <option key={st} value={st}>{isVi ? STAGE_META[st].vi : STAGE_META[st].en}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => updateLeads(leads.filter((l) => l.id !== lead.id))}
                  aria-label={isVi ? 'Xóa khách' : 'Delete lead'}
                  className="p-1 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={lead.note}
                onChange={(e) =>
                  updateLeads(leads.map((l) => (l.id === lead.id ? { ...l, note: e.target.value } : l)))
                }
                placeholder={isVi ? 'Ghi chú chăm sóc khách...' : 'Follow-up note...'}
                className="flex-1 min-w-[200px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
              />
              <span className="font-mono-num text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-1 rounded-md">
                {isVi ? `Nhắc lịch: ${lead.followUpDate}` : `Follow-up: ${lead.followUpDate}`}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SupplierMediaFaqTool({
  supplier,
  products,
  lang,
}: {
  supplier: SupplierStorefront;
  products: ProductListing[];
  lang: LangCode;
}) {
  const isVi = lang === 'vi';
  const mediaKey = `vs_sup_media_${supplier.id}`;
  const faqKey = `vs_sup_faq_${supplier.id}`;
  const [assets, setAssets] = useState<MediaAsset[]>(() =>
    loadJson(mediaKey, [
      { id: 'med_cover', label: isVi ? 'Ảnh bìa nhà máy' : 'Factory Cover', url: supplier.coverImage, kind: 'photo' },
      ...products.slice(0, 3).map((p) => ({
        id: `med_${p.id}`,
        label: p.title.slice(0, 28),
        url: p.imageUrl,
        kind: 'photo' as const,
      })),
    ]),
  );
  const [faqs, setFaqs] = useState<FaqItem[]>(() => loadJson(faqKey, DEFAULT_FAQS));
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newQVi, setNewQVi] = useState('');
  const [newAVi, setNewAVi] = useState('');

  useEffect(() => {
    setFaqs(loadJson(faqKey, DEFAULT_FAQS));
  }, [faqKey]);

  const addMedia = () => {
    if (!newLabel.trim() || !newUrl.trim()) return;
    const next: MediaAsset[] = [
      { id: `med_${Date.now()}`, label: newLabel.trim(), url: newUrl.trim(), kind: newUrl.includes('youtube') || newUrl.includes('mp4') ? 'video' : 'photo' },
      ...assets,
    ];
    setAssets(next);
    saveJson(mediaKey, next);
    setNewLabel('');
    setNewUrl('');
  };

  const addFaq = () => {
    if (!newQVi.trim() || !newAVi.trim()) return;
    const next: FaqItem[] = [
      { id: `faq_${Date.now()}`, qVi: newQVi.trim(), aVi: newAVi.trim(), qEn: newQVi.trim(), aEn: newAVi.trim() },
      ...faqs,
    ];
    setFaqs(next);
    saveJson(faqKey, next);
    setNewQVi('');
    setNewAVi('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Media Vault */}
      <div className="lg:col-span-6 space-y-3 text-xs">
        <h3 className="text-sm font-bold text-[#0F294A]">
          {isVi ? 'Kho Ảnh & Video Dây chuyền' : 'Factory Media Vault'}
        </h3>
        <div className="flex gap-2">
          <input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder={isVi ? 'Tên tư liệu' : 'Label'} className="w-32 px-2.5 py-2 border border-slate-300 rounded-lg" />
          <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://..." className="flex-1 px-2.5 py-2 border border-slate-300 rounded-lg" />
          <button type="button" onClick={addMedia} className="px-3 py-2 font-semibold text-white bg-[#1D4ED8] rounded-lg">
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {assets.map((m) => (
            <div key={m.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <div className="aspect-[16/10] bg-slate-100">
                <SafeImage src={m.url} alt={m.label} className="w-full h-full object-cover" />
              </div>
              <div className="p-2 flex items-center justify-between gap-1">
                <span className="font-semibold text-[#0F294A] truncate">{m.label}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(m.url).catch(() => {});
                    setCopiedId(m.id);
                    setTimeout(() => setCopiedId(null), 1500);
                  }}
                  className="p-1 text-[#1D4ED8] hover:bg-blue-50 rounded"
                >
                  {copiedId === m.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bilingual FAQ */}
      <div className="lg:col-span-6 space-y-3 text-xs">
        <h3 className="text-sm font-bold text-[#0F294A]">
          {isVi ? 'Thư viện Câu hỏi Thường gặp (FAQ)' : 'Smart Buyer FAQ Library'}
        </h3>
        <div className="space-y-2 p-3 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl">
          <input value={newQVi} onChange={(e) => setNewQVi(e.target.value)} placeholder={isVi ? 'Câu hỏi khách hay hỏi...' : 'Question...'} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
          <textarea rows={2} value={newAVi} onChange={(e) => setNewAVi(e.target.value)} placeholder={isVi ? 'Câu trả lời mẫu...' : 'Answer...'} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg" />
          <button type="button" onClick={addFaq} className="px-3.5 py-1.5 font-semibold text-white vs-btn-royal rounded-lg">
            {isVi ? 'Thêm FAQ' : 'Add FAQ'}
          </button>
        </div>
        <div className="space-y-2">
          {faqs.map((f) => (
            <div key={f.id} className="p-3 bg-white border border-slate-200 rounded-xl space-y-1">
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-[#0F294A]">{isVi ? f.qVi : f.qEn}</div>
                <button
                  type="button"
                  onClick={() => {
                    const next = faqs.filter((x) => x.id !== f.id);
                    setFaqs(next);
                    saveJson(faqKey, next);
                  }}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-slate-600 leading-relaxed">{isVi ? f.aVi : f.aEn}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SupplierInsightsExportTool({
  supplier,
  products,
  orders,
  inquiries,
  lang,
  currency,
}: {
  supplier: SupplierStorefront;
  products: ProductListing[];
  orders: EscrowOrder[];
  inquiries: TradeInquiry[];
  lang: LangCode;
  currency: CurrencyCode;
}) {
  const isVi = lang === 'vi';
  const orderVolUsd = orders.reduce((s, o) => s + o.totalUsd, 0);
  const sampleCount = orders.filter((o) => o.orderType === 'sample').length;
  const viewsBase = Math.max(420, products.length * 145 + inquiries.length * 60);
  const savedEst = Math.round(viewsBase * 0.14);
  const inqCount = Math.max(inquiries.length, 6);
  const bulkCount = Math.max(orders.filter((o) => o.orderType !== 'sample').length, 2);

  const funnel = [
    { labelVi: 'Lượt xem gian hàng', labelEn: 'Store Views', count: viewsBase, pct: 100, cls: 'bg-[#0F294A]' },
    { labelVi: 'Lưu vào sổ tay', labelEn: 'Saved Watchlist', count: savedEst, pct: Math.round((savedEst / viewsBase) * 100), cls: 'bg-[#1D4ED8]' },
    { labelVi: 'Gửi hỏi báo giá', labelEn: 'Inquiries / RFQ', count: inqCount, pct: Math.max(4, Math.round((inqCount / viewsBase) * 100)), cls: 'bg-[#0284C7]' },
    { labelVi: 'Đặt hàng mẫu', labelEn: 'Sample Orders', count: Math.max(sampleCount, 3), pct: Math.max(3, Math.round((Math.max(sampleCount, 3) / viewsBase) * 100)), cls: 'bg-amber-500' },
    { labelVi: 'Chốt đơn sỉ', labelEn: 'Bulk Contracts', count: bulkCount, pct: Math.max(2, Math.round((bulkCount / viewsBase) * 100)), cls: 'bg-emerald-600' },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-4 bg-white border border-slate-200 rounded-xl">
          <div className="text-slate-500">{isVi ? 'Mã hàng đang đăng' : 'Active SKUs'}</div>
          <div className="text-2xl font-bold font-mono-num text-[#0F294A] mt-1">{products.length}</div>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-xl">
          <div className="text-slate-500">{isVi ? 'Tổng giá trị đơn hàng' : 'Order Volume'}</div>
          <div className="text-2xl font-bold font-mono-num text-[#1D4ED8] mt-1">
            {formatMoney(orderVolUsd, currency)}
          </div>
        </div>
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
          <div className="text-emerald-800 font-semibold">{isVi ? 'Tỷ lệ phản hồi nhanh' : 'Response Rate'}</div>
          <div className="text-2xl font-bold font-mono-num text-emerald-700 mt-1">
            {supplier.responseRatePct || 98}%
          </div>
        </div>
      </div>

      {/* Conversion Funnel */}
      <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-3 text-xs">
        <h3 className="text-sm font-bold text-[#0F294A]">
          {isVi ? 'Phễu chuyển đổi khách hàng gian hàng (ước tính chu kỳ 30 ngày)' : '30-Day Storefront Conversion Funnel'}
        </h3>
        <div className="space-y-2.5">
          {funnel.map((step) => (
            <div key={step.labelEn} className="space-y-1">
              <div className="flex justify-between">
                <span className="font-medium text-slate-700">{isVi ? step.labelVi : step.labelEn}</span>
                <span className="font-mono-num font-bold text-[#0F294A]">
                  {step.count.toLocaleString()} ({step.pct}%)
                </span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div className={`${step.cls} h-full rounded-full`} style={{ width: `${Math.min(100, step.pct)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* One-Click CSV Reports */}
      <div className="flex flex-wrap gap-2.5 text-xs">
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              `san_pham_${supplier.id}.csv`,
              ['ID', 'Title', 'HS Code', 'MOQ', 'Unit', 'FOB Min USD', 'FOB Max USD', 'Retail USD'],
              products.map((p) => [
                p.id,
                p.title,
                p.hsCode,
                String(p.moq),
                p.unit,
                String(p.fobPriceMinUsd),
                String(p.fobPriceMaxUsd),
                String(p.retailPriceUsd),
              ]),
            )
          }
          className="inline-flex items-center gap-1.5 px-4 py-2.5 font-semibold text-white vs-btn-royal rounded-xl"
        >
          <Download className="w-3.5 h-3.5" />
          {isVi ? 'Xuất CSV Danh mục Sản phẩm' : 'Export Products CSV'}
        </button>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              `don_hang_${supplier.id}.csv`,
              ['Order Code', 'Buyer', 'Country', 'Product', 'Qty', 'Total USD', 'Status'],
              orders.map((o) => [
                o.orderCode,
                o.buyerName,
                o.buyerCountry,
                o.productTitle,
                String(o.quantity),
                String(o.totalUsd),
                o.status,
              ]),
            )
          }
          className="inline-flex items-center gap-1.5 px-4 py-2.5 font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
        >
          <Download className="w-3.5 h-3.5" />
          {isVi ? 'Xuất CSV Đơn hàng' : 'Export Orders CSV'}
        </button>
      </div>
    </div>
  );
}
