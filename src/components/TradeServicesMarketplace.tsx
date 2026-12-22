import { useEffect, useMemo, useState } from 'react';
import { Calculator, Layers, Plus, Store } from 'lucide-react';
import type { CurrencyCode, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  createServiceListing,
  fetchPublicServiceListings,
  ServicePricingModel,
  TradeServiceListing,
} from '../services/platformOpsService';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface TradeServicesMarketplaceProps {
  lang: LangCode;
  currency: CurrencyCode;
}

export const SERVICE_CATEGORIES = [
  { key: 'intl_logistics', vi: '1. Logistics quốc tế', en: '1. International Logistics' },
  { key: 'domestic_transport', vi: '2. Vận tải nội địa', en: '2. Domestic Transportation' },
  { key: 'freight_forwarding', vi: '3. Giao nhận vận tải (Forwarder)', en: '3. Freight Forwarding' },
  { key: 'customs_brokerage', vi: '4. Khai báo hải quan', en: '4. Customs Brokerage' },
  { key: 'warehousing', vi: '5. Kho bãi & ngoại quan', en: '5. Warehousing' },
  { key: 'product_inspection', vi: '6. Kiểm định sản phẩm', en: '6. Product Inspection' },
  { key: 'factory_auditing', vi: '7. Đánh giá nhà xưởng', en: '7. Factory Auditing' },
  { key: 'lab_testing', vi: '8. Kiểm nghiệm phòng Lab', en: '8. Laboratory Testing' },
  { key: 'certification', vi: '9. Dịch vụ chứng nhận (ISO/EUDR)', en: '9. Certification Services' },
  { key: 'packaging_printing', vi: '10. Bao bì & in ấn xuất khẩu', en: '10. Packaging & Printing' },
  { key: 'product_photography', vi: '11. Chụp ảnh sản phẩm thương mại', en: '11. Product Photography' },
  { key: 'translation', vi: '12. Biên phiên dịch thương mại', en: '12. Translation' },
  { key: 'export_consulting', vi: '13. Tư vấn xuất khẩu & C/O', en: '13. Export Consulting' },
  { key: 'legal_consulting', vi: '14. Tư vấn pháp lý hợp đồng', en: '14. Legal Consulting' },
  { key: 'oem_development', vi: '15. Phát triển sản phẩm OEM', en: '15. OEM Development' },
  { key: 'sourcing_agent', vi: '16. Đại lý thu mua tại chỗ', en: '16. Sourcing Agent Services' },
] as const;

const DEMO_SERVICE_LISTINGS: TradeServiceListing[] = [
  {
    id: 'demo_svc_1',
    ownerUid: 'demo',
    providerName: 'VietInspect Reference Lab (Demo)',
    categoryKey: 'product_inspection',
    title: 'Pre-Shipment Inspection AQL 2.5 (1 man-day)',
    pricingModel: 'fixed_price',
    priceUsd: 268,
    leadDays: 2,
    summary: 'On-site visual, carton drop, and quantity check with PDF photo report linked to Trade Room.',
    verifiedByAdmin: false,
    isDemo: true,
  },
  {
    id: 'demo_svc_2',
    ownerUid: 'demo',
    providerName: 'CatLai Customs Advisory (Demo)',
    categoryKey: 'customs_brokerage',
    title: 'EVFTA EUR.1 C/O & Export Customs Bundle',
    pricingModel: 'bundle',
    priceUsd: 145,
    leadDays: 3,
    summary: 'HS code check, C/O Form EUR.1 preparation, and port customs clearance package.',
    verifiedByAdmin: false,
    isDemo: true,
  },
  {
    id: 'demo_svc_3',
    ownerUid: 'demo',
    providerName: 'Mekong Ocean Freight (Demo)',
    categoryKey: 'freight_forwarding',
    title: 'FCL / LCL Sea Freight Booking (VN → EU/US)',
    pricingModel: 'rfq',
    priceUsd: 0,
    leadDays: 5,
    summary: 'Request live container space quotes across Cát Lái, Cái Mép, and Hải Phòng corridors.',
    verifiedByAdmin: false,
    isDemo: true,
  },
];

export function TradeServicesMarketplace({ lang, currency }: TradeServicesMarketplaceProps) {
  const { user, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [catFilter, setCatFilter] = useState<string>('all');
  const [liveListings, setLiveListings] = useState<TradeServiceListing[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Provider listing form
  const [providerName, setProviderName] = useState('');
  const [categoryKey, setCategoryKey] = useState<string>('product_inspection');
  const [title, setTitle] = useState('');
  const [pricingModel, setPricingModel] = useState<ServicePricingModel>('fixed_price');
  const [priceUsd, setPriceUsd] = useState('250');
  const [summary, setSummary] = useState('');

  // Transparent Sandbox Platform Fee Estimator
  const [calcOrderUsd, setCalcOrderUsd] = useState(10000);
  const commissionPct = 2.5;
  const serviceFeeUsd = Number(((calcOrderUsd * commissionPct) / 100).toFixed(2));

  useEffect(() => {
    fetchPublicServiceListings().then(setLiveListings).catch(() => undefined);
  }, []);

  const allListings = useMemo(() => [...liveListings, ...DEMO_SERVICE_LISTINGS], [liveListings]);
  const filtered = useMemo(
    () => (catFilter === 'all' ? allListings : allListings.filter((s) => s.categoryKey === catFilter)),
    [allListings, catFilter],
  );

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!title.trim() || !providerName.trim()) return;
    try {
      await createServiceListing({
        ownerUid: user.uid,
        providerName: providerName.trim(),
        categoryKey,
        title: title.trim(),
        pricingModel,
        priceUsd: pricingModel === 'rfq' ? 0 : Number(priceUsd) || 0,
        leadDays: 5,
        summary: summary.trim(),
      });
      const updated = await fetchPublicServiceListings();
      setLiveListings(updated);
      setTitle('');
      setSummary('');
      setShowForm(false);
      setNotice(
        isVi
          ? 'Đã đăng gói dịch vụ lên sàn (chưa gắn dấu xác minh cho tới khi Admin duyệt; chưa thu phí thật).'
          : 'Service listing published (pending admin verification; no live billing charged).',
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to publish service listing.');
    }
  };

  return (
    <section className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] inline-flex items-center gap-2">
                <Store className="w-5 h-5 text-[#1D4ED8]" />
                {isVi ? 'Chợ Dịch vụ Xuất khẩu (16 nhóm ngành)' : 'Trade Services Marketplace (16 Categories)'}
              </h2>
              <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
            </div>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Kết nối đơn vị logistics, hải quan, kiểm định, phòng Lab, chứng nhận, bao bì, pháp lý và đại lý thu mua trực tiếp với các mốc Phòng Giao dịch Thông minh. Không kích hoạt thanh toán thật.'
                : 'Connect freight, customs, inspection, lab testing, certification, packaging, legal, and sourcing providers to Smart Trade Room milestones. Billing disabled in demo mode.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white vs-btn-royal rounded-xl"
          >
            <Plus className="w-3.5 h-3.5" />
            {isVi ? 'Đăng dịch vụ mới' : 'List a Service'}
          </button>
        </div>

        {notice && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
            {notice}
          </div>
        )}

        {showForm && (
          <form onSubmit={handlePublishListing} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                placeholder={isVi ? 'Tên đơn vị cung ứng dịch vụ' : 'Provider company name'}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
              <select
                value={categoryKey}
                onChange={(e) => setCategoryKey(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {isVi ? c.vi : c.en}
                  </option>
                ))}
              </select>
              <select
                value={pricingModel}
                onChange={(e) => setPricingModel(e.target.value as ServicePricingModel)}
                className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="fixed_price">{isVi ? 'Giá cố định' : 'Fixed Price'}</option>
                <option value="rfq">{isVi ? 'Báo giá theo yêu cầu (RFQ)' : 'RFQ Quote'}</option>
                <option value="recurring">{isVi ? 'Hợp đồng định kỳ' : 'Recurring Contract'}</option>
                <option value="bundle">{isVi ? 'Gói dịch vụ kết hợp (Bundle)' : 'Service Bundle'}</option>
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isVi ? 'Tên gói dịch vụ' : 'Service listing title'}
                className="md:col-span-2 px-3 py-2 border border-slate-300 rounded-lg bg-white"
              />
              {pricingModel !== 'rfq' && (
                <input
                  type="number"
                  min={0}
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(e.target.value)}
                  placeholder="USD"
                  className="px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              )}
            </div>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={isVi ? 'Phạm vi công việc, SLA và đầu ra báo cáo...' : 'Scope, SLA, and deliverable summary...'}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            />
            <button type="submit" className="px-4 py-2 font-semibold text-white bg-[#0F294A] rounded-lg">
              {isVi ? 'Xuất bản dịch vụ' : 'Publish Listing'}
            </button>
          </form>
        )}

        <div className="flex flex-wrap gap-2 items-center pt-2 border-t border-slate-100">
          <select
            aria-label={isVi ? 'Lọc nhóm dịch vụ' : 'Filter service category'}
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white min-w-[240px]"
          >
            <option value="all">{isVi ? 'Tất cả 16 nhóm dịch vụ xuất khẩu' : 'All 16 Export Service Categories'}</option>
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {isVi ? c.vi : c.en}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-slate-500">
            {filtered.length} {isVi ? 'gói dịch vụ khả dụng' : 'listings'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filtered.map((svc) => (
            <div key={svc.id} className="border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs text-slate-500">
                  {SERVICE_CATEGORIES.find((c) => c.key === svc.categoryKey)?.[isVi ? 'vi' : 'en'] || svc.categoryKey}
                </div>
                <DataProvenanceBadge
                  provenance={svc.isDemo ? 'demo_sample' : svc.verifiedByAdmin ? 'live_verified' : 'estimated'}
                  lang={lang}
                  compact
                />
              </div>
              <h3 className="text-sm font-bold text-[#0F294A]">{svc.title}</h3>
              <p className="text-xs text-slate-600">{svc.summary}</p>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">{svc.providerName}</span>
                <span className="font-mono-num font-bold text-[#1D4ED8]">
                  {svc.pricingModel === 'rfq'
                    ? isVi ? 'Báo giá RFQ' : 'RFQ Quote'
                    : formatMoney(svc.priceUsd, currency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transparent Sandbox Commission & Platform-Fee Engine */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
            <Calculator className="w-4 h-4 text-[#1D4ED8]" />
            {isVi ? 'Công cụ dự tính phí dịch vụ & hoa hồng (Sandbox)' : 'Sandbox Commission & Platform-Fee Estimator'}
          </div>
          <p className="text-[11px] text-slate-600">
            {isVi
              ? 'Mô phỏng minh bạch mức phí giao dịch 2,5% trên giá trị đơn hàng dịch vụ — không phát sinh thu phí thật trong bản Demo.'
              : 'Transparent 2.5% simulated service fee preview — real billing stays disabled in demo mode.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="number"
              min={100}
              step={500}
              value={calcOrderUsd}
              onChange={(e) => setCalcOrderUsd(Math.max(0, Number(e.target.value) || 0))}
              className="w-28 px-2.5 py-1.5 font-mono-num border border-slate-300 rounded-lg bg-white"
            />
          </label>
          <span className="font-mono-num font-bold text-[#1D4ED8]">
            {isVi ? 'Phí mô phỏng:' : 'Est. Fee:'} {formatMoney(serviceFeeUsd, currency)} ({commissionPct}%)
          </span>
        </div>
      </div>
    </section>
  );
}
