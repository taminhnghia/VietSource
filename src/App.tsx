import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, BookOpen, Command, Globe, PackageCheck, ShoppingBag } from 'lucide-react';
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
import { CompareDrawer } from './components/CompareDrawer';
import { RetailCartDrawer } from './components/RetailCartDrawer';
import { SampleHubDrawer } from './components/SampleHubDrawer';
import { GlobalSearchBar } from './components/GlobalSearchBar';
import { MatchNotificationBell } from './components/MatchNotificationBell';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PageSkeleton } from './components/PageSkeleton';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { QuickViewModal } from './components/QuickViewModal';
import { ProformaInvoiceModal } from './components/ProformaInvoiceModal';
import { TradeUtilitiesDrawer } from './components/TradeUtilitiesDrawer';
import type { WikiActionTarget } from './components/WikiGuideView';
import { APP_RELEASE_CANDIDATE, APP_RELEASE_DATE, APP_VERSION } from './lib/appVersion';
import { APP_ENV_INFO, getEnvironmentBadgeLabel } from './lib/env';
import { isProductionFirebase } from './lib/firebase';
import { parseInitialRoute, syncRouteToUrl } from './lib/urlRouter';
import { useSourcingBoard } from './hooks/useSourcingBoard';
import { syncDynamicSeo } from './lib/seoManager';

// True Route & Modal Code-Splitting (Lazy Loading) for Instant First Paint
const RetailMallView = lazy(() =>
  import('./components/RetailMallView').then((m) => ({ default: m.RetailMallView })),
);
const SuppliersDirectoryView = lazy(() =>
  import('./components/SuppliersDirectoryView').then((m) => ({ default: m.SuppliersDirectoryView })),
);
const RfqMarketplaceView = lazy(() =>
  import('./components/RfqMarketplaceView').then((m) => ({ default: m.RfqMarketplaceView })),
);
const WorkspaceConsole = lazy(() =>
  import('./components/WorkspaceConsole').then((m) => ({ default: m.WorkspaceConsole })),
);
const WikiGuideView = lazy(() =>
  import('./components/WikiGuideView').then((m) => ({ default: m.WikiGuideView })),
);
const ProductDetailModal = lazy(() =>
  import('./components/ProductDetailModal').then((m) => ({ default: m.ProductDetailModal })),
);
const BrandKitModal = lazy(() =>
  import('./components/BrandKitModal').then((m) => ({ default: m.BrandKitModal })),
);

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
  const [activePage, setActivePage] = useState<ActivePage>(() => parseInitialRoute().page || 'b2b');
  const [lang, setLang] = useState<LangCode>(() => parseInitialRoute().lang || 'vi');
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    const initialLang = parseInitialRoute().lang || 'vi';
    return LANG_DEFAULT_CURRENCY[initialLang];
  });

  const isVi = lang === 'vi';

  const handleLanguageChange = (nextLang: LangCode) => {
    setLang(nextLang);
    setCurrency(LANG_DEFAULT_CURRENCY[nextLang]);
  };

  // Public Catalog State
  const [suppliers, setSuppliers] = useState<SupplierStorefront[]>(isProductionFirebase ? [] : DEMO_SUPPLIERS);
  const [products, setProducts] = useState<ProductListing[]>(isProductionFirebase ? [] : DEMO_PRODUCTS);
  const [rfqs, setRfqs] = useState<RfqRequest[]>(isProductionFirebase ? [] : DEMO_RFQS);
  const [groupBuys, setGroupBuys] = useState<GroupBuyPool[]>(isProductionFirebase ? [] : DEMO_GROUP_BUYS);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>(
    () => parseInitialRoute().category || 'all',
  );
  const [oemOnly, setOemOnly] = useState(false);

  // Selected Product PDP / Supplier Storefront / Comparison / Retail Bag
  const initialRoute = parseInitialRoute();
  const [selectedProduct, setSelectedProduct] = useState<ProductListing | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(initialRoute.supplierId || null);
  const [suppliersSubTab, setSuppliersSubTab] = useState<'directory' | 'collections' | 'services' | 'buying_office' | 'onboarding' | 'factory_matrix' | 'export_docs' | 'oem_studio' | 'container_3d' | 'compliance' | 'expo' | 'vessels' | 'lcl' | 'passport' | 'watchlist'>('directory');
  const [retailSubTab, setRetailSubTab] = useState<'direct' | 'group_buy' | 'dropship' | 'bonded'>('direct');
  const [rfqSubView, setRfqSubView] = useState<'rfq' | 'ai_sourcing' | 'auction' | 'hs_radar' | 'market_pulse' | 'landed_cost' | 'factoring' | 'blanket_po' | 'multimodal'>('rfq');
  const [focusRfqId, setFocusRfqId] = useState<string | null>(initialRoute.rfqId || null);
  const [compareItems, setCompareItems] = useState<ProductListing[]>([]);
  const [retailCart, setRetailCart] = useState<RetailCartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [sampleBasket, setSampleBasket] = useState<SampleBasketItem[]>([]);
  const [sampleHubOpen, setSampleHubOpen] = useState(false);
  const [utilitiesOpen, setUtilitiesOpen] = useState(false);
  const [utilitiesTab, setUtilitiesTab] = useState<'converter' | 'board'>('converter');
  const {
    sourcingBoard,
    addItem: addBoardItem,
    updateItem: handleUpdateBoardItem,
    removeItem: handleRemoveBoardItem,
    clearBoard: handleClearBoard,
  } = useSourcingBoard();
  const [brandKitOpen, setBrandKitOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductListing | null>(null);
  const [proformaTarget, setProformaTarget] = useState<{
    supplier: SupplierStorefront;
    product?: ProductListing | null;
    initialTab?: 'pi' | 'catalog';
  } | null>(null);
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

  // Restore deep-linked product modal if ?product=<id> is in URL on initial load
  useEffect(() => {
    const init = parseInitialRoute();
    if (init.productId && products.length > 0 && !selectedProduct) {
      const found = products.find((p) => p.id === init.productId);
      if (found) setSelectedProduct(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products]);

  // Keep shareable URL query parameters & dynamic SEO metadata in sync
  useEffect(() => {
    syncRouteToUrl({
      page: activePage,
      lang,
      category: selectedCategory,
      supplierId: selectedSupplierId,
      productId: selectedProduct?.id || null,
      rfqId: focusRfqId,
    });
    const activeSupplier = selectedSupplierId
      ? suppliers.find((s) => s.id === selectedSupplierId) || null
      : null;
    syncDynamicSeo({
      page: activePage,
      lang,
      product: selectedProduct,
      supplier: activeSupplier,
    });
  }, [activePage, lang, selectedCategory, selectedSupplierId, selectedProduct, focusRfqId, suppliers]);

  // Global Ctrl+K / Cmd+K Spotlight Command Palette shortcut
  useEffect(() => {
    const onGlobalShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalShortcut, true);
    return () => window.removeEventListener('keydown', onGlobalShortcut, true);
  }, []);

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
      if (prev.length >= 4) {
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

  const handleAddToSourcingBoard = (
    product: ProductListing,
    qty?: number,
    targetUsd?: number,
    note?: string,
  ) => {
    addBoardItem(product, qty, targetUsd, note);
    setUtilitiesTab('board');
    setUtilitiesOpen(true);
  };

  const handleOrderCreated = async (msg: string) => {
    setBannerMessage(msg);
    await refreshAll();
    setActivePage('workspace');
  };

  const handleJumpFromWiki = (target: WikiActionTarget) => {
    if (target === 'b2b') {
      setActivePage('b2b');
    } else if (target === 'retail') {
      setRetailSubTab('direct');
      setActivePage('retail');
    } else if (target === 'bonded') {
      setRetailSubTab('bonded');
      setActivePage('retail');
    } else if (target === 'suppliers') {
      setSelectedSupplierId(null);
      setSuppliersSubTab('directory');
      setActivePage('suppliers');
    } else if (target === 'oem_studio') {
      setSelectedSupplierId(null);
      setSuppliersSubTab('oem_studio');
      setActivePage('suppliers');
    } else if (target === 'container_3d') {
      setSelectedSupplierId(null);
      setSuppliersSubTab('container_3d');
      setActivePage('suppliers');
    } else if (target === 'compliance') {
      setSelectedSupplierId(null);
      setSuppliersSubTab('compliance');
      setActivePage('suppliers');
    } else if (target === 'lcl') {
      setSelectedSupplierId(null);
      setSuppliersSubTab('lcl');
      setActivePage('suppliers');
    } else if (target === 'passport') {
      setSelectedSupplierId(null);
      setSuppliersSubTab('passport');
      setActivePage('suppliers');
    } else if (target === 'rfq') {
      setRfqSubView('rfq');
      setActivePage('rfq');
    } else if (target === 'auction') {
      setRfqSubView('auction');
      setActivePage('rfq');
    } else if (target === 'hs_radar') {
      setRfqSubView('hs_radar');
      setActivePage('rfq');
    } else if (target === 'factoring') {
      setRfqSubView('factoring');
      setActivePage('rfq');
    } else if (target === 'blanket_po') {
      setRfqSubView('blanket_po');
      setActivePage('rfq');
    } else if (target === 'multimodal') {
      setRfqSubView('multimodal');
      setActivePage('rfq');
    } else if (target === 'workspace') {
      setActivePage('workspace');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalBagCount = retailCart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div
      className="min-h-screen flex flex-col text-[#0F294A]"
      data-app-ready="true"
      data-active-page={activePage}
      data-active-lang={lang}
      data-auth-ready={String(authReady)}
    >
      <Header activePage={activePage} onNavigate={setActivePage} lang={lang} t={t} />

      {/* Compact Utility & Global Search Bar */}
      <div className="bg-white border-b border-slate-200/80">
        <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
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

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2 w-full lg:w-auto min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 max-w-full px-2 py-1 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="inline-flex items-center gap-1 text-xs text-slate-600 min-w-0">
                <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  aria-label={isVi ? 'Ngôn ngữ' : 'Language'}
                  value={lang}
                  onChange={(e) => handleLanguageChange(e.target.value as LangCode)}
                  className="bg-transparent font-medium text-slate-800 focus:outline-none cursor-pointer text-xs max-w-[92px] sm:max-w-none"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <span aria-hidden="true" className="text-slate-300">|</span>

              <select
                aria-label={isVi ? 'Tiền tệ' : 'Currency'}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="bg-transparent text-xs font-mono-num font-semibold text-[#1D4ED8] focus:outline-none cursor-pointer max-w-[82px] sm:max-w-none"
              >
                {CURRENCY_LIST.map((code) => (
                  <option key={code} value={code}>
                    {CURRENCY_RATES[code].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0F294A] bg-[#F8FBFF] border border-[#DCE7F7] rounded-lg hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap"
                title={isVi ? 'Mở Bảng Lệnh Nhanh (Ctrl + K)' : 'Open Quick Command Palette (Ctrl + K)'}
              >
                <Command className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span className="hidden xl:inline">{isVi ? 'Lệnh nhanh' : 'Cmd'}</span>
                <kbd className="text-[10px] font-mono-num text-[#1D4ED8] bg-white px-1 rounded border border-[#BFDBFE]">
                  ⌘K
                </kbd>
              </button>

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
                onClick={() => {
                  setActivePage('wiki');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  activePage === 'wiki'
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-xs'
                    : 'text-[#0F294A] bg-white border-slate-200 hover:border-[#93C5FD] hover:text-[#1D4ED8]'
                }`}
              >
                <BookOpen className={`w-3.5 h-3.5 ${activePage === 'wiki' ? 'text-sky-200' : 'text-[#1D4ED8]'}`} />
                <span className="hidden sm:inline">{isVi ? 'Wiki' : 'Wiki'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setUtilitiesTab('converter');
                  setUtilitiesOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#0F294A] bg-white border border-slate-200 rounded-lg hover:border-[#93C5FD] hover:text-[#1D4ED8] transition-colors whitespace-nowrap"
                title={isVi ? 'Quy đổi đơn vị XNK & Bảng Tuyển chọn nguồn hàng' : 'Trade Unit Converter & Sourcing Board'}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#0284C7]" />
                <span className="hidden sm:inline">{isVi ? 'Tiện ích' : 'Tools'}</span>
                {sourcingBoard.length > 0 && (
                  <span className="text-[11px] font-mono-num text-[#1D4ED8]">({sourcingBoard.length})</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSampleHubOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] transition-colors whitespace-nowrap"
              >
                <PackageCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span className="hidden sm:inline">{isVi ? 'Mẫu' : 'Samples'}</span>
                <span>({sampleBasket.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1E3A5F] transition-colors whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-sky-300" />
                <span className="hidden sm:inline">{isVi ? 'Giỏ lẻ' : 'Bag'}</span>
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

      <main
        key={activePage}
        className="flex-1 min-w-0 max-w-[1360px] w-full mx-auto px-3.5 sm:px-6 py-5 sm:py-8 pb-24 md:pb-20 vs-view-enter"
      >
        <Suspense fallback={<PageSkeleton />}>
          {activePage === 'b2b' && (
            <B2BMarketplaceView
              products={products}
              suppliers={suppliers}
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
              onQuickView={(p) => setQuickViewProduct(p)}
              onAddToSampleBasket={handleAddToSampleBasket}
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
              onOpenContainer3d={() => {
                setSelectedSupplierId(null);
                setSuppliersSubTab('container_3d');
                setActivePage('suppliers');
              }}
              onOpenCompliance={() => {
                setSelectedSupplierId(null);
                setSuppliersSubTab('compliance');
                setActivePage('suppliers');
              }}
              onOpenBlanketPo={() => {
                setRfqSubView('blanket_po');
                setActivePage('rfq');
              }}
              onOpenFreight={() => {
                setRfqSubView('multimodal');
                setActivePage('rfq');
              }}
              onOpenMarketPulse={() => {
                setRfqSubView('market_pulse');
                setActivePage('rfq');
              }}
              onOpenLandedCost={() => {
                setRfqSubView('landed_cost');
                setActivePage('rfq');
              }}
              onOpenExportDocs={() => {
                setSelectedSupplierId(null);
                setSuppliersSubTab('export_docs');
                setActivePage('suppliers');
              }}
              onOpenFactoryMatrix={() => {
                setSelectedSupplierId(null);
                setSuppliersSubTab('factory_matrix');
                setActivePage('suppliers');
              }}
              onSaveToSourcingBoard={(p) => handleAddToSourcingBoard(p)}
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
              onAddToSampleBasket={handleAddToSampleBasket}
              onOpenProformaInvoice={(supplier, product, initialTab) =>
                setProformaTarget({ supplier, product, initialTab })
              }
              onOpenRfq={() => setActivePage('rfq')}
              onOpenFreight={() => {
                setRfqSubView('multimodal');
                setActivePage('rfq');
              }}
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
              onAddToSourcingBoard={handleAddToSourcingBoard}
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

          {activePage === 'wiki' && (
            <WikiGuideView lang={lang} onJumpToFeature={handleJumpFromWiki} />
          )}
        </Suspense>
      </main>

      <footer className="bg-white/95 backdrop-blur-xs border-t border-slate-200 mt-auto pb-16 md:pb-0">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_ASSETS.logo}
              alt="VietSource Global"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-contain border border-slate-200/90 bg-white p-0.5 shadow-[0_1px_4px_rgba(15,41,74,0.06)] shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[#0F294A]">
                  Viet<span className="text-[#1D4ED8]">Source</span> Global
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-semibold font-mono-num text-[#0F294A]">
                  {isVi ? `Phiên bản ${APP_VERSION} · ${APP_RELEASE_CANDIDATE}` : `${APP_VERSION} · ${APP_RELEASE_CANDIDATE}`}
                </span>
                {APP_ENV_INFO.flags.showDemoWatermark && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-800">
                    {getEnvironmentBadgeLabel(isVi)}
                  </span>
                )}
                <span className="text-[11px] text-slate-400 font-mono-num">
                  · {APP_RELEASE_DATE}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                {isVi
                  ? 'Sàn xuất khẩu bán sỉ & kênh mua lẻ VietExpress Việt Nam · Hiệp định EVFTA / CPTPP'
                  : 'Vietnam Export B2B Marketplace & VietExpress Retail · EVFTA / CPTPP Trade Hub'}
              </p>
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
              onClick={() => {
                setActivePage('wiki');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-semibold text-[#0284C7] hover:text-[#1D4ED8]"
            >
              {isVi ? 'Wiki Hướng dẫn' : 'User Guide Wiki'}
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

      <Suspense fallback={null}>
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
      </Suspense>

      <CompareDrawer
        items={compareItems}
        lang={lang}
        currency={currency}
        onRemove={(id) => setCompareItems((prev) => prev.filter((p) => p.id !== id))}
        onClear={() => setCompareItems([])}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onAddToSampleBasket={handleAddToSampleBasket}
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

      <CommandPaletteModal
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        lang={lang}
        currency={currency}
        onChangeCurrency={setCurrency}
        products={products}
        suppliers={suppliers}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onSelectSupplier={(supplierId) => {
          setSuppliersSubTab('directory');
          setSelectedSupplierId(supplierId);
          setActivePage('suppliers');
        }}
        onJumpTarget={(target) => {
          if (target === 'wiki') {
            setActivePage('wiki');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            handleJumpFromWiki(target);
          }
        }}
      />

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          lang={lang}
          currency={currency}
          onChangeCurrency={setCurrency}
          onClose={() => setQuickViewProduct(null)}
          onOpenFullDetail={(p) => setSelectedProduct(p)}
          onAddToSampleBasket={handleAddToSampleBasket}
          onViewSupplier={(supplierId) => {
            setSuppliersSubTab('directory');
            setSelectedSupplierId(supplierId);
            setActivePage('suppliers');
          }}
          onOpenProformaInvoice={(p) => {
            const sup = suppliers.find((s) => s.id === p.supplierId) || suppliers[0];
            if (sup) setProformaTarget({ supplier: sup, product: p, initialTab: 'pi' });
          }}
        />
      )}

      {proformaTarget && (
        <ProformaInvoiceModal
          supplier={proformaTarget.supplier}
          products={products.filter((p) => p.supplierId === proformaTarget.supplier.id)}
          initialProduct={proformaTarget.product}
          initialTab={proformaTarget.initialTab || 'pi'}
          lang={lang}
          currency={currency}
          onClose={() => setProformaTarget(null)}
        />
      )}

      <TradeUtilitiesDrawer
        open={utilitiesOpen}
        initialTab={utilitiesTab}
        lang={lang}
        currency={currency}
        boardItems={sourcingBoard}
        onClose={() => setUtilitiesOpen(false)}
        onUpdateBoardItem={handleUpdateBoardItem}
        onRemoveBoardItem={handleRemoveBoardItem}
        onClearBoard={handleClearBoard}
      />

      <OfflineIndicator lang={lang} />

      <Suspense fallback={null}>
        {brandKitOpen && (
          <BrandKitModal lang={lang} onClose={() => setBrandKitOpen(false)} />
        )}
      </Suspense>
    </div>
  );
}
