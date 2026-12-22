import { useEffect, useMemo, useState } from 'react';
import { Calculator, CalendarCheck2, Layers, Plus, Store } from 'lucide-react';
import type { CurrencyCode, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  advanceServiceOrderStage,
  canTransitionServiceStage,
  createServiceListing,
  createServiceOrder,
  fetchMyServiceOrders,
  fetchPublicServiceListings,
  SERVICE_ORDER_STAGES,
  ServiceOrderRecord,
  ServiceOrderStage,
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
  { key: 'cargo_insurance', vi: '17. Bảo hiểm hàng hóa (Sandbox)', en: '17. Cargo Insurance (Sandbox)' },
  { key: 'cbam_eudr_audit', vi: '18. Tư vấn CBAM / EUDR / ESG', en: '18. CBAM / EUDR / ESG Audit' },
  { key: 'trade_show_booth', vi: '19. Triển lãm & gian hàng B2B', en: '19. Trade Show & Booth Support' },
] as const;

const DEMO_SERVICE_LISTINGS: TradeServiceListing[] = [
  {
    id: 'demo_svc_1',
    ownerUid: 'demo_provider_01',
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
    ownerUid: 'demo_provider_02',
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
    ownerUid: 'demo_provider_03',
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
  const [viewMode, setViewMode] = useState<'catalog' | 'inbox'>('catalog');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [liveListings, setLiveListings] = useState<TradeServiceListing[]>([]);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrderRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [attachOrderCode, setAttachOrderCode] = useState('VS-2026-001');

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
    if (user) {
      fetchMyServiceOrders(user.uid).then(setServiceOrders).catch(() => undefined);
    }
  }, [user?.uid]);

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

  const handleRequestServiceOrder = async (svc: TradeServiceListing) => {
    const scheduledDate = new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10);
    if (!user) {
      const localOrder: ServiceOrderRecord = {
        id: `local_so_${Date.now()}`,
        serviceId: svc.id,
        serviceTitle: svc.title,
        attachedOrderCode: attachOrderCode,
        buyerUid: 'demo',
        providerOwnerUid: svc.ownerUid,
        providerName: svc.providerName,
        stage: 'requested',
        scheduledDate,
        estimatedFeeUsd: svc.priceUsd,
        financialMode: 'sandbox_disabled',
        deliverableNote: '',
      };
      setServiceOrders((prev) => [localOrder, ...prev]);
      setViewMode('inbox');
      setNotice(
        isVi
          ? `Đã tạo yêu cầu dịch vụ gắn vào đơn ${attachOrderCode} (Sandbox 9 giai đoạn).`
          : `Service request attached to order ${attachOrderCode} (9-stage Sandbox).`,
      );
      return;
    }
    try {
      await createServiceOrder({
        serviceId: svc.id,
        serviceTitle: svc.title,
        attachedOrderCode: attachOrderCode,
        buyerUid: user.uid,
        providerOwnerUid: svc.ownerUid,
        providerName: svc.providerName,
        scheduledDate,
        estimatedFeeUsd: svc.priceUsd,
      });
      setServiceOrders(await fetchMyServiceOrders(user.uid));
      setViewMode('inbox');
      setNotice(isVi ? 'Đã tạo đơn dịch vụ bền vững trên Firestore (Sandbox).' : 'Created service order in Firestore (Sandbox).');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to create service order.');
    }
  };

  const handleAdvanceOrder = async (order: ServiceOrderRecord, nextStage: ServiceOrderStage) => {
    if (!canTransitionServiceStage(order.stage, nextStage)) return;
    if (!user || order.id.startsWith('local_')) {
      setServiceOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, stage: nextStage } : o)));
      return;
    }
    try {
      await advanceServiceOrderStage(order.id, nextStage);
      setServiceOrders(await fetchMyServiceOrders(user.uid));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Stage transition failed.');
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
                {isVi
                  ? 'Chợ & Điều phối Dịch vụ XNK (19 nhóm · 8 mô hình)'
                  : 'Trade Services OS (19 Categories · 8 Models)'}
              </h2>
              <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
            </div>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Hỗ trợ 19 nhóm dịch vụ, 8 mô hình tính phí và quy trình thực thi 9 giai đoạn gắn trực tiếp nhiều nhà cung cấp dịch vụ vào mã đơn hàng. Khóa thu phí thật.'
                : '19 categories, 8 pricing models, and a 9-stage execution workflow attaching multiple service providers to an order. Live billing disabled.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'catalog' ? 'inbox' : 'catalog')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F294A] bg-slate-100 rounded-xl hover:bg-slate-200"
            >
              <CalendarCheck2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {viewMode === 'catalog'
                ? isVi
                  ? `Hộp thư điều phối (${serviceOrders.length})`
                  : `Execution Inbox (${serviceOrders.length})`
                : isVi
                  ? 'Quay lại danh mục'
                  : 'Back to Catalog'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white vs-btn-royal rounded-xl"
            >
              <Plus className="w-3.5 h-3.5" />
              {isVi ? 'Đăng dịch vụ mới' : 'List a Service'}
            </button>
          </div>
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
                <option value="recurring">{isVi ? 'Định kỳ (Recurring)' : 'Recurring'}</option>
                <option value="bundle">{isVi ? 'Gói kết hợp (Bundle)' : 'Bundle'}</option>
                <option value="hourly">{isVi ? 'Theo giờ (Hourly)' : 'Hourly'}</option>
                <option value="retainer">{isVi ? 'Phí giữ chỗ tháng (Retainer)' : 'Retainer'}</option>
                <option value="milestone">{isVi ? 'Theo mốc bàn giao (Milestone)' : 'Milestone'}</option>
                <option value="commission">{isVi ? 'Theo hoa hồng (Commission)' : 'Commission'}</option>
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

        {viewMode === 'catalog' ? (
          <>
            <div className="flex flex-wrap gap-2 items-center pt-2 border-t border-slate-100">
              <select
                aria-label={isVi ? 'Lọc nhóm dịch vụ' : 'Filter service category'}
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white min-w-[240px]"
              >
                <option value="all">{isVi ? 'Tất cả 19 nhóm dịch vụ xuất khẩu' : 'All 19 Export Service Categories'}</option>
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {isVi ? c.vi : c.en}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={attachOrderCode}
                onChange={(e) => setAttachOrderCode(e.target.value)}
                placeholder={isVi ? 'Gắn mã đơn hàng...' : 'Attach order code...'}
                className="px-3 py-2 text-xs font-mono-num border border-slate-300 rounded-lg bg-slate-50 w-40"
              />
              <span className="text-[11px] text-slate-500">
                {filtered.length} {isVi ? 'gói dịch vụ khả dụng' : 'listings'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {filtered.map((svc) => (
                <div key={svc.id} className="border border-slate-200 rounded-xl p-4 space-y-2 flex flex-col">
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
                  <p className="text-xs text-slate-600 flex-1">{svc.summary}</p>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 truncate">{svc.providerName}</span>
                    <span className="font-mono-num font-bold text-[#1D4ED8] shrink-0">
                      {svc.pricingModel === 'rfq'
                        ? isVi ? 'Báo giá RFQ' : 'RFQ Quote'
                        : formatMoney(svc.priceUsd, currency)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRequestServiceOrder(svc)}
                    className="w-full py-1.5 text-[11px] font-semibold text-[#1D4ED8] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                  >
                    {isVi ? `Gắn vào đơn ${attachOrderCode}` : `Attach to ${attachOrderCode}`}
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            {serviceOrders.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                {isVi
                  ? 'Chưa có yêu cầu dịch vụ nào. Chọn một gói dịch vụ để bắt đầu quy trình 9 giai đoạn.'
                  : 'No service orders yet. Attach a listing from the catalog to start the 9-stage workflow.'}
              </div>
            ) : (
              serviceOrders.map((so) => {
                const stageMeta = SERVICE_ORDER_STAGES.find((s) => s.key === so.stage);
                const nextOptions = SERVICE_ORDER_STAGES.filter((s) =>
                  canTransitionServiceStage(so.stage, s.key) && s.key !== so.stage,
                );
                return (
                  <div key={so.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-[#0F294A]">{so.serviceTitle}</span>
                        <span className="ml-2 font-mono-num text-[11px] text-[#1D4ED8]">
                          [{so.attachedOrderCode}]
                        </span>
                      </div>
                      <span className="font-semibold text-emerald-700">
                        {isVi ? stageMeta?.vi : stageMeta?.en}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span>
                        {so.providerName} · {so.scheduledDate} · {formatMoney(so.estimatedFeeUsd, currency)} (Sandbox)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {nextOptions.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => handleAdvanceOrder(so, opt.key)}
                            className={`px-2 py-1 rounded border font-semibold ${
                              opt.key === 'cancelled'
                                ? 'bg-rose-50 border-rose-200 text-rose-700'
                                : 'bg-white border-slate-300 text-[#0F294A] hover:border-[#1D4ED8]'
                            }`}
                          >
                            → {isVi ? opt.vi : opt.en}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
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
