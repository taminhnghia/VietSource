import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarRange,
  FileSpreadsheet,
  FolderOpen,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import {
  CurrencyCode,
  EscrowOrder,
  LangCode,
  ProductListing,
  SupplierStorefront,
  TradeInquiry,
} from '../types';
import { DEMO_PRODUCTS, DEMO_SUPPLIERS } from '../data/seedCatalog';
import {
  SupplierCapacityBoardTool,
  SupplierListingGraderTool,
  SupplierPriceTemplatesTool,
} from './SupplierPricingCapacityTools';
import {
  SupplierCampaignsTool,
  SupplierLookbookTool,
} from './SupplierMarketingDocsTools';
import {
  SupplierCrmTool,
  SupplierInsightsExportTool,
  SupplierMediaFaqTool,
} from './SupplierCrmInsightsTools';

type ProToolTab =
  | 'pricing'
  | 'capacity'
  | 'lookbook'
  | 'grader'
  | 'campaigns'
  | 'crm'
  | 'media_faq'
  | 'insights';

interface SupplierProSuiteProps {
  mySuppliers: SupplierStorefront[];
  myProducts: ProductListing[];
  allSuppliers?: SupplierStorefront[];
  allProducts?: ProductListing[];
  orders: EscrowOrder[];
  inquiries: TradeInquiry[];
  lang: LangCode;
  currency: CurrencyCode;
}

const TOOL_TABS: { id: ProToolTab; vi: string; en: string; icon: typeof Tag }[] = [
  { id: 'pricing', vi: 'Mẫu Báo giá & Giá sỉ', en: 'Quote & Bulk Price', icon: FileSpreadsheet },
  { id: 'capacity', vi: 'Công suất & Tồn kho', en: 'Capacity & Stock', icon: CalendarRange },
  { id: 'lookbook', vi: 'Catalog / Lookbook PDF', en: 'Lookbook PDF', icon: BookOpen },
  { id: 'grader', vi: 'Chấm điểm SP & SEO', en: 'Listing Grader', icon: Award },
  { id: 'campaigns', vi: 'Ưu đãi & Combo Mẫu', en: 'Campaigns', icon: Tag },
  { id: 'crm', vi: 'CRM Khách hàng', en: 'Mini CRM', icon: Users },
  { id: 'media_faq', vi: 'Kho Media & FAQ', en: 'Media & FAQ', icon: FolderOpen },
  { id: 'insights', vi: 'Hiệu suất & Xuất CSV', en: 'Insights & CSV', icon: BarChart3 },
];

export function SupplierProSuite({
  mySuppliers,
  myProducts,
  allSuppliers = [],
  allProducts = [],
  orders,
  inquiries,
  lang,
  currency,
}: SupplierProSuiteProps) {
  const isVi = lang === 'vi';
  const [activeTab, setActiveTab] = useState<ProToolTab>('pricing');

  const supplierPool = useMemo(() => {
    if (mySuppliers.length > 0) return mySuppliers;
    if (allSuppliers.length > 0) return allSuppliers;
    return DEMO_SUPPLIERS;
  }, [mySuppliers, allSuppliers]);

  const productPool = useMemo(() => {
    if (myProducts.length > 0) return myProducts;
    if (allProducts.length > 0) return allProducts;
    return DEMO_PRODUCTS;
  }, [myProducts, allProducts]);

  const [selectedSupId, setSelectedSupId] = useState<string>(supplierPool[0]?.id || '');
  const activeSupplier = useMemo(
    () => supplierPool.find((s) => s.id === selectedSupId) || supplierPool[0],
    [supplierPool, selectedSupId],
  );

  const activeProducts = useMemo(() => {
    const owned = productPool.filter((p) => p.supplierId === activeSupplier?.id);
    if (owned.length > 0) return owned;
    return DEMO_PRODUCTS.filter((p) => p.supplierId === activeSupplier?.id);
  }, [productPool, activeSupplier]);

  const activeOrders = useMemo(
    () => orders.filter((o) => o.supplierId === activeSupplier?.id),
    [orders, activeSupplier],
  );
  const activeInquiries = useMemo(
    () => inquiries.filter((i) => i.supplierId === activeSupplier?.id),
    [inquiries, activeSupplier],
  );

  if (!activeSupplier) return null;

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            {isVi ? 'Bộ 8 Công cụ Vận hành & Tăng trưởng Gian hàng' : '8-in-1 Supplier Operations & Growth Suite'}
          </div>
          <h2 className="text-base sm:text-xl font-bold text-[#0F294A]">
            {isVi
              ? 'Báo giá · Công suất · Catalog PDF · SEO · Ưu đãi · CRM · Media/FAQ · Báo cáo'
              : 'Pricing · Capacity · Lookbook PDF · SEO · Campaigns · CRM · Media/FAQ · Insights'}
          </h2>
          {mySuppliers.length === 0 && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 inline-block mt-1">
              {isVi
                ? 'Đang mở chế độ dùng thử trên gian hàng mẫu — hãy mở gian hàng riêng ở khung trên để quản lý dữ liệu chính thức.'
                : 'Previewing on a verified factory storefront — launch your own storefront above to manage live records.'}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs shrink-0 print:hidden">
          <span className="text-slate-500 font-medium whitespace-nowrap">
            {isVi ? 'Gian hàng:' : 'Store:'}
          </span>
          <select
            value={activeSupplier.id}
            onChange={(e) => setSelectedSupId(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-[#0F294A] max-w-[260px]"
          >
            {supplierPool.slice(0, 50).map((s) => (
              <option key={s.id} value={s.id}>
                {s.companyName} ({s.province})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 8-Tool Tab Switcher */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto text-xs print:hidden">
        {TOOL_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                active ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{isVi ? tab.vi : tab.en}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tool View */}
      <div>
        {activeTab === 'pricing' && (
          <SupplierPriceTemplatesTool
            supplier={activeSupplier}
            products={activeProducts}
            lang={lang}
            currency={currency}
          />
        )}
        {activeTab === 'capacity' && (
          <SupplierCapacityBoardTool
            supplier={activeSupplier}
            products={activeProducts}
            lang={lang}
          />
        )}
        {activeTab === 'lookbook' && (
          <SupplierLookbookTool
            supplier={activeSupplier}
            products={activeProducts}
            lang={lang}
            currency={currency}
          />
        )}
        {activeTab === 'grader' && (
          <SupplierListingGraderTool
            supplier={activeSupplier}
            products={activeProducts}
            lang={lang}
          />
        )}
        {activeTab === 'campaigns' && (
          <SupplierCampaignsTool supplier={activeSupplier} lang={lang} />
        )}
        {activeTab === 'crm' && (
          <SupplierCrmTool
            supplier={activeSupplier}
            inquiries={activeInquiries}
            orders={activeOrders}
            lang={lang}
          />
        )}
        {activeTab === 'media_faq' && (
          <SupplierMediaFaqTool
            supplier={activeSupplier}
            products={activeProducts}
            lang={lang}
          />
        )}
        {activeTab === 'insights' && (
          <SupplierInsightsExportTool
            supplier={activeSupplier}
            products={activeProducts}
            orders={activeOrders}
            inquiries={activeInquiries}
            lang={lang}
            currency={currency}
          />
        )}
      </div>
    </section>
  );
}
