import { useCallback, useEffect, useState } from 'react';
import { Globe, PackageCheck, ShoppingBag } from 'lucide-react';
import {
  ActivePage,
  CurrencyCode,
  DropshipListing,
  EscrowOrder,
  FactoryTour,
  GroupBuyPool,
  LangCode,
  ProductCategory,
  ProductListing,
  QcInspection,
  RetailCartItem,
  RfqRequest,
  SampleBasketItem,
  SupplierStorefront,
  SupplierWatchlistItem,
  TradeCreditLine,
  TradeInquiry,
  UserProfile,
} from './types';
import { CURRENCY_RATES, LANG_DEFAULT_CURRENCY, TRANSLATIONS } from './i18n/translations';
import { BRAND_ASSETS, DEMO_PRODUCTS, DEMO_RFQS, DEMO_SUPPLIERS } from './data/seedCatalog';
import { useAuth } from './context/AuthContext';
import {
  DEMO_GROUP_BUYS,
  fetchPublicCatalog,
  fetchWorkspaceData,
} from './services/tradeService';
import { Header } from './components/Header';
import { B2BMarketplaceView } from './components/B2BMarketplaceView';
import { RetailMallView } from './components/RetailMallView';
import { SuppliersDirectoryView } from './components/SuppliersDirectoryView';
import { RfqMarketplaceView } from './components/RfqMarketplaceView';
import { WorkspaceConsole } from './components/WorkspaceConsole';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CompareDrawer } from './components/CompareDrawer';
import { RetailCartDrawer } from './components/RetailCartDrawer';
import { SampleHubDrawer } from './components/SampleHubDrawer';
import { GlobalSearchBar } from './components/GlobalSearchBar';
import { MatchNotificationBell } from './components/MatchNotificationBell';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { BrandKitModal } from './components/BrandKitModal';

const LANGUAGES: { code: LangCode; label: string }[] = [
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
];

const CURRENCY_LIST: CurrencyCode[] = ['VND', 'USD', 'CNY', 'JPY', 'KRW', 'EUR'];

export default function App() {
  const { user, authReady, isAdmin } = useAuth();
  const [activePage, setActivePage] = useState<ActivePage>('b2b');
  const [lang, setLang] = useState<LangCode>('vi');
  const [currency, setCurrency] = useState<CurrencyCode>('VND');

  const isVi = lang === 'vi';

  const handleLanguageChange = (nextLang: LangCode) => {
    setLang(nextLang);
    setCurrency(LANG_DEFAULT_CURRENCY[nextLang]);
  };

  // Public Catalog State
  const [suppliers, setSuppliers] = useState<SupplierStorefront[]>(DEMO_SUPPLIERS);
  const [products, setProducts] = useState<ProductListing[]>(DEMO_PRODUCTS);
  const [rfqs, setRfqs] = useState<RfqRequest[]>(DEMO_RFQS);
  const [groupBuys, setGroupBuys] = useState<GroupBuyPool[]>(DEMO_GROUP_BUYS);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [oemOnly, setOemOnly] = useState(false);

  // Selected Product PDP / Supplier Storefront / Comparison / Retail Bag
  const [selectedProduct, setSelectedProduct] = useState<ProductListing | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [suppliersSubTab, setSuppliersSubTab] = useState<'directory' | 'oem_studio' | 'expo' | 'vessels' | 'lcl' | 'passport' | 'watchlist'>('directory');
  const [retailSubTab, setRetailSubTab] = useState<'direct' | 'group_buy' | 'dropship' | 'bonded'>('direct');
  const [rfqSubView, setRfqSubView] = useState<'rfq' | 'auction' | 'hs_radar' | 'factoring'>('rfq');
  const [focusRfqId, setFocusRfqId] = useState<string | null>(null);
  const [compareItems, setCompareItems] = useState<ProductListing[]>([]);
  const [retailCart, setRetailCart] = useState<RetailCartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [sampleBasket, setSampleBasket] = useState<SampleBasketItem[]>([]);
  const [sampleHubOpen, setSampleHubOpen] = useState(false);
  const [brandKitOpen, setBrandKitOpen] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Authenticated Workspace State
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [myBuyerOrders, setMyBuyerOrders] = useState<EscrowOrder[]>([]);
  const [mySupplierOrders, setMySupplierOrders] = useState<EscrowOrder[]>([]);
  const [allOrders, setAllOrders] = useState<EscrowOrder[]>([]);
  const [mySuppliers, setMySuppliers] = useState<SupplierStorefront[]>([]);
  const [allSuppliers, setAllSuppliers] = useState<SupplierStorefront[]>([]);
  const [myProducts, setMyProducts] = useState<ProductListing[]>([]);
  const [allProducts, setAllProducts] = useState<ProductListing[]>([]);
  const [myRfqs, setMyRfqs] = useState<RfqRequest[]>([]);
  const [myBuyerInquiries, setMyBuyerInquiries] = useState<TradeInquiry[]>([]);
  const [mySupplierInquiries, setMySupplierInquiries] = useState<TradeInquiry[]>([]);
  const [myBuyerTours, setMyBuyerTours] = useState<FactoryTour[]>([]);
  const [mySupplierTours, setMySupplierTours] = useState<FactoryTour[]>([]);
  const [myBuyerQc, setMyBuyerQc] = useState<QcInspection[]>([]);
  const [mySupplierQc, setMySupplierQc] = useState<QcInspection[]>([]);
  const [allQc, setAllQc] = useState<QcInspection[]>([]);
  const [myDropshipListings, setMyDropshipListings] = useState<DropshipListing[]>([]);
  const [myCreditLine, setMyCreditLine] = useState<TradeCreditLine | null>(null);
  const [allCreditLines, setAllCreditLines] = useState<TradeCreditLine[]>([]);
  const [myWatchlist, setMyWatchlist] = useState<SupplierWatchlistItem[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  const t = TRANSLATIONS[lang];

  const loadPublic = useCallback(async () => {
    const data = await fetchPublicCatalog();
    setSuppliers(data.suppliers);
    setProducts(data.products);
    setRfqs(data.rfqs);
    setGroupBuys(data.groupBuys);
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!authReady || !user) return;
    setWorkspaceLoading(true);
    try {
      const ws = await fetchWorkspaceData(user.uid, isAdmin);
      setMyBuyerOrders(ws.myBuyerOrders);
      setMySupplierOrders(ws.mySupplierOrders);
      setAllOrders(ws.allOrders);
      setMySuppliers(ws.mySuppliers);
      setAllSuppliers(ws.allSuppliers);
      setMyProducts(ws.myProducts);
      setAllProducts(ws.allProducts);
      setMyRfqs(ws.myRfqs);
      setMyBuyerInquiries(ws.myBuyerInquiries);
      setMySupplierInquiries(ws.mySupplierInquiries);
      setMyBuyerTours(ws.myBuyerTours);
      setMySupplierTours(ws.mySupplierTours);
      setMyBuyerQc(ws.myBuyerQc);
      setMySupplierQc(ws.mySupplierQc);
      setAllQc(ws.allQc);
      setMyDropshipListings(ws.myDropshipListings);
      setMyCreditLine(ws.myCreditLine);
      setAllCreditLines(ws.allCreditLines);
      setMyWatchlist(ws.myWatchlist);
      setAllUsers(ws.allUsers);
    } catch (err) {
      console.error('Workspace load error:', err);
    } finally {
      setWorkspaceLoading(false);
    }
  }, [authReady, user, isAdmin]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadPublic(), loadWorkspace()]);
  }, [loadPublic, loadWorkspace]);

  useEffect(() => {
    loadPublic();
  }, [loadPublic]);

  useEffect(() => {
    if (authReady && user) {
      loadWorkspace();
    } else if (authReady && !user) {
      setMyBuyerOrders([]);
      setMySupplierOrders([]);
      setAllOrders([]);
      setMySuppliers([]);
      setAllSuppliers([]);
      setMyProducts([]);
      setAllProducts([]);
      setMyRfqs([]);
      setMyBuyerInquiries([]);
      setMySupplierInquiries([]);
      setMyBuyerTours([]);
      setMySupplierTours([]);
      setMyBuyerQc([]);
      setMySupplierQc([]);
      setAllQc([]);
      setMyDropshipListings([]);
      setMyCreditLine(null);
      setAllCreditLines([]);
      setMyWatchlist([]);
      setAllUsers([]);
    }
  }, [authReady, user, isAdmin, loadWorkspace]);

  const handleToggleCompare = (product: ProductListing) => {
    setCompareItems((prev) => {
      if (prev.some((p) => p.id === product.id)) {
        return prev.filter((p) => p.id !== product.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), product];
      }
      return [...prev, product];
    });
  };

  const handleAddToRetailCart = (product: ProductListing, qty: number) => {
    setRetailCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + qty } : i,
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    setCartOpen(true);
  };

  const handleUpdateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setRetailCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setRetailCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i)),
    );
  };

  const handleAddToSampleBasket = (product: ProductListing) => {
    setSampleBasket((prev) => {
      if (prev.some((i) => i.product.id === product.id)) {
        return prev;
      }
      return [...prev, { product, courier: 'DHL Express', airFreightUsd: 24 }];
    });
    setSampleHubOpen(true);
  };

  const handleUpdateSampleCourier = (
    productId: string,
    courier: SampleBasketItem['courier'],
    airFreightUsd: number,
  ) => {
    setSampleBasket((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, courier, airFreightUsd } : i,
      ),
    );
  };

  const handleOrderCreated = async (msg: string) => {
    setBannerMessage(msg);
    await refreshAll();
    setActivePage('workspace');
  };

  const totalBagCount = retailCart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F294A]">
      <Header activePage={activePage} onNavigate={setActivePage} lang={lang} t={t} />

      {/* Compact Utility & Global Search Bar */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 py-2.5 sm:py-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
          <GlobalSearchBar
            query={searchQuery}
            onQueryChange={setSearchQuery}
            placeholder={t.searchPlaceholder}
            lang={lang}
            currency={currency}
            products={products}
            suppliers={suppliers}
            rfqs={rfqs}
            groupBuys={groupBuys}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onSelectSupplier={(supplierId) => {
              setSuppliersSubTab('directory');
              setSelectedSupplierId(supplierId);
              setActivePage('suppliers');
            }}
            onOpenRfqWithQuery={(q) => {
              setSearchQuery(q);
              setActivePage('rfq');
            }}
            onOpenGroupBuy={() => {
              setRetailSubTab('group_buy');
              setActivePage('retail');
            }}
            onOpenVessels={() => {
              setSelectedSupplierId(null);
              setSuppliersSubTab('vessels');
              setActivePage('suppliers');
            }}
            onOpenExpo={() => {
              setSelectedSupplierId(null);
              setSuppliersSubTab('expo');
              setActivePage('suppliers');
            }}
          />

          <div className="flex items-center justify-between md:justify-end gap-2 sm:gap-3 overflow-x-auto">
            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-1 text-xs text-slate-600">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <select
                  aria-label={isVi ? 'Ngôn ngữ' : 'Language'}
                  value={lang}
                  onChange={(e) => handleLanguageChange(e.target.value as LangCode)}
                  className="bg-transparent font-medium text-slate-800 focus:outline-none cursor-pointer text-xs"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <span aria-hidden="true" className="text-slate-300">/</span>

              <select
                aria-label={isVi ? 'Tiền tệ' : 'Currency'}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="bg-transparent text-xs font-mono-num font-semibold text-slate-800 focus:outline-none cursor-pointer"
              >
                {CURRENCY_LIST.map((code) => (
                  <option key={code} value={code}>
                    {CURRENCY_RATES[code].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <PWAInstallButton lang={lang} />

              <MatchNotificationBell
                lang={lang}
                currency={currency}
                onJumpToRfq={(rfqId) => {
                  setFocusRfqId(rfqId);
                  setActivePage('rfq');
                }}
              />

              <button
                type="button"
                onClick={() => setSampleHubOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] transition-colors whitespace-nowrap"
              >
                <PackageCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span className="hidden sm:inline">{isVi ? 'Khay mẫu' : 'Samples'}</span>
                <span>({sampleBasket.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1E3A5F] transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-sky-300" />
                <span className="hidden sm:inline">{isVi ? 'Giỏ lẻ' : 'VietExpress'}</span>
                <span>({totalBagCount})</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {bannerMessage && (
        <div className="bg-emerald-50 border-b border-emerald-200">
          <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs font-medium text-emerald-900">
            <span>{bannerMessage}</span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="text-emerald-700 hover:text-emerald-950 font-semibold whitespace-nowrap"
            >
              {isVi ? 'Đóng' : 'Dismiss'}
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-3.5 sm:px-6 py-5 sm:py-8 pb-24 md:pb-20">
        {activePage === 'b2b' && (
          <B2BMarketplaceView
            products={products}
            lang={lang}
            currency={currency}
            t={t}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            oemOnly={oemOnly}
            onToggleOem={() => setOemOnly((v) => !v)}
            compareIds={compareItems.map((c) => c.id)}
            onToggleCompare={handleToggleCompare}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onOpenRfq={() => setActivePage('rfq')}
            onOpenWorkspace={() => setActivePage('workspace')}
            onViewSupplier={(supplierId) => {
              setSelectedSupplierId(supplierId);
              setActivePage('suppliers');
            }}
            onOpenLcl={() => {
              setSelectedSupplierId(null);
              setSuppliersSubTab('lcl');
              setActivePage('suppliers');
            }}
            onOpenPassport={() => {
              setSelectedSupplierId(null);
              setSuppliersSubTab('passport');
              setActivePage('suppliers');
            }}
            onOpenBonded={() => {
              setRetailSubTab('bonded');
              setActivePage('retail');
            }}
            onOpenOemStudio={() => {
              setSelectedSupplierId(null);
              setSuppliersSubTab('oem_studio');
              setActivePage('suppliers');
            }}
            onOpenHsRadar={() => {
              setRfqSubView('hs_radar');
              setActivePage('rfq');
            }}
            onOpenFactoring={() => {
              setRfqSubView('factoring');
              setActivePage('rfq');
            }}
          />
        )}

        {activePage === 'retail' && (
          <RetailMallView
            products={products}
            groupBuys={groupBuys}
            myDropshipListings={myDropshipListings}
            mySuppliers={mySuppliers}
            lang={lang}
            currency={currency}
            t={t}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onAddToCart={handleAddToRetailCart}
            onSwitchToWholesale={(p) => setSelectedProduct(p)}
            onViewSupplier={(supplierId) => {
              setSuppliersSubTab('directory');
              setSelectedSupplierId(supplierId);
              setActivePage('suppliers');
            }}
            onOpenCart={() => setCartOpen(true)}
            onRefreshAll={refreshAll}
            onOrderCreated={handleOrderCreated}
            cartCount={totalBagCount}
            requestedSubTab={retailSubTab}
          />
        )}

        {activePage === 'suppliers' && (
          <SuppliersDirectoryView
            suppliers={suppliers}
            products={products}
            mySuppliers={mySuppliers}
            orders={allOrders.length > 0 ? allOrders : myBuyerOrders}
            inspections={allQc.length > 0 ? allQc : myBuyerQc}
            myWatchlist={myWatchlist}
            selectedSupplierId={selectedSupplierId}
            onSelectSupplier={setSelectedSupplierId}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onAddToRetailCart={handleAddToRetailCart}
            onOpenRfq={() => setActivePage('rfq')}
            onRefreshAll={refreshAll}
            lang={lang}
            currency={currency}
            t={t}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            requestedSubTab={suppliersSubTab}
          />
        )}

        {activePage === 'rfq' && (
          <RfqMarketplaceView
            rfqs={rfqs}
            suppliers={suppliers}
            products={products}
            mySuppliers={mySuppliers}
            orders={allOrders.length > 0 ? allOrders : [...mySupplierOrders, ...myBuyerOrders]}
            lang={lang}
            currency={currency}
            t={t}
            searchQuery={searchQuery}
            focusRfqId={focusRfqId}
            requestedSubView={rfqSubView}
            onClearFocusRfq={() => setFocusRfqId(null)}
            onRefreshCatalog={refreshAll}
            onOrderCreated={handleOrderCreated}
          />
        )}

        {activePage === 'workspace' && (
          <WorkspaceConsole
            lang={lang}
            currency={currency}
            t={t}
            workspaceLoading={workspaceLoading}
            myBuyerOrders={myBuyerOrders}
            mySupplierOrders={mySupplierOrders}
            allOrders={allOrders}
            mySuppliers={mySuppliers}
            allSuppliers={allSuppliers}
            myProducts={myProducts}
            allProducts={allProducts}
            myRfqs={myRfqs}
            myBuyerInquiries={myBuyerInquiries}
            mySupplierInquiries={mySupplierInquiries}
            myBuyerTours={myBuyerTours}
            mySupplierTours={mySupplierTours}
            myBuyerQc={myBuyerQc}
            mySupplierQc={mySupplierQc}
            allQc={allQc}
            allUsers={allUsers}
            myCreditLine={myCreditLine}
            allCreditLines={allCreditLines}
            myWatchlist={myWatchlist}
            onOpenSampleHub={() => setSampleHubOpen(true)}
            sampleBasketCount={sampleBasket.length}
            onRefreshAll={refreshAll}
          />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-auto pb-16 md:pb-0">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_ASSETS.logo}
              alt="VietSource Global"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-contain border border-slate-200/90 bg-white p-0.5 shadow-[0_1px_4px_rgba(15,41,74,0.06)] shrink-0"
            />
            <div>
              <span className="text-sm font-bold text-[#0F294A]">
                Viet<span className="text-[#1D4ED8]">Source</span> Global
              </span>{' '}
              ·{' '}
              {isVi
                ? 'Sàn xuất khẩu bán sỉ & kênh mua lẻ VietExpress Việt Nam · Hiệp định EVFTA / CPTPP'
                : 'Vietnam Export B2B Marketplace & VietExpress Retail · EVFTA / CPTPP Trade Hub'}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <button type="button" onClick={() => setActivePage('b2b')} className="hover:text-[#1D4ED8]">
              {t.navB2B}
            </button>
            <button type="button" onClick={() => setActivePage('retail')} className="hover:text-[#1D4ED8]">
              {t.navRetail}
            </button>
            <button type="button" onClick={() => setActivePage('suppliers')} className="hover:text-[#1D4ED8]">
              {t.navSuppliers}
            </button>
            <button type="button" onClick={() => setActivePage('rfq')} className="hover:text-[#1D4ED8]">
              {t.navRfq}
            </button>
            <button
              type="button"
              onClick={() => setBrandKitOpen(true)}
              className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
            >
              {isVi ? 'Bộ nhận diện (Logo · Avatar · Thumbnail)' : 'Brand Kit (Logo · Avatar)'}
            </button>
          </div>
        </div>
      </footer>

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          lang={lang}
          currency={currency}
          t={t}
          myBuyerOrders={myBuyerOrders}
          myCreditLine={myCreditLine}
          onClose={() => setSelectedProduct(null)}
          onOpenRetail={() => setActivePage('retail')}
          onOpenWorkspace={() => {
            setSelectedProduct(null);
            setActivePage('workspace');
          }}
          onAddToRetailCart={handleAddToRetailCart}
          onAddToSampleBasket={(p) => {
            setSelectedProduct(null);
            handleAddToSampleBasket(p);
          }}
          onOrderCreated={handleOrderCreated}
          onViewSupplier={(supplierId) => {
            setSelectedSupplierId(supplierId);
            setActivePage('suppliers');
          }}
        />
      )}

      <CompareDrawer
        items={compareItems}
        lang={lang}
        currency={currency}
        onRemove={(id) => setCompareItems((prev) => prev.filter((p) => p.id !== id))}
        onClear={() => setCompareItems([])}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      <RetailCartDrawer
        open={cartOpen}
        items={retailCart}
        lang={lang}
        currency={currency}
        t={t}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemove={(id) => setRetailCart((prev) => prev.filter((i) => i.product.id !== id))}
        onClear={() => setRetailCart([])}
        onOrderSuccess={handleOrderCreated}
      />

      <SampleHubDrawer
        open={sampleHubOpen}
        items={sampleBasket}
        lang={lang}
        currency={currency}
        onClose={() => setSampleHubOpen(false)}
        onUpdateCourier={handleUpdateSampleCourier}
        onRemove={(id) => setSampleBasket((prev) => prev.filter((i) => i.product.id !== id))}
        onClear={() => setSampleBasket([])}
        onOrderSuccess={handleOrderCreated}
      />

      <OfflineIndicator lang={lang} />

      {brandKitOpen && (
        <BrandKitModal lang={lang} onClose={() => setBrandKitOpen(false)} />
      )}
    </div>
  );
}
