import { lazy, Suspense, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Database,
  FileCheck2,
  FileText,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  PackageCheck,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  EscrowOrder,
  FactoryTour,
  LangCode,
  ProductCategory,
  ProductChannel,
  ProductListing,
  QcAgency,
  QcInspection,
  QcInspectionType,
  RfqRequest,
  StaffDepartmentRole,
  SupplierStaff,
  SupplierStatus,
  SupplierStorefront,
  SupplierTier,
  SupplierWatchlistItem,
  TradeCreditLine,
  TradeInquiry,
  UserProfile,
  UserRole,
} from '../types';
import { CATEGORY_LABELS, Dictionary, formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import { isProductionFirebase } from '../lib/firebase';
import {
  APP_EDITION_EN,
  APP_EDITION_VI,
  APP_RELEASE_DATE,
  APP_VERSION,
} from '../lib/appVersion';
import {
  addSupplierStaff,
  advanceEscrowOrder,
  applyTradeCreditLine,
  attachOrderTradeDoc,
  bookQcInspection,
  createProductListing,
  deleteProductListing,
  fetchSupplierStaff,
  moderateSupplierAsAdmin,
  registerSupplierStorefront,
  removeSupplierStaff,
  reviewTradeCreditAsAdmin,
  seedCatalogAsAdmin,
  updateFactoryTour,
  updateProductStatus,
  updateQcInspectionResult,
  updateSupplierByOwner,
  updateSupplierStaff,
  updateUserRoleAsAdmin,
} from '../services/tradeService';
import { OrderProductionTimeline } from './OrderProductionTimeline';
import { DEMO_PRODUCTS, DEMO_RFQS, DEMO_SUPPLIERS } from '../data/seedCatalog';

const ProformaInvoiceModal = lazy(() =>
  import('./ProformaInvoiceModal').then((m) => ({ default: m.ProformaInvoiceModal })),
);
const ExportDocsVaultModal = lazy(() =>
  import('./ExportDocsVaultModal').then((m) => ({ default: m.ExportDocsVaultModal })),
);
const TradeChatDrawer = lazy(() =>
  import('./TradeChatDrawer').then((m) => ({ default: m.TradeChatDrawer })),
);
const ExportAnalyticsPanel = lazy(() =>
  import('./ExportAnalyticsPanel').then((m) => ({ default: m.ExportAnalyticsPanel })),
);
const QuickStorefrontStudio = lazy(() =>
  import('./QuickStorefrontStudio').then((m) => ({ default: m.QuickStorefrontStudio })),
);
const SupplierProSuite = lazy(() =>
  import('./SupplierProSuite').then((m) => ({ default: m.SupplierProSuite })),
);
const SmartTradeRoom = lazy(() =>
  import('./SmartTradeRoom').then((m) => ({ default: m.SmartTradeRoom })),
);
const GrowthMonetizationPanel = lazy(() =>
  import('./GrowthMonetizationPanel').then((m) => ({ default: m.GrowthMonetizationPanel })),
);
const MarketPilotCenter = lazy(() =>
  import('./MarketPilotCenter').then((m) => ({ default: m.MarketPilotCenter })),
);

interface WorkspaceConsoleProps {
  lang: LangCode;
  currency: CurrencyCode;
  t: Dictionary;
  workspaceLoading: boolean;
  myBuyerOrders: EscrowOrder[];
  mySupplierOrders: EscrowOrder[];
  allOrders: EscrowOrder[];
  mySuppliers: SupplierStorefront[];
  allSuppliers: SupplierStorefront[];
  myProducts: ProductListing[];
  allProducts: ProductListing[];
  myRfqs: RfqRequest[];
  myBuyerInquiries: TradeInquiry[];
  mySupplierInquiries: TradeInquiry[];
  myBuyerTours: FactoryTour[];
  mySupplierTours: FactoryTour[];
  myBuyerQc: QcInspection[];
  mySupplierQc: QcInspection[];
  allQc: QcInspection[];
  allUsers: UserProfile[];
  myCreditLine: TradeCreditLine | null;
  allCreditLines: TradeCreditLine[];
  myWatchlist: SupplierWatchlistItem[];
  onOpenSampleHub?: () => void;
  sampleBasketCount?: number;
  onRefreshAll: () => Promise<void>;
}

type ConsoleTab = 'buyer' | 'supplier' | 'admin';

const CATEGORIES: ProductCategory[] = [
  'agri_coffee',
  'wood_furniture',
  'garment_textile',
  'cnc_electronics',
  'ceramics_craft',
  'packaging_logistics',
];

const QC_AGENCIES: QcAgency[] = [
  'SGS Việt Nam',
  'Intertek Việt Nam',
  'TÜV Rheinland',
  'Bureau Veritas',
  'Vinacontrol',
];

const TRADE_DOC_PRESETS_VI = [
  'C/O Form EUR.1 (Ưu đãi thuế EU)',
  'C/O Form CPTPP / Form D',
  'Vận đơn gốc đường biển (B/L)',
  'Giấy chứng nhận kiểm dịch thực vật',
  'Chứng thư bảo hiểm hàng hải 110%',
  'Bảng kê đóng gói & Hóa đơn thương mại',
];

const TRADE_DOC_PRESETS_EN = [
  'C/O Form EUR.1 (EU Preferential)',
  'C/O Form CPTPP / Form D',
  'Original Ocean Bill of Lading (B/L)',
  'Phytosanitary / Health Certificate',
  'Marine Cargo Insurance 110%',
  'Commercial Invoice & Packing List',
];

export function WorkspaceConsole({
  lang,
  currency,
  t,
  workspaceLoading,
  myBuyerOrders,
  mySupplierOrders,
  allOrders,
  mySuppliers,
  allSuppliers,
  myProducts,
  allProducts,
  myRfqs,
  myBuyerInquiries,
  mySupplierInquiries,
  myBuyerTours,
  mySupplierTours,
  myBuyerQc,
  mySupplierQc,
  allQc,
  allUsers,
  myCreditLine,
  allCreditLines,
  myWatchlist,
  onOpenSampleHub,
  sampleBasketCount = 0,
  onRefreshAll,
}: WorkspaceConsoleProps) {
  const { user, profile, isAdmin, signInWithGoogle, signOut, updateOwnProfile } = useAuth();
  const isVi = lang === 'vi';
  const [activeTab, setActiveTab] = useState<ConsoleTab>(isAdmin ? 'admin' : 'buyer');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  // Active Proforma Invoice Modal, Export Docs Vault, Live Trade Chat Drawer, Pre-Shipment QC Booking Modal
  const [invoiceOrder, setInvoiceOrder] = useState<EscrowOrder | null>(null);
  const [exportDocsOrder, setExportDocsOrder] = useState<EscrowOrder | null>(null);
  const [activeChatInquiry, setActiveChatInquiry] = useState<TradeInquiry | null>(null);
  const [qcBookingOrder, setQcBookingOrder] = useState<EscrowOrder | null>(null);
  const [qcAgency, setQcAgency] = useState<QcAgency>('SGS Việt Nam');
  const [qcType, setQcType] = useState<QcInspectionType>('psi_aql_25');
  const [qcDate, setQcDate] = useState('2026-12-24');

  // QC Report completion inputs (Supplier / Admin)
  const [qcRefInputs, setQcRefInputs] = useState<Record<string, string>>({});
  const [qcSummaryInputs, setQcSummaryInputs] = useState<Record<string, string>>({});

  // Export Trade Docs attachment selection per supplier order
  const [docSelectInputs, setDocSelectInputs] = useState<Record<string, string>>({});

  // Profile Form
  const [profName, setProfName] = useState(profile?.displayName || '');
  const [profCompany, setProfCompany] = useState(profile?.companyName || '');
  const [profCountry, setProfCountry] = useState(profile?.country || 'Việt Nam');
  const [profPhone, setProfPhone] = useState(profile?.phone || '');

  // Tracking, Dispute, Tour Meeting Code inputs
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});
  const [disputeInputs, setDisputeInputs] = useState<Record<string, string>>({});
  const [tourRoomInputs, setTourRoomInputs] = useState<Record<string, string>>({});

  // Register Supplier Form
  const [showNewSupplier, setShowNewSupplier] = useState(false);
  const [supName, setSupName] = useState('');
  const [supProvince, setSupProvince] = useState('Bình Dương');
  const [supZone, setSupZone] = useState('KCN VSIP Bình Dương');
  const [supCategory, setSupCategory] = useState<ProductCategory>('agri_coffee');
  const [supPorts, setSupPorts] = useState('Cảng Cát Lái (TP.HCM), Hải Phòng');
  const [supCerts, setSupCerts] = useState('ISO 9001, HACCP');
  const [supOem, setSupOem] = useState(true);
  const [supRetail, setSupRetail] = useState(true);
  const [supYear, setSupYear] = useState(2018);
  const [supDesc, setSupDesc] = useState('');

  // Company Sub-Account Staff RBAC
  const [staffSupplierId, setStaffSupplierId] = useState('');
  const [staffList, setStaffList] = useState<SupplierStaff[]>([]);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffDepartmentRole>('sales_export');

  // New Product Form
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [prodSupplierId, setProdSupplierId] = useState('');
  const [prodTitle, setProdTitle] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('agri_coffee');
  const [prodChannel, setProdChannel] = useState<ProductChannel>('both');
  const [prodMoq, setProdMoq] = useState(100);
  const [prodUnit, setProdUnit] = useState('kg');
  const [prodTier1, setProdTier1] = useState(12);
  const [prodTier2Qty, setProdTier2Qty] = useState(500);
  const [prodTier2, setProdTier2] = useState(10);
  const [prodTier3Qty, setProdTier3Qty] = useState(2000);
  const [prodTier3, setProdTier3] = useState(8.5);
  const [prodRetail, setProdRetail] = useState(22);
  const [prodStock, setProdStock] = useState(5000);
  const [prodLead, setProdLead] = useState(14);
  const [prodPort, setProdPort] = useState('Cảng Cát Lái (TP.HCM)');
  const [prodHs, setProdHs] = useState('0901.21.00');
  const [prodSpecs, setProdSpecs] = useState('');

  // Buyer Trade Credit Limit (Net-30 / Net-60) Application State
  const [showCreditForm, setShowCreditForm] = useState(false);
  const [creditCompany, setCreditCompany] = useState(profile?.companyName || '');
  const [creditTaxId, setCreditTaxId] = useState('');
  const [creditCountry, setCreditCountry] = useState(profile?.country || 'Việt Nam');
  const [creditAnnualImport, setCreditAnnualImport] = useState('$250k – $1M');
  const [creditRequestedUsd, setCreditRequestedUsd] = useState(50000);
  const [creditTermDays, setCreditTermDays] = useState<30 | 60>(30);

  // Admin Trade Credit Approval Inputs
  const [adminCreditLimits, setAdminCreditLimits] = useState<Record<string, number>>({});
  const [adminCreditTerms, setAdminCreditTerms] = useState<Record<string, 30 | 60>>({});
  const [adminCreditNotes, setAdminCreditNotes] = useState<Record<string, string>>({});

  const staffRoles: { value: StaffDepartmentRole; label: string }[] = isVi
    ? [
        { value: 'sales_export', label: 'Kinh doanh xuất khẩu (Báo giá & Đàm phán)' },
        { value: 'finance_escrow', label: 'Kế toán & Đối soát Kho Ký Quỹ' },
        { value: 'warehouse_ops', label: 'Kho vận & Xuất vận đơn cảng biển' },
        { value: 'store_manager', label: 'Quản lý chung Gian hàng Nhà máy' },
      ]
    : [
        { value: 'sales_export', label: 'Export Sales (RFQ & Live Chat)' },
        { value: 'finance_escrow', label: 'Finance & Escrow Reconciliation' },
        { value: 'warehouse_ops', label: 'Warehouse & Bill of Lading Ops' },
        { value: 'store_manager', label: 'Storefront General Manager' },
      ];

  const orderStatusMeta = (status: EscrowOrder['status']) => {
    const map: Record<EscrowOrder['status'], { vi: string; en: string; colorClass: string }> = {
      pending_deposit: { vi: 'Chờ nạp tiền ký quỹ', en: 'Awaiting Escrow Deposit', colorClass: 'text-amber-700' },
      escrow_funded: { vi: 'Đã nạp vào Kho Ký Quỹ', en: 'Escrow Funded', colorClass: 'text-emerald-700' },
      in_production: { vi: 'Nhà máy đang sản xuất', en: 'In Factory Production', colorClass: 'text-blue-700' },
      shipped: { vi: 'Đã xuất cảng / Đang vận chuyển', en: 'Shipped (In Transit)', colorClass: 'text-indigo-700' },
      completed: { vi: 'Hoàn tất · Đã giải ngân', en: 'Completed · Funds Released', colorClass: 'text-emerald-800' },
      disputed: { vi: 'Tạm giữ xử lý khiếu nại', en: 'Dispute Hold (Admin Review)', colorClass: 'text-red-700' },
      refunded: { vi: 'Đã hoàn tiền cho người mua', en: 'Refunded to Buyer', colorClass: 'text-slate-600' },
    };
    return { label: isVi ? map[status].vi : map[status].en, colorClass: map[status].colorClass };
  };

  const qcTypeLabel = (type: QcInspectionType) => {
    if (type === 'psi_aql_25') return isVi ? 'Kiểm định thành phẩm trước xuất (AQL 2.5)' : 'Pre-Shipment Inspection (AQL 2.5)';
    if (type === 'loading_supervision') return isVi ? 'Giám sát đóng container tại xưởng' : 'Container Loading Supervision';
    return isVi ? 'Kiểm tra giữa chuyền sản xuất' : 'During Production Check';
  };

  const qcStatusLabel = (status: QcInspection['status']) => {
    if (status === 'passed') return isVi ? 'Đạt chuẩn xuất khẩu' : 'QC Passed';
    if (status === 'action_required') return isVi ? 'Cần khắc phục lại' : 'Action Required';
    return isVi ? 'Đã đặt lịch kiểm định' : 'Scheduled';
  };

  const activeStaffSupplierId = staffSupplierId || mySuppliers[0]?.id || '';

  useEffect(() => {
    if (!user || !activeStaffSupplierId) {
      setStaffList([]);
      return;
    }
    fetchSupplierStaff(activeStaffSupplierId, user.uid).then(setStaffList);
  }, [user, activeStaffSupplierId]);

  if (!user) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 max-w-xl mx-auto text-center space-y-5">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-900 flex items-center justify-center mx-auto">
          <Shield className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">
            {isVi
              ? 'Đăng nhập để mở Không gian Quản trị đa phân quyền'
              : 'Sign in to access Multi-Role Trade Console'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {isVi
              ? 'Quản lý đơn hàng ký quỹ 30/70 và L/C, đặt kiểm định chất lượng trước xuất, xuất hóa đơn hợp đồng PDF, đàm phán trực tiếp và phân quyền nhân sự công ty.'
              : 'Manage 30/70 Escrow & L/C orders, Pre-Shipment QC, Proforma Invoices, Live Trade Chat, Video Tours, Team RBAC, and Platform Admin CMS.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => signInWithGoogle()}
          className="px-6 py-3 text-sm font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] transition-colors"
        >
          {isVi ? 'Đăng nhập bằng Google' : `${t.signIn} with Google`}
        </button>
      </div>
    );
  }

  const runAction = async (fn: () => Promise<void>, successText: string) => {
    setBusy(true);
    setToast(null);
    try {
      await fn();
      setToast({ ok: true, text: successText });
      await onRefreshAll();
      if (activeStaffSupplierId) {
        const refreshedStaff = await fetchSupplierStaff(activeStaffSupplierId, user.uid);
        setStaffList(refreshedStaff);
      }
    } catch (err) {
      setToast({
        ok: false,
        text: err instanceof Error ? err.message : isVi ? 'Thao tác không thành công.' : 'Operation failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(async () => {
      await updateOwnProfile({
        displayName: profName || profile?.displayName || user.displayName || (isVi ? 'Thành viên' : 'Trade User'),
        companyName: profCompany,
        country: profCountry,
        phone: profPhone,
      });
    }, isVi ? 'Đã lưu thông tin tài khoản.' : 'Account profile updated.');
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(async () => {
      const created = await registerSupplierStorefront({
        companyName: supName,
        province: supProvince,
        industrialZone: supZone,
        mainCategory: supCategory,
        exportPorts: supPorts.split(',').map((s) => s.trim()).filter(Boolean),
        certifications: supCerts.split(',').map((s) => s.trim()).filter(Boolean),
        oemOdm: supOem,
        retailEnabled: supRetail,
        yearEstablished: supYear,
        employeeRange: '100–250 nhân sự',
        annualExportUsd: '$5M – $12M',
        description: supDesc,
        isAdminUser: isAdmin,
      });
      await updateOwnProfile({
        displayName: profile?.displayName || user.displayName || (isVi ? 'Quản trị Nhà máy' : 'Factory Admin'),
        companyName: created.companyName,
        country: 'Việt Nam',
        phone: profile?.phone || '',
        supplierId: created.id,
      });
      setSupName('');
      setSupDesc('');
      setShowNewSupplier(false);
    }, isVi ? 'Đã khởi tạo Gian hàng Nhà máy! Bạn có thể đăng sản phẩm và phân quyền nhân sự ngay.' : 'Factory storefront created!');
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSupplier =
      mySuppliers.find((s) => s.id === (prodSupplierId || mySuppliers[0]?.id)) || mySuppliers[0];
    if (!targetSupplier) return;
    await runAction(async () => {
      await createProductListing({
        supplier: targetSupplier,
        title: prodTitle,
        category: prodCategory,
        channel: prodChannel,
        moq: prodMoq,
        unit: prodUnit,
        tier1PriceUsd: prodTier1,
        tier2Qty: prodTier2Qty,
        tier2PriceUsd: prodTier2,
        tier3Qty: prodTier3Qty,
        tier3PriceUsd: prodTier3,
        retailPriceUsd: prodRetail,
        stockQty: prodStock,
        leadTimeDays: prodLead,
        fobPort: prodPort,
        hsCode: prodHs,
        oemAvailable: true,
        sampleAvailable: true,
        samplePriceUsd: Math.max(15, prodRetail),
        certifications: targetSupplier.certifications,
        specsSummary: prodSpecs,
      });
      setProdTitle('');
      setProdSpecs('');
      setShowNewProduct(false);
    }, isVi ? 'Đã đăng sản phẩm mới lên sàn!' : 'Product listing published!');
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStaffSupplierId) return;
    await runAction(async () => {
      await addSupplierStaff({
        supplierId: activeStaffSupplierId,
        staffName: newStaffName,
        staffEmail: newStaffEmail,
        departmentRole: newStaffRole,
      });
      setNewStaffName('');
      setNewStaffEmail('');
    }, isVi ? 'Đã thêm tài khoản nhân sự nội bộ công ty!' : 'Company staff sub-account added!');
  };

  const handleBookQc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qcBookingOrder) return;
    await runAction(async () => {
      await bookQcInspection({
        order: qcBookingOrder,
        buyerName: profile?.displayName || user.displayName || qcBookingOrder.buyerName,
        agency: qcAgency,
        inspectionType: qcType,
        scheduledDate: qcDate,
      });
      setQcBookingOrder(null);
    }, isVi ? `Đã đặt lịch kiểm định ${qcAgency} cho đơn ${qcBookingOrder.orderCode}!` : `Booked ${qcAgency} inspection for ${qcBookingOrder.orderCode}!`);
  };

  const handleApplyTradeCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(async () => {
      await applyTradeCreditLine({
        existingCredit: myCreditLine,
        buyerName: profile?.displayName || user.displayName || 'Doanh nghiệp mua hàng',
        companyName: creditCompany.trim() || profile?.companyName || user.displayName || 'Doanh nghiệp mua hàng',
        country: creditCountry.trim() || 'Việt Nam',
        taxId: creditTaxId.trim(),
        annualImportUsd: creditAnnualImport,
        requestedLimitUsd: Number(creditRequestedUsd) || 25000,
        termDays: creditTermDays,
      });
      setShowCreditForm(false);
    }, isVi ? 'Đã gửi hồ sơ xin cấp hạn mức công nợ trả chậm! Quản trị viên sẽ thẩm định sớm.' : 'Trade credit limit application submitted for review!');
  };

  const escrowHeldTotal = allOrders
    .filter((o) =>
      ['held_in_vault', 'partial_30_held', 'dispute_hold'].includes(o.escrowStatus),
    )
    .reduce((s, o) => s + o.totalUsd, 0);
  const totalGmv = allOrders.reduce((s, o) => s + o.totalUsd, 0);

  const docPresets = isVi ? TRADE_DOC_PRESETS_VI : TRADE_DOC_PRESETS_EN;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
      {/* Mobile Compact Role Switcher + Account Strip (< lg) */}
      <div className="lg:hidden bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="text-sm font-bold text-slate-900 truncate">
                {profile?.displayName || user.displayName}
              </div>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold font-mono-num text-[#0F294A] shrink-0">
                {APP_VERSION}
              </span>
            </div>
            <div className="text-[11px] font-semibold text-[#1D4ED8]">
              {isAdmin
                ? isVi
                  ? 'Quản trị viên Hệ thống Tổng'
                  : 'Super Admin CMS'
                : mySuppliers.length > 0
                  ? isVi
                    ? 'Quản trị Nhà máy + Người mua'
                    : 'Supplier Admin + Buyer'
                  : isVi
                    ? 'Tài khoản Người mua'
                    : 'Buyer Account'}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={workspaceLoading || busy}
              onClick={() => onRefreshAll()}
              aria-label={isVi ? 'Làm mới dữ liệu' : 'Sync data'}
              className="p-2 text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${workspaceLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => signOut()}
              aria-label={t.signOut}
              className="p-2 text-slate-600 bg-slate-100 rounded-lg hover:text-red-700"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className={`grid gap-1 p-1 bg-slate-100 rounded-lg ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <button
            type="button"
            onClick={() => setActiveTab('buyer')}
            className={`py-2 px-2 text-[11px] font-semibold rounded-md transition-colors truncate ${
              activeTab === 'buyer' ? 'bg-slate-900 text-white' : 'text-slate-700'
            }`}
          >
            {isVi ? `Người mua (${myBuyerOrders.length})` : `Buyer (${myBuyerOrders.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('supplier')}
            className={`py-2 px-2 text-[11px] font-semibold rounded-md transition-colors truncate ${
              activeTab === 'supplier' ? 'bg-slate-900 text-white' : 'text-slate-700'
            }`}
          >
            {isVi ? `Nhà máy (${mySuppliers.length})` : `Factory (${mySuppliers.length})`}
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`py-2 px-2 text-[11px] font-semibold rounded-md transition-colors truncate ${
                activeTab === 'admin' ? 'bg-[#C2410C] text-white' : 'text-slate-700'
              }`}
            >
              {isVi ? 'Hệ thống' : 'Admin'}
            </button>
          )}
        </div>
      </div>

      {/* Desktop Sidebar (>= lg) */}
      <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-6 sticky top-20">
        <div className="space-y-1 pb-4 border-b border-slate-200">
          <div className="text-sm font-bold text-slate-900 truncate">
            {profile?.displayName || user.displayName}
          </div>
          <div className="text-xs text-slate-500 truncate">{user.email}</div>
          <div className="pt-1 text-xs font-semibold text-[#C2410C]">
            {isAdmin
              ? isVi
                ? 'Quản trị viên Hệ thống Tổng'
                : 'Super Admin CMS'
              : mySuppliers.length > 0
                ? isVi
                  ? 'Quản trị Gian hàng + Người mua'
                  : 'Supplier Storefront Admin + Buyer'
                : isVi
                  ? 'Tài khoản Người mua toàn cầu'
                  : 'Global Buyer Account'}
          </div>
        </div>

        <nav className="space-y-1">
          <button
            type="button"
            onClick={() => setActiveTab('buyer')}
            className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === 'buyer' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              {t.roleBuyer}
            </span>
            <span className="font-mono-num">{myBuyerOrders.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('supplier')}
            className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === 'supplier' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              {t.roleSupplier}
            </span>
            <span className="font-mono-num">{mySuppliers.length}</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors ${
                activeTab === 'admin' ? 'bg-[#C2410C] text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Shield className="w-4 h-4" />
                {t.roleAdmin}
              </span>
              <span className="font-mono-num">{allSuppliers.length}</span>
            </button>
          )}
        </nav>

        <div className="pt-4 border-t border-slate-200 flex flex-col gap-2">
          <button
            type="button"
            disabled={workspaceLoading || busy}
            onClick={() => onRefreshAll()}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${workspaceLoading ? 'animate-spin' : ''}`} />
            {isVi ? 'Đồng bộ dữ liệu mới nhất' : 'Sync Live Data'}
          </button>
          <button
            type="button"
            onClick={() => signOut()}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.signOut}
          </button>
          <div className="mt-2 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="font-semibold text-[#0F294A]">
              {isVi ? 'Phiên bản ứng dụng' : 'App Version'}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-semibold font-mono-num text-[#0F294A]">
              {APP_VERSION}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between">
            <span>{isVi ? 'Cập nhật' : 'Release'}</span>
            <span className="font-mono-num">{APP_RELEASE_DATE}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 space-y-5 sm:space-y-6">
        {toast && (
          <div
            className={`p-3.5 sm:p-4 rounded-xl text-xs font-medium flex items-center gap-2 border ${
              toast.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast.text}</span>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 1: BUYER ACCOUNT (ESCROW + L/C + QC BOOKING + CHAT + TOURS)  */}
        {/* ================================================================ */}
        {activeTab === 'buyer' && (
          <div className="space-y-5 sm:space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="p-4 sm:p-5">
                <span className="text-[11px] sm:text-xs text-slate-500">
                  {isVi ? 'Đơn hàng ký quỹ' : 'My Escrow Orders'}
                </span>
                <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-num text-slate-900">
                  {myBuyerOrders.length}
                </div>
              </div>
              <div className="p-4 sm:p-5 border-l border-slate-200 sm:border-l-0">
                <span className="text-[11px] sm:text-xs text-slate-500">
                  {isVi ? 'Lịch kiểm định chất lượng' : 'Pre-Shipment QC'}
                </span>
                <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-num text-slate-900">
                  {myBuyerQc.length}
                </div>
              </div>
              <div className="p-4 sm:p-5">
                <span className="text-[11px] sm:text-xs text-slate-500">
                  {isVi ? 'Phòng đàm phán' : 'Live Trade Rooms'}
                </span>
                <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-num text-slate-900">
                  {myBuyerInquiries.length}
                </div>
              </div>
              <div className="p-4 sm:p-5 border-l border-slate-200 sm:border-l-0">
                <span className="text-[11px] sm:text-xs text-slate-500">
                  {isVi ? 'Yêu cầu báo giá & Thăm xưởng' : 'RFQs & Video Tours'}
                </span>
                <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-num text-slate-900">
                  {myRfqs.length + myBuyerTours.length}
                </div>
              </div>
            </div>

            {/* Trade Credit Limit (Net-30 / Net-60) & Sample Hub / Watchlist Strip */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
              {/* Net-30 / Net-60 Trade Credit Limit Card */}
              <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#C2410C]" />
                    <h2 className="text-sm font-bold text-slate-900">
                      {isVi
                        ? 'Hạn mức Công nợ Trả chậm (30 – 60 ngày)'
                        : 'Verified Buyer Trade Credit (Net-30 / Net-60)'}
                    </h2>
                  </div>
                  {myCreditLine && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded border ${
                        myCreditLine.status === 'approved'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : myCreditLine.status === 'pending'
                            ? 'bg-amber-50 border-amber-200 text-amber-800'
                            : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {myCreditLine.status === 'approved'
                        ? isVi
                          ? `Đã cấp · Trả chậm ${myCreditLine.termDays} ngày`
                          : `Approved · Net-${myCreditLine.termDays}`
                        : myCreditLine.status === 'pending'
                          ? isVi
                            ? 'Đang thẩm định hồ sơ'
                            : 'Under Review'
                          : isVi
                            ? 'Chưa đạt · Có thể nộp lại'
                            : 'Rejected · Can Reapply'}
                    </span>
                  )}
                </div>

                {myCreditLine && myCreditLine.status === 'approved' ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
                      <div>
                        <span className="text-slate-500 block">{isVi ? 'Hạn mức được cấp' : 'Approved Limit'}</span>
                        <span className="font-mono-num font-bold text-slate-900 text-sm">
                          {formatMoney(myCreditLine.approvedLimitUsd, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">{isVi ? 'Đang sử dụng' : 'Used'}</span>
                        <span className="font-mono-num font-bold text-amber-700 text-sm">
                          {formatMoney(myCreditLine.usedLimitUsd, currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">{isVi ? 'Khả dụng ngay' : 'Available'}</span>
                        <span className="font-mono-num font-bold text-emerald-700 text-sm">
                          {formatMoney(Math.max(0, myCreditLine.approvedLimitUsd - myCreditLine.usedLimitUsd), currency)}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            myCreditLine.approvedLimitUsd > 0
                              ? Math.round((myCreditLine.usedLimitUsd / myCreditLine.approvedLimitUsd) * 100)
                              : 0,
                          )}%`,
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {isVi
                        ? `Doanh nghiệp ${myCreditLine.companyName} có thể chọn phương thức "Trả chậm ${myCreditLine.termDays} ngày" trực tiếp khi đặt đơn sỉ mà không cần nạp cọc trước.`
                        : `${myCreditLine.companyName} can select Net-${myCreditLine.termDays} settlement directly at wholesale checkout without upfront cash deposit.`}
                    </p>
                  </div>
                ) : myCreditLine && myCreditLine.status === 'pending' ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
                    <div className="font-semibold">
                      {isVi
                        ? `Hồ sơ của ${myCreditLine.companyName} đang chờ thẩm định`
                        : `Application for ${myCreditLine.companyName} is under review`}
                    </div>
                    <div className="text-amber-800">
                      {isVi ? 'Đề xuất:' : 'Requested:'}{' '}
                      <span className="font-mono-num font-bold">
                        {formatMoney(myCreditLine.requestedLimitUsd, currency)}
                      </span>{' '}
                      · {isVi ? `Kỳ hạn ${myCreditLine.termDays} ngày` : `Net-${myCreditLine.termDays}`} ·{' '}
                      {isVi ? 'MST:' : 'Tax ID:'} <span className="font-mono-num">{myCreditLine.taxId}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myCreditLine?.status === 'rejected' && myCreditLine.reviewNotes && (
                      <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                        {isVi ? 'Lý do từ chối:' : 'Review note:'} {myCreditLine.reviewNotes}
                      </div>
                    )}
                    {!showCreditForm ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                        <p className="text-xs text-slate-600">
                          {isVi
                            ? 'Đăng ký hạn mức tín dụng thương mại 30–60 ngày (0% lãi suất trong kỳ hạn) để nhập hàng sỉ trước, thanh toán sau khi nhận vận đơn.'
                            : 'Apply for a verified Net-30 / Net-60 buyer credit line to place bulk factory orders now and pay after shipment.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowCreditForm(true)}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] whitespace-nowrap shrink-0"
                        >
                          {isVi ? 'Đăng ký hạn mức' : 'Apply for Credit'}
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleApplyTradeCredit} className="space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                          <label className="block">
                            <span className="font-medium text-slate-700 block mb-1">
                              {isVi ? 'Tên công ty nhập khẩu' : 'Buyer Company Name'}
                            </span>
                            <input
                              required
                              minLength={2}
                              value={creditCompany}
                              onChange={(e) => setCreditCompany(e.target.value)}
                              placeholder={isVi ? 'VD: Công ty TNHH Nhập khẩu Á Châu' : 'e.g. Pacific Retail Group LLC'}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                            />
                          </label>
                          <label className="block">
                            <span className="font-medium text-slate-700 block mb-1">
                              {isVi ? 'Mã số thuế / ĐKKD' : 'Tax ID / Registration No.'}
                            </span>
                            <input
                              required
                              minLength={4}
                              value={creditTaxId}
                              onChange={(e) => setCreditTaxId(e.target.value)}
                              placeholder="0314928172 / EIN-92-184"
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono-num"
                            />
                          </label>
                          <label className="block">
                            <span className="font-medium text-slate-700 block mb-1">
                              {isVi ? 'Hạn mức đề xuất (USD)' : 'Requested Limit (USD)'}
                            </span>
                            <input
                              type="number"
                              required
                              min={1000}
                              max={5000000}
                              step={1000}
                              value={creditRequestedUsd}
                              onChange={(e) => setCreditRequestedUsd(Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono-num"
                            />
                          </label>
                          <label className="block">
                            <span className="font-medium text-slate-700 block mb-1">
                              {isVi ? 'Kỳ hạn công nợ' : 'Payment Term'}
                            </span>
                            <select
                              value={creditTermDays}
                              onChange={(e) => setCreditTermDays(Number(e.target.value) as 30 | 60)}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                            >
                              <option value={30}>{isVi ? 'Trả chậm 30 ngày (Net-30)' : 'Net-30 Days'}</option>
                              <option value={60}>{isVi ? 'Trả chậm 60 ngày (Net-60)' : 'Net-60 Days'}</option>
                            </select>
                          </label>
                          <label className="block">
                            <span className="font-medium text-slate-700 block mb-1">
                              {isVi ? 'Quốc gia trụ sở' : 'Country'}
                            </span>
                            <input
                              required
                              value={creditCountry}
                              onChange={(e) => setCreditCountry(e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                            />
                          </label>
                          <label className="block">
                            <span className="font-medium text-slate-700 block mb-1">
                              {isVi ? 'Kim ngạch nhập hàng năm' : 'Annual Import Volume'}
                            </span>
                            <select
                              value={creditAnnualImport}
                              onChange={(e) => setCreditAnnualImport(e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                            >
                              <option value="$50k – $250k">$50k – $250k</option>
                              <option value="$250k – $1M">$250k – $1M</option>
                              <option value="$1M – $5M">$1M – $5M</option>
                              <option value="$5M+">$5M+</option>
                            </select>
                          </label>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowCreditForm(false)}
                            className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                          >
                            {isVi ? 'Hủy' : 'Cancel'}
                          </button>
                          <button
                            type="submit"
                            disabled={busy}
                            className="px-4 py-1.5 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
                          >
                            {isVi ? 'Nộp hồ sơ thẩm định' : 'Submit Credit Application'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </section>

              {/* Sample Hub & Saved Watchlist Quick Card */}
              <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <PackageCheck className="w-4 h-4 text-emerald-700" />
                      <h2 className="text-sm font-bold text-slate-900">
                        {isVi ? 'Khay Mẫu & Sổ Tay Nhà Máy' : 'Sample Hub & Watchlist'}
                      </h2>
                    </div>
                    {onOpenSampleHub && (
                      <button
                        type="button"
                        onClick={onOpenSampleHub}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C]"
                      >
                        {isVi ? `Mở khay mẫu (${sampleBasketCount})` : `Sample Hub (${sampleBasketCount})`}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                      <span className="text-slate-500 block">
                        {isVi ? 'Đơn hàng mẫu đã đặt' : 'Placed Sample Orders'}
                      </span>
                      <span className="font-mono-num font-bold text-slate-900 text-base">
                        {myBuyerOrders.filter((o) => o.orderType === 'sample').length}
                      </span>
                    </div>
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Bookmark className="w-3 h-3 text-[#C2410C]" />
                        {isVi ? 'Nhà máy đã lưu' : 'Saved Factories'}
                      </span>
                      <span className="font-mono-num font-bold text-slate-900 text-base">
                        {myWatchlist.length}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                  {isVi
                    ? 'Tự động khấu trừ 100% tiền đặt mẫu khi bạn chốt đơn sỉ chính thức cùng nhà máy đó.'
                    : '100% of prior sample fees are automatically deducted when you place a bulk order with the same factory.'}
                </p>
              </section>
            </div>

            {/* Buyer Escrow Orders */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi
                    ? 'Đơn hàng bảo đảm thanh toán (Ký quỹ 100%, Cọc 30/70, L/C & Trả chậm)'
                    : 'My Escrow, L/C & Trade Credit Orders'}
                </h2>
                <span className="text-xs text-emerald-700 font-medium inline-flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" />
                  {isVi ? 'Đang kích hoạt bảo vệ người mua' : 'Buyer Protection Active'}
                </span>
              </div>

              {myBuyerOrders.length === 0 ? (
                <p className="text-xs sm:text-sm text-slate-500 py-6 text-center">
                  {isVi
                    ? 'Chưa có đơn hàng nào. Hãy đặt đơn sỉ xuất khẩu, hàng mẫu hoặc mua lẻ trên VietExpress để theo dõi tiến độ và tải hóa đơn hợp đồng.'
                    : 'No escrow orders yet. Place a B2B wholesale, sample, or VietExpress retail order to track milestones and download Proforma Invoices.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {myBuyerOrders.map((order) => {
                    const meta = orderStatusMeta(order.status);
                    const isSplit = order.paymentPlan === 'split_30_70';
                    const isLc = order.settlementMethod === 'lc_sight';
                    const isNetCredit = order.settlementMethod === 'net_30' || order.settlementMethod === 'net_60';
                    const dep30 = Number((order.totalUsd * 0.3).toFixed(2));
                    const bal70 = Number((order.totalUsd - (order.depositPaidUsd || dep30)).toFixed(2));
                    return (
                      <div key={order.id} className="py-4 sm:py-5 first:pt-1 last:pb-0 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="text-[11px] sm:text-xs font-mono-num text-slate-500 flex flex-wrap items-center gap-1.5">
                              <span>{order.orderCode}</span>
                              <span>·</span>
                              <span>{order.incoterm}</span>
                              <span>·</span>
                              <span>
                                {isNetCredit
                                  ? order.settlementMethod === 'net_60'
                                    ? isVi
                                      ? 'Trả chậm 60 ngày'
                                      : 'Net-60 Credit'
                                    : isVi
                                      ? 'Trả chậm 30 ngày'
                                      : 'Net-30 Credit'
                                  : isLc
                                    ? isVi
                                      ? 'L/C trả ngay'
                                      : 'L/C at Sight'
                                    : isSplit
                                      ? isVi
                                        ? 'Chia đợt 30/70'
                                        : '30/70 Split'
                                      : isVi
                                        ? 'Ký quỹ 100%'
                                        : '100% Vault'}
                              </span>
                              {order.fxLockedCurrency && (
                                <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                                  <Lock className="w-3 h-3" />
                                  {order.fxLockedCurrency}
                                </span>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-slate-900">{order.productTitle}</h3>
                            <p className="text-xs text-slate-600">
                              {isVi ? 'Nhà máy:' : 'Supplier:'} {order.supplierName} · {isVi ? 'SL:' : 'Qty:'}{' '}
                              <span className="font-mono-num">{order.quantity}</span>
                              {order.escrowStatus === 'partial_30_held' && (
                                <span className="ml-2 font-semibold text-amber-700">
                                  {isVi
                                    ? '(Đã khóa cọc 30% · Còn 70% trước khi giải ngân)'
                                    : '(30% Deposit Held · 70% Balance Due before Release)'}
                                </span>
                              )}
                            </p>
                            {((order.sampleCreditDeductedUsd ?? 0) > 0 || order.creditDueDate) && (
                              <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]">
                                {(order.sampleCreditDeductedUsd ?? 0) > 0 && (
                                  <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded font-medium">
                                    {isVi
                                      ? `Đã trừ tiền hàng mẫu: -${formatMoney(order.sampleCreditDeductedUsd || 0, currency)}`
                                      : `Sample Fee Deducted: -${formatMoney(order.sampleCreditDeductedUsd || 0, currency)}`}
                                  </span>
                                )}
                                {order.creditDueDate && (
                                  <span className="px-2 py-0.5 bg-blue-50 border border-blue-200 text-blue-800 rounded font-medium font-mono-num">
                                    {isVi ? `Đáo hạn công nợ: ${order.creditDueDate}` : `Credit Due: ${order.creditDueDate}`}
                                  </span>
                                )}
                              </div>
                            )}
                            {order.tradeDocs && order.tradeDocs.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {order.tradeDocs.map((d) => (
                                  <span
                                    key={d}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-800 rounded"
                                  >
                                    <FileCheck2 className="w-3 h-3" />
                                    {d}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="sm:text-right shrink-0">
                            <div className="text-sm sm:text-base font-bold font-mono-num text-slate-900">
                              {formatMoney(order.totalUsd, currency)}
                            </div>
                            <div className={`text-xs font-semibold ${meta.colorClass}`}>
                              {meta.label}
                            </div>
                            {order.trackingNumber && (
                              <div className="text-xs font-mono-num text-slate-500">
                                {isVi ? 'Vận đơn:' : 'B/L:'} {order.trackingNumber}
                              </div>
                            )}
                          </div>
                        </div>

                        <OrderProductionTimeline order={order} lang={lang} />

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            {isVi ? 'Hóa đơn & Hợp đồng PDF' : 'Proforma Invoice / PDF'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setExportDocsOrder(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] whitespace-nowrap"
                          >
                            <FileCheck2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            {isVi ? 'Bộ Chứng từ Xuất khẩu (C/O · Đóng gói)' : 'Export Docs Vault (C/O · Packing)'}
                          </button>

                          {['escrow_funded', 'in_production'].includes(order.status) && (
                            <button
                              type="button"
                              onClick={() => setQcBookingOrder(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5" />
                              {isVi ? 'Đặt kiểm định trước xuất' : 'Book Pre-Shipment QC'}
                            </button>
                          )}

                          {order.status === 'pending_deposit' && isSplit && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => advanceEscrowOrder(order, { type: 'fund_30_deposit' }),
                                  isVi
                                    ? `Đã nạp cọc sản xuất 30% (${formatMoney(dep30, currency)}) vào Kho Ký Quỹ.`
                                    : `Funded 30% Production Deposit (${formatMoney(dep30, currency)}) into Escrow Vault.`,
                                )
                              }
                              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
                            >
                              {isVi ? `Nạp cọc 30% (${formatMoney(dep30, currency)})` : `Fund 30% Deposit (${formatMoney(dep30, currency)})`}
                            </button>
                          )}

                          {order.status === 'pending_deposit' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => advanceEscrowOrder(order, { type: 'fund_full' }),
                                  isVi
                                    ? `Đã nạp toàn bộ 100% (${formatMoney(order.totalUsd, currency)}) vào Kho Ký Quỹ.`
                                    : `Funded 100% Escrow Vault (${formatMoney(order.totalUsd, currency)}).`,
                                )
                              }
                              className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                            >
                              {isVi
                                ? `${isLc ? 'Xác nhận phát hành L/C' : 'Nạp ký quỹ 100%'} (${formatMoney(order.totalUsd, currency)})`
                                : `Fund 100% Vault (${formatMoney(order.totalUsd, currency)})`}
                            </button>
                          )}

                          {order.escrowStatus === 'partial_30_held' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => advanceEscrowOrder(order, { type: 'fund_70_balance' }),
                                  isVi
                                    ? `Đã nạp 70% phần còn lại (${formatMoney(bal70, currency)}) vào Kho Ký Quỹ.`
                                    : `Funded remaining 70% Balance (${formatMoney(bal70, currency)}) into Escrow Vault.`,
                                )
                              }
                              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
                            >
                              {isVi ? `Nạp 70% còn lại (${formatMoney(bal70, currency)})` : `Fund 70% Balance (${formatMoney(bal70, currency)})`}
                            </button>
                          )}

                          {order.status === 'shipped' && order.escrowStatus === 'held_in_vault' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => advanceEscrowOrder(order, { type: 'confirm_release' }),
                                  isVi
                                    ? `Đã nghiệm thu hàng đạt chuẩn! Giải ngân 100% cho ${order.supplierName}.`
                                    : `Delivery & QC confirmed! 100% Escrow released to ${order.supplierName}.`,
                                )
                              }
                              className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50"
                            >
                              {isVi ? 'Nghiệm thu & Giải ngân' : 'Confirm QC & Release Escrow'}
                            </button>
                          )}

                          {['escrow_funded', 'in_production', 'shipped'].includes(order.status) && (
                            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                              <input
                                type="text"
                                value={disputeInputs[order.id] || ''}
                                onChange={(e) =>
                                  setDisputeInputs((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                placeholder={isVi ? 'Lý do khiếu nại hàng hóa / sai quy cách...' : 'QC discrepancy / dispute reason...'}
                                className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                              />
                              <button
                                type="button"
                                disabled={busy || (disputeInputs[order.id] || '').trim().length < 5}
                                onClick={() =>
                                  runAction(
                                    () =>
                                      advanceEscrowOrder(order, {
                                        type: 'dispute',
                                        reason: disputeInputs[order.id],
                                      }),
                                    isVi
                                      ? 'Đã đóng băng tiền ký quỹ để Ban quản trị phân xử khiếu nại.'
                                      : 'Escrow frozen under Dispute Hold for Admin arbitration.',
                                  )
                                }
                                className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-40 whitespace-nowrap"
                              >
                                {isVi ? 'Khiếu nại' : 'Dispute'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Buyer Pre-Shipment QC Inspections Vault */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-emerald-700" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi
                    ? `Lịch & Biên bản Kiểm định Chất lượng Trước Xuất (${myBuyerQc.length})`
                    : `Pre-Shipment QC Inspections & Certificates (${myBuyerQc.length})`}
                </h2>
              </div>
              {myBuyerQc.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {isVi
                    ? 'Chưa đặt lịch kiểm định nào. Chọn "Đặt kiểm định trước xuất" ngay trên đơn hàng đã nạp ký quỹ để mời đơn vị SGS / Intertek / Vinacontrol kiểm tra tại xưởng.'
                    : 'No pre-shipment QC booked yet. Click "Book Pre-Shipment QC" on any funded order to dispatch SGS / Intertek / Vinacontrol.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {myBuyerQc.map((qc) => (
                    <div key={qc.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-900">
                          {qc.agency} · {qc.orderCode} ({qc.supplierName})
                        </div>
                        <div className="text-slate-600">
                          {qcTypeLabel(qc.inspectionType)} · {isVi ? 'Ngày:' : 'Date:'}{' '}
                          <span className="font-mono-num">{qc.scheduledDate}</span> · {formatMoney(qc.feeUsd, currency)}
                        </div>
                        {qc.reportRef && (
                          <div className="text-emerald-800 font-semibold">
                            {isVi ? 'Mã biên bản:' : 'Report Ref:'} <span className="font-mono-num">{qc.reportRef}</span>
                            {qc.defectSummary ? ` — ${qc.defectSummary}` : ''}
                          </div>
                        )}
                      </div>
                      <span
                        className={`font-semibold whitespace-nowrap ${
                          qc.status === 'passed'
                            ? 'text-emerald-700'
                            : qc.status === 'action_required'
                              ? 'text-red-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {qcStatusLabel(qc.status)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Buyer Live Trade Negotiation Rooms */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#C2410C]" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi ? `Phòng Đàm phán trực tiếp (${myBuyerInquiries.length})` : `Live Trade Negotiation Rooms (${myBuyerInquiries.length})`}
                </h2>
              </div>
              {myBuyerInquiries.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {isVi ? 'Chưa có phòng đàm phán nào.' : 'No negotiation rooms opened yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {myBuyerInquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="space-y-0.5">
                        <div className="text-xs text-slate-500">
                          {inq.supplierName} · {inq.productTitle}
                        </div>
                        <div className="text-sm font-semibold text-slate-900">{inq.subject}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveChatInquiry(inq)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] whitespace-nowrap self-start sm:self-auto"
                      >
                        {isVi ? 'Mở phòng trò chuyện' : 'Open Live Chat Room'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Buyer Scheduled Live Video Factory Tours */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-[#C2410C]" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi ? `Lịch tham quan xưởng trực tuyến (${myBuyerTours.length})` : `My Scheduled Video Factory Tours (${myBuyerTours.length})`}
                </h2>
              </div>
              {myBuyerTours.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {isVi
                    ? 'Chưa đặt lịch thăm xưởng nào. Vào trang bất kỳ nhà máy Việt Nam nào để hẹn xem dây chuyền trực tiếp.'
                    : 'No factory tours booked yet. Visit any verified Vietnam Factory storefront to schedule a live production walk-through.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {myBuyerTours.map((tour) => (
                    <div
                      key={tour.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{tour.supplierName}</div>
                        <div className="text-slate-600 font-mono-num">
                          {tour.preferredDate} · {tour.preferredSlot}
                        </div>
                        {tour.meetingCode && (
                          <div className="text-emerald-800 font-semibold mt-1">
                            {isVi ? 'Liên kết phòng họp trực tiếp:' : 'Confirmed Room Link:'}{' '}
                            <span className="font-mono-num">{tour.meetingCode}</span>
                          </div>
                        )}
                      </div>
                      <span className="font-semibold text-slate-700">
                        {isVi
                          ? tour.status === 'confirmed'
                            ? 'Đã xác nhận'
                            : tour.status === 'completed'
                              ? 'Hoàn tất'
                              : 'Chờ nhà máy duyệt'
                          : tour.status.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Buyer Account Profile */}
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
            >
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {isVi ? 'Cài đặt hồ sơ Tài khoản Người mua' : 'Buyer Account Settings'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 block mb-1">
                    {isVi ? 'Họ và tên' : 'Full Name'}
                  </span>
                  <input
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 block mb-1">
                    {isVi ? 'Doanh nghiệp / Tổ chức' : 'Company / Organization'}
                  </span>
                  <input
                    value={profCompany}
                    onChange={(e) => setProfCompany(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 block mb-1">
                    {isVi ? 'Quốc gia' : 'Country'}
                  </span>
                  <input
                    value={profCountry}
                    onChange={(e) => setProfCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-slate-700 block mb-1">
                    {isVi ? 'Điện thoại / Zalo / WhatsApp' : 'Phone / WhatsApp / Zalo'}
                  </span>
                  <input
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
              >
                {isVi ? 'Lưu hồ sơ tài khoản' : 'Save Account Profile'}
              </button>
            </form>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: SUPPLIER STOREFRONT ADMIN + ANALYTICS + DOCS + QC + RBAC  */}
        {/* ================================================================ */}
        {activeTab === 'supplier' && (
          <div className="space-y-5 sm:space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900">{t.roleSupplier}</h1>
                <p className="text-xs text-slate-600">
                  {isVi
                    ? 'Tạo gian hàng nhanh, trang trí thương hiệu, tải hàng loạt từ Excel/CSV và quản lý đơn ký quỹ xuất khẩu.'
                    : 'Fast factory storefront builder, visual brand decorator, bulk Excel/CSV uploader, and Escrow fulfillment.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewSupplier((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {isVi ? 'Biểu mẫu đăng ký chi tiết' : t.openStorefront}
              </button>
            </div>

            {/* 5-in-1 Enterprise Storefront Builder, Plans & Duration, Visual Customizer, Product Showcase & Bulk CSV */}
            <Suspense fallback={<div className="p-4 text-xs text-slate-500 bg-white border border-slate-200 rounded-xl">{isVi ? 'Đang tải công cụ gian hàng...' : 'Loading storefront studio...'}</div>}>
              <QuickStorefrontStudio
                mySuppliers={mySuppliers}
                myProducts={myProducts}
                lang={lang}
                currency={currency}
                isAdmin={isAdmin}
                onSuccess={async (msg) => {
                  setToast({ ok: true, text: msg });
                  await onRefreshAll();
                }}
              />

              {/* 8-in-1 Supplier Operations & Growth Suite */}
              <SupplierProSuite
                mySuppliers={mySuppliers}
                myProducts={myProducts}
                allSuppliers={allSuppliers}
                allProducts={allProducts}
                orders={mySupplierOrders.length > 0 ? mySupplierOrders : allOrders}
                inquiries={mySupplierInquiries}
                lang={lang}
                currency={currency}
              />
            </Suspense>

            {showNewSupplier && (
              <form
                onSubmit={handleCreateSupplier}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4"
              >
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi ? 'Đăng ký mở Gian hàng Nhà sản xuất Việt Nam' : 'Register Vietnamese Manufacturer Storefront'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <label className="block text-xs">
                    <span className="font-medium text-slate-700 block mb-1">
                      {isVi ? 'Tên pháp lý công ty' : 'Company Legal Name'}
                    </span>
                    <input
                      required
                      minLength={2}
                      value={supName}
                      onChange={(e) => setSupName(e.target.value)}
                      placeholder={isVi ? 'VD: Công ty TNHH Cơ khí Chính xác Mê Kông' : 'e.g. Mekong Precision Manufacturing Co., Ltd.'}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </label>
                  <label className="block text-xs">
                    <span className="font-medium text-slate-700 block mb-1">
                      {isVi ? 'Tỉnh / Thành phố' : 'Province / City'}
                    </span>
                    <input
                      required
                      value={supProvince}
                      onChange={(e) => setSupProvince(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </label>
                  <label className="block text-xs">
                    <span className="font-medium text-slate-700 block mb-1">
                      {isVi ? 'Khu công nghiệp / Cụm xưởng' : 'Industrial Zone'}
                    </span>
                    <input
                      value={supZone}
                      onChange={(e) => setSupZone(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </label>
                  <label className="block text-xs">
                    <span className="font-medium text-slate-700 block mb-1">
                      {isVi ? 'Ngành hàng chủ lực' : 'Primary Industry'}
                    </span>
                    <select
                      value={supCategory}
                      onChange={(e) => setSupCategory(e.target.value as ProductCategory)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_LABELS[lang][c]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs">
                    <span className="font-medium text-slate-700 block mb-1">
                      {isVi ? 'Cảng xuất khẩu thường dùng' : 'Export Ports'}
                    </span>
                    <input
                      value={supPorts}
                      onChange={(e) => setSupPorts(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </label>
                  <label className="block text-xs">
                    <span className="font-medium text-slate-700 block mb-1">
                      {isVi ? 'Chứng chỉ chất lượng' : 'Certifications'}
                    </span>
                    <input
                      value={supCerts}
                      onChange={(e) => setSupCerts(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={supOem} onChange={(e) => setSupOem(e.target.checked)} />
                    {isVi ? 'Nhận gia công theo mẫu / nhãn riêng' : 'OEM / ODM Capable'}
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={supRetail} onChange={(e) => setSupRetail(e.target.checked)} />
                    {isVi ? 'Liên kết bán lẻ từ 1 sản phẩm trên VietExpress' : 'Link VietExpress Retail (MOQ 1)'}
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <span>{isVi ? 'Năm thành lập:' : 'Est. Year:'}</span>
                    <input
                      type="number"
                      min={1950}
                      max={2026}
                      value={supYear}
                      onChange={(e) => setSupYear(Number(e.target.value))}
                      className="w-20 px-2 py-1 border border-slate-300 rounded font-mono-num"
                    />
                  </label>
                </div>

                <textarea
                  rows={3}
                  required
                  value={supDesc}
                  onChange={(e) => setSupDesc(e.target.value)}
                  placeholder={
                    isVi
                      ? 'Giới thiệu dây chuyền sản xuất, công suất mỗi tháng, phòng kiểm định và các thị trường xuất khẩu chính...'
                      : 'Describe production lines, monthly capacity, QC testing, and main export markets...'
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />

                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
                >
                  {isVi ? 'Khởi tạo Gian hàng Nhà máy' : 'Create Factory Storefront'}
                </button>
              </form>
            )}

            {mySuppliers.length > 0 && (
              <>
                {/* Export Revenue & Financial Analytics Panel for Supplier */}
                <Suspense fallback={<div className="p-4 text-xs text-slate-500 bg-white border border-slate-200 rounded-xl">{isVi ? 'Đang tải biểu đồ phân tích...' : 'Loading analytics...'}</div>}>
                  <ExportAnalyticsPanel
                    orders={mySupplierOrders}
                    title={isVi ? 'Biểu đồ Kim ngạch Xuất khẩu & Báo cáo Gian hàng' : 'Factory Export Revenue & Cashflow Analytics'}
                    lang={lang}
                    currency={currency}
                  />
                </Suspense>

                {/* My Company Storefronts */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    {isVi ? `Gian hàng Nhà máy của bạn (${mySuppliers.length})` : `My Company Storefronts (${mySuppliers.length})`}
                  </h2>
                  <div className="divide-y divide-slate-200">
                    {mySuppliers.map((s) => (
                      <div
                        key={s.id}
                        className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-slate-900">{s.companyName}</div>
                          <div className="text-xs text-slate-500">
                            {s.province} · {s.industrialZone} ·{' '}
                            {isVi
                              ? s.status === 'verified'
                                ? 'Đã xác thực'
                                : s.status === 'pending_verification'
                                  ? 'Chờ duyệt'
                                  : 'Tạm ngưng'
                              : s.status}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () => updateSupplierByOwner(s.id, { ...s, retailEnabled: !s.retailEnabled }),
                              isVi
                                ? `Đã ${!s.retailEnabled ? 'bật' : 'tắt'} kênh bán lẻ VietExpress cho ${s.companyName}.`
                                : `VietExpress Retail ${!s.retailEnabled ? 'enabled' : 'disabled'} for ${s.companyName}.`,
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto"
                        >
                          {isVi ? 'Bán lẻ VietExpress:' : 'VietExpress Retail:'}{' '}
                          {s.retailEnabled ? (isVi ? 'ĐANG BẬT' : 'ON') : (isVi ? 'ĐANG TẮT' : 'OFF')}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Company Sub-Account RBAC Team Manager */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-[#C2410C]" />
                      <h2 className="text-sm sm:text-base font-bold text-slate-900">
                        {isVi ? 'Phân quyền Nhân sự Nội bộ Công ty' : 'Company Team Sub-Account RBAC'}
                      </h2>
                    </div>
                    <select
                      value={activeStaffSupplierId}
                      onChange={(e) => setStaffSupplierId(e.target.value)}
                      className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-semibold"
                    >
                      {mySuppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.companyName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <form
                    onSubmit={handleAddStaff}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 p-3.5 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <input
                      required
                      minLength={2}
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      placeholder={isVi ? 'Họ tên nhân sự' : 'Staff Full Name'}
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      required
                      type="email"
                      value={newStaffEmail}
                      onChange={(e) => setNewStaffEmail(e.target.value)}
                      placeholder="nhansu@congty.vn"
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <select
                      value={newStaffRole}
                      onChange={(e) => setNewStaffRole(e.target.value as StaffDepartmentRole)}
                      className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      {staffRoles.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] disabled:opacity-50"
                    >
                      {isVi ? 'Thêm nhân sự' : 'Add Team Member'}
                    </button>
                  </form>

                  {staffList.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isVi
                        ? 'Chưa có nhân sự nào được cấp quyền. Hãy thêm nhân viên Kinh doanh xuất khẩu, Kế toán ký quỹ hoặc Kho vận.'
                        : 'No sub-accounts assigned yet. Add Export Sales, Escrow Finance, or Warehouse Ops staff for this factory.'}
                    </p>
                  ) : (
                    <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                      <table className="w-full text-left text-xs border-collapse min-w-[560px]">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-3 font-semibold">{isVi ? 'Nhân sự' : 'Staff'}</th>
                            <th className="py-2 px-3 font-semibold">Email</th>
                            <th className="py-2 px-3 font-semibold">{isVi ? 'Phòng ban & Quyền hạn' : 'Department Permission'}</th>
                            <th className="py-2 px-3 font-semibold">{isVi ? 'Trạng thái' : 'Status'}</th>
                            <th className="py-2 pl-3 font-semibold text-right">{isVi ? 'Thao tác' : 'Actions'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {staffList.map((st) => (
                            <tr key={st.id}>
                              <td className="py-2.5 pr-3 font-semibold text-slate-900">{st.staffName}</td>
                              <td className="py-2.5 px-3 text-slate-600">{st.staffEmail}</td>
                              <td className="py-2.5 px-3">
                                <select
                                  value={st.departmentRole}
                                  disabled={busy}
                                  onChange={(e) =>
                                    runAction(
                                      () =>
                                        updateSupplierStaff(
                                          st.supplierId,
                                          st.id,
                                          e.target.value as StaffDepartmentRole,
                                          st.status,
                                        ),
                                      isVi ? `Đã cập nhật phân quyền cho ${st.staffName}.` : `Updated permission for ${st.staffName}.`,
                                    )
                                  }
                                  className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                                >
                                  {staffRoles.map((r) => (
                                    <option key={r.value} value={r.value}>
                                      {r.label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-slate-700">
                                {isVi ? (st.status === 'active' ? 'Đang hoạt động' : 'Đã thu hồi') : st.status}
                              </td>
                              <td className="py-2.5 pl-3 text-right space-x-2 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    runAction(
                                      () =>
                                        updateSupplierStaff(
                                          st.supplierId,
                                          st.id,
                                          st.departmentRole,
                                          st.status === 'active' ? 'revoked' : 'active',
                                        ),
                                      isVi ? `Đã đổi trạng thái quyền của ${st.staffName}.` : `Toggled access for ${st.staffName}.`,
                                    )
                                  }
                                  className="text-xs font-semibold text-slate-700 hover:text-slate-900"
                                >
                                  {isVi ? (st.status === 'active' ? 'Thu hồi' : 'Khôi phục') : st.status === 'active' ? 'Revoke' : 'Restore'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    runAction(
                                      () => removeSupplierStaff(st.supplierId, st.id),
                                      isVi ? `Đã xóa ${st.staffName}.` : `Removed ${st.staffName}.`,
                                    )
                                  }
                                  className="text-slate-400 hover:text-red-600 inline-flex align-middle"
                                  aria-label={isVi ? `Xóa ${st.staffName}` : `Remove ${st.staffName}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* Product Catalog Manager */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">
                      {isVi ? `Sản phẩm trong gian hàng (${myProducts.length})` : `Storefront Products (${myProducts.length})`}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowNewProduct((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {isVi ? 'Đăng sản phẩm Sỉ / Lẻ mới' : 'Add B2B / Retail Product'}
                    </button>
                  </div>

                  {showNewProduct && (
                    <form
                      onSubmit={handleCreateProduct}
                      className="p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-4"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block text-xs">
                          <span className="font-medium text-slate-700 block mb-1">
                            {isVi ? 'Gian hàng đăng bán' : 'Storefront'}
                          </span>
                          <select
                            value={prodSupplierId || mySuppliers[0].id}
                            onChange={(e) => setProdSupplierId(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          >
                            {mySuppliers.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.companyName}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-xs">
                          <span className="font-medium text-slate-700 block mb-1">
                            {isVi ? 'Tên sản phẩm xuất khẩu' : 'Product Title'}
                          </span>
                          <input
                            required
                            minLength={2}
                            value={prodTitle}
                            onChange={(e) => setProdTitle(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          />
                        </label>
                        <label className="block text-xs">
                          <span className="font-medium text-slate-700 block mb-1">
                            {isVi ? 'Ngành hàng' : 'Category'}
                          </span>
                          <select
                            value={prodCategory}
                            onChange={(e) => setProdCategory(e.target.value as ProductCategory)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          >
                            {CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {CATEGORY_LABELS[lang][c]}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-xs">
                          <span className="font-medium text-slate-700 block mb-1">
                            {isVi ? 'Kênh phân phối' : 'Sales Channel'}
                          </span>
                          <select
                            value={prodChannel}
                            onChange={(e) => setProdChannel(e.target.value as ProductChannel)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                          >
                            <option value="both">{isVi ? 'Song song: Bán sỉ + Bán lẻ VietExpress' : 'Dual: B2B Wholesale + VietExpress Retail'}</option>
                            <option value="b2b">{isVi ? 'Chỉ bán sỉ xuất khẩu' : 'B2B Wholesale Only'}</option>
                            <option value="retail">{isVi ? 'Chỉ bán lẻ VietExpress' : 'VietExpress Retail Only'}</option>
                          </select>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
                        <label>
                          <span className="text-slate-600 block mb-1">{isVi ? 'Đặt tối thiểu' : 'MOQ (Tier 1)'}</span>
                          <input type="number" min={1} value={prodMoq} onChange={(e) => setProdMoq(Number(e.target.value))} className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                        </label>
                        <label>
                          <span className="text-slate-600 block mb-1">{isVi ? 'Giá mức 1 (USD)' : 'Tier 1 FOB ($)'}</span>
                          <input type="number" step="0.01" value={prodTier1} onChange={(e) => setProdTier1(Number(e.target.value))} className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                        </label>
                        <label>
                          <span className="text-slate-600 block mb-1">{isVi ? 'Mức 2 SL / Giá ($)' : 'Tier 2 Qty / ($)'}</span>
                          <div className="flex gap-1">
                            <input type="number" value={prodTier2Qty} onChange={(e) => setProdTier2Qty(Number(e.target.value))} className="w-1/2 px-2 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                            <input type="number" step="0.01" value={prodTier2} onChange={(e) => setProdTier2(Number(e.target.value))} className="w-1/2 px-2 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                          </div>
                        </label>
                        <label>
                          <span className="text-slate-600 block mb-1">{isVi ? 'Mức 3 SL / Giá ($)' : 'Tier 3 Qty / ($)'}</span>
                          <div className="flex gap-1">
                            <input type="number" value={prodTier3Qty} onChange={(e) => setProdTier3Qty(Number(e.target.value))} className="w-1/2 px-2 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                            <input type="number" step="0.01" value={prodTier3} onChange={(e) => setProdTier3(Number(e.target.value))} className="w-1/2 px-2 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                          </div>
                        </label>
                        <label>
                          <span className="text-slate-600 block mb-1">{isVi ? 'Giá bán lẻ (USD)' : 'Retail ($)'}</span>
                          <input type="number" step="0.01" value={prodRetail} onChange={(e) => setProdRetail(Number(e.target.value))} className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                        </label>
                        <label>
                          <span className="text-slate-600 block mb-1">{isVi ? 'Đơn vị / Tồn kho' : 'Unit / Stock'}</span>
                          <div className="flex gap-1">
                            <input value={prodUnit} onChange={(e) => setProdUnit(e.target.value)} className="w-1/3 px-2 py-2 bg-white border border-slate-300 rounded" />
                            <input type="number" value={prodStock} onChange={(e) => setProdStock(Number(e.target.value))} className="w-2/3 px-2 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                          </div>
                        </label>
                        <label>
                          <span className="text-slate-600 block mb-1">{isVi ? 'Ngày giao / Cảng' : 'Lead / Port'}</span>
                          <div className="flex gap-1">
                            <input type="number" value={prodLead} onChange={(e) => setProdLead(Number(e.target.value))} className="w-1/3 px-2 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                            <input value={prodPort} onChange={(e) => setProdPort(e.target.value)} className="w-2/3 px-2 py-2 bg-white border border-slate-300 rounded" />
                          </div>
                        </label>
                        <label>
                          <span className="text-slate-600 block mb-1">{isVi ? 'Mã HS hải quan' : 'HS Code'}</span>
                          <input value={prodHs} onChange={(e) => setProdHs(e.target.value)} className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded font-mono-num" />
                        </label>
                      </div>

                      <textarea
                        rows={2}
                        required
                        value={prodSpecs}
                        onChange={(e) => setProdSpecs(e.target.value)}
                        placeholder={isVi ? 'Thông số kỹ thuật, quy cách đóng gói, tiêu chuẩn xuất khẩu...' : 'Specs, packaging, quality compliance...'}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />

                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setShowNewProduct(false)} className="px-3 py-1.5 text-xs text-slate-600">
                          {isVi ? 'Hủy' : 'Cancel'}
                        </button>
                        <button type="submit" disabled={busy} className="px-4 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg">
                          {isVi ? 'Đăng lên sàn' : 'Publish Listing'}
                        </button>
                      </div>
                    </form>
                  )}

                  {myProducts.length > 0 && (
                    <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                      <table className="w-full text-left text-xs border-collapse min-w-[460px]">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-3 font-semibold">{isVi ? 'Sản phẩm' : 'Product'}</th>
                            <th className="py-2 px-3 font-semibold">{isVi ? 'Kênh bán' : 'Channel'}</th>
                            <th className="py-2 px-3 font-semibold text-right">{isVi ? 'Giá sỉ' : 'FOB'}</th>
                            <th className="py-2 px-3 font-semibold text-right">{isVi ? 'Giá lẻ' : 'Retail'}</th>
                            <th className="py-2 pl-3 font-semibold text-right">{isVi ? 'Xóa' : 'Action'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {myProducts.map((p) => (
                            <tr key={p.id}>
                              <td className="py-2.5 pr-3 font-medium text-slate-900 max-w-[220px] truncate">{p.title}</td>
                              <td className="py-2.5 px-3 text-slate-600">
                                {isVi
                                  ? p.channel === 'both'
                                    ? 'Sỉ & Lẻ'
                                    : p.channel === 'b2b'
                                      ? 'Bán sỉ'
                                      : 'Bán lẻ'
                                  : p.channel.toUpperCase()}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono-num">{formatMoney(p.fobPriceMinUsd, currency)}</td>
                              <td className="py-2.5 px-3 text-right font-mono-num">{formatMoney(p.retailPriceUsd, currency)}</td>
                              <td className="py-2.5 pl-3 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    runAction(
                                      () => deleteProductListing(p.id),
                                      isVi ? `Đã xóa ${p.title}.` : `Deleted ${p.title}.`,
                                    )
                                  }
                                  className="text-slate-400 hover:text-red-600 p-1"
                                  aria-label={isVi ? `Xóa ${p.title}` : `Delete ${p.title}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {/* Incoming Escrow Orders for Supplier + Export Trade Documents Vault */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#C2410C]" />
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">
                      {isVi
                        ? `Đơn hàng gửi đến Nhà máy & Kho Chứng từ Xuất khẩu (${mySupplierOrders.length})`
                        : `Incoming Factory Escrow Orders & Export Docs (${mySupplierOrders.length})`}
                    </h2>
                  </div>

                  {mySupplierOrders.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isVi ? 'Chưa có đơn hàng nào gửi tới nhà máy.' : 'No incoming factory orders yet.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {mySupplierOrders.map((ord) => {
                        const meta = orderStatusMeta(ord.status);
                        const selectedDoc = docSelectInputs[ord.id] || docPresets[0];
                        return (
                          <div key={ord.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-mono-num text-slate-500">
                                  {ord.orderCode} · {isVi ? 'Người mua:' : 'Buyer:'} {ord.buyerName} ({ord.buyerCountry})
                                </div>
                                <div className="text-sm font-bold text-slate-900">
                                  {ord.productTitle} (×{ord.quantity})
                                </div>
                                {ord.tradeDocs && ord.tradeDocs.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {ord.tradeDocs.map((d) => (
                                      <span
                                        key={d}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-800 rounded"
                                      >
                                        <FileCheck2 className="w-3 h-3" />
                                        {d}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <div className="sm:text-right">
                                <div className="font-mono-num font-bold text-slate-900">
                                  {formatMoney(ord.totalUsd, currency)}
                                </div>
                                <div className={`text-xs font-semibold ${meta.colorClass}`}>
                                  {meta.label}
                                </div>
                              </div>
                            </div>

                            <OrderProductionTimeline order={ord} lang={lang} />

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setInvoiceOrder(ord)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                {isVi ? 'Hóa đơn & Đóng gói' : 'PI / Packing List'}
                              </button>

                              <button
                                type="button"
                                onClick={() => setExportDocsOrder(ord)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE]"
                              >
                                <FileCheck2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                                {isVi ? 'Bộ Chứng từ Xuất khẩu (C/O · Đóng gói)' : 'Export Docs (C/O · Packing)'}
                              </button>

                              {ord.status === 'escrow_funded' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    runAction(
                                      () => advanceEscrowOrder(ord, { type: 'start_production' }),
                                      isVi ? `Đã chuyển đơn ${ord.orderCode} sang Đang sản xuất.` : `Order ${ord.orderCode} marked In Production.`,
                                    )
                                  }
                                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                                >
                                  {isVi ? 'Bắt đầu sản xuất' : 'Start Production'}
                                </button>
                              )}

                              {(ord.status === 'escrow_funded' || ord.status === 'in_production') && (
                                <div className="flex items-center gap-2 flex-1 min-w-[230px]">
                                  <input
                                    type="text"
                                    value={trackingInputs[ord.id] || ''}
                                    onChange={(e) =>
                                      setTrackingInputs((prev) => ({ ...prev, [ord.id]: e.target.value }))
                                    }
                                    placeholder={isVi ? 'Nhập mã vận đơn B/L (VD: MAEU-948271)' : 'Bill of Lading / Waybill #'}
                                    className="flex-1 px-3 py-1.5 text-xs font-mono-num border border-slate-300 rounded-lg"
                                  />
                                  <button
                                    type="button"
                                    disabled={busy || (trackingInputs[ord.id] || '').trim().length < 3}
                                    onClick={() =>
                                      runAction(
                                        () =>
                                          advanceEscrowOrder(ord, {
                                            type: 'ship',
                                            trackingNumber: trackingInputs[ord.id],
                                          }),
                                        isVi ? `Đã cập nhật vận đơn cho ${ord.orderCode}.` : `Shipment tracking attached for ${ord.orderCode}.`,
                                      )
                                    }
                                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-40 whitespace-nowrap"
                                  >
                                    {isVi ? 'Xác nhận xuất hàng' : 'Mark Shipped'}
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Attach Export Trade Document (C/O, B/L, Phyto, Insurance) */}
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <select
                                value={selectedDoc}
                                onChange={(e) =>
                                  setDocSelectInputs((prev) => ({ ...prev, [ord.id]: e.target.value }))
                                }
                                className="flex-1 min-w-[210px] px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                              >
                                {docPresets.map((docLabel) => (
                                  <option key={docLabel} value={docLabel}>
                                    {docLabel}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  runAction(
                                    () => attachOrderTradeDoc(ord, selectedDoc),
                                    isVi
                                      ? `Đã đính kèm chứng từ "${selectedDoc}" vào đơn ${ord.orderCode}.`
                                      : `Attached "${selectedDoc}" to ${ord.orderCode}.`,
                                  )
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
                              >
                                <FileCheck2 className="w-3.5 h-3.5" />
                                {isVi ? 'Đính kèm chứng từ xuất khẩu' : 'Attach Export Doc'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Incoming Pre-Shipment QC Inspections for Supplier */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 text-emerald-700" />
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">
                      {isVi
                        ? `Yêu cầu Kiểm định Chất lượng tại Nhà máy (${mySupplierQc.length})`
                        : `Incoming Pre-Shipment QC Bookings (${mySupplierQc.length})`}
                    </h2>
                  </div>
                  {mySupplierQc.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isVi ? 'Chưa có lịch kiểm định nào tại xưởng.' : 'No factory QC inspections scheduled yet.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {mySupplierQc.map((qc) => (
                        <div key={qc.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2 text-xs">
                          <div className="flex justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              {qc.agency} · {qc.orderCode} ({qc.buyerName})
                            </span>
                            <span className="font-semibold text-emerald-700">{qcStatusLabel(qc.status)}</span>
                          </div>
                          <div className="text-slate-600">
                            {qcTypeLabel(qc.inspectionType)} · <span className="font-mono-num">{qc.scheduledDate}</span>
                          </div>
                          {qc.status === 'booked' && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                              <input
                                type="text"
                                value={qcRefInputs[qc.id] || ''}
                                onChange={(e) =>
                                  setQcRefInputs((prev) => ({ ...prev, [qc.id]: e.target.value }))
                                }
                                placeholder={isVi ? 'Mã biên bản (VD: SGS-VN-2026-88)' : 'Report Ref (e.g. SGS-VN-2026-88)'}
                                className="px-3 py-1.5 text-xs font-mono-num border border-slate-300 rounded-lg"
                              />
                              <input
                                type="text"
                                value={qcSummaryInputs[qc.id] || ''}
                                onChange={(e) =>
                                  setQcSummaryInputs((prev) => ({ ...prev, [qc.id]: e.target.value }))
                                }
                                placeholder={isVi ? 'Tóm tắt kết quả AQL (0 lỗi nặng)...' : 'AQL Summary (0 critical defects)...'}
                                className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                              />
                              <button
                                type="button"
                                disabled={busy || (qcRefInputs[qc.id] || '').trim().length < 3}
                                onClick={() =>
                                  runAction(
                                    () =>
                                      updateQcInspectionResult(
                                        qc.id,
                                        'passed',
                                        qcRefInputs[qc.id],
                                        qcSummaryInputs[qc.id] || (isVi ? 'Đạt chuẩn xuất khẩu AQL 2.5' : 'Passed AQL 2.5'),
                                      ),
                                    isVi ? `Đã cập nhật biên bản đạt chuẩn cho ${qc.orderCode}.` : `Recorded QC Pass report for ${qc.orderCode}.`,
                                  )
                                }
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-40"
                              >
                                {isVi ? 'Cập nhật Đạt kiểm định' : 'Record QC Pass'}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Incoming Video Factory Tour Bookings */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-[#C2410C]" />
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">
                      {isVi
                        ? `Yêu cầu Tham quan Xưởng trực tuyến (${mySupplierTours.length})`
                        : `Incoming Live Video Factory Tour Requests (${mySupplierTours.length})`}
                    </h2>
                  </div>
                  {mySupplierTours.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isVi ? 'Chưa có lịch hẹn tham quan xưởng nào.' : 'No video tour bookings yet.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {mySupplierTours.map((tour) => (
                        <div key={tour.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2 text-xs">
                          <div className="flex justify-between">
                            <span className="font-bold text-slate-900 text-sm">
                              {tour.buyerName} ({tour.buyerCountry})
                            </span>
                            <span className="font-semibold text-slate-600">
                              {isVi ? (tour.status === 'confirmed' ? 'Đã xác nhận' : 'Chờ duyệt') : tour.status.toUpperCase()}
                            </span>
                          </div>
                          <div className="font-mono-num text-slate-600">
                            {tour.preferredDate} · {tour.preferredSlot}
                          </div>
                          {tour.notes && <p className="text-slate-600">{tour.notes}</p>}
                          {tour.status === 'requested' && (
                            <div className="flex flex-col sm:flex-row gap-2 pt-1">
                              <input
                                type="text"
                                value={tourRoomInputs[tour.id] || ''}
                                onChange={(e) =>
                                  setTourRoomInputs((prev) => ({ ...prev, [tour.id]: e.target.value }))
                                }
                                placeholder={isVi ? 'Nhập liên kết phòng họp trực tuyến (VD: meet.google.com/...)' : 'Meeting Link / Room ID'}
                                className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                              />
                              <button
                                type="button"
                                disabled={busy || (tourRoomInputs[tour.id] || '').trim().length < 4}
                                onClick={() =>
                                  runAction(
                                    () =>
                                      updateFactoryTour(tour.id, 'confirmed', tourRoomInputs[tour.id]),
                                    isVi ? 'Đã xác nhận lịch tham quan xưởng và gửi liên kết phòng họp.' : 'Video Factory Tour confirmed.',
                                  )
                                }
                                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg disabled:opacity-40 whitespace-nowrap"
                              >
                                {isVi ? 'Xác nhận lịch hẹn' : 'Confirm Tour'}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Incoming Buyer Inquiries -> Live Chat Room */}
                <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-slate-600" />
                    <h2 className="text-sm sm:text-base font-bold text-slate-900">
                      {isVi
                        ? `Phòng Đàm phán với Người mua (${mySupplierInquiries.length})`
                        : `Buyer Live Negotiation Rooms (${mySupplierInquiries.length})`}
                    </h2>
                  </div>
                  {mySupplierInquiries.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {isVi ? 'Chưa có tin nhắn hỏi hàng từ người mua.' : 'No buyer inquiries yet.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {mySupplierInquiries.map((inq) => (
                        <div
                          key={inq.id}
                          className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div>
                            <div className="text-xs text-slate-500">
                              {isVi ? 'Từ:' : 'From:'} {inq.buyerName} · {inq.productTitle}
                            </div>
                            <div className="text-sm font-semibold text-slate-900">{inq.subject}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveChatInquiry(inq)}
                            className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] whitespace-nowrap self-start sm:self-auto"
                          >
                            {isVi ? 'Mở phòng chat & Báo giá' : 'Open Live Chat & Quote'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: PLATFORM SUPER ADMIN CMS + EXPORT ANALYTICS + QC AUDIT    */}
        {/* ================================================================ */}
        {activeTab === 'admin' && isAdmin && (
          <div className="space-y-5 sm:space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-lg sm:text-xl font-bold text-[#0F294A]">
                    {isVi ? 'Quản trị Hệ thống Tổng VietSource' : 'VietSource Platform Admin CMS'}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-xs font-bold font-mono-num text-[#1D4ED8]">
                    {APP_VERSION}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  {isVi
                    ? 'Kiểm duyệt nhà máy Việt Nam, quản lý sản phẩm, phân xử tranh chấp ký quỹ, giám sát kiểm định QC và phân quyền tài khoản.'
                    : 'Audit Vietnamese factories, moderate products, arbitrate Escrow disputes, oversee QC reports, and manage platform RBAC.'}
                </p>
                <div className="text-[11px] text-slate-500">
                  {isVi
                    ? `${APP_EDITION_VI} · Phát hành ${APP_RELEASE_DATE}`
                    : `${APP_EDITION_EN} · Released ${APP_RELEASE_DATE}`}
                </div>
              </div>
              {!isProductionFirebase && <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () => seedCatalogAsAdmin(),
                    isVi
                      ? `Đã đồng bộ ${DEMO_SUPPLIERS.length} doanh nghiệp VN, ${DEMO_PRODUCTS.length} sản phẩm sỉ/lẻ, ${DEMO_RFQS.length} yêu cầu báo giá và 3 nhóm gom đơn lên hệ thống!`
                      : `Synced ${DEMO_SUPPLIERS.length} verified factories, ${DEMO_PRODUCTS.length} dual-channel products, ${DEMO_RFQS.length} RFQs, and 3 MOQ Group-Buy pools to live Firestore!`,
                  )
                }
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
              >
                <Database className="w-4 h-4" />
                {isVi ? 'Đồng bộ dữ liệu mẫu (Demo)' : 'Sync Demo Catalog'}
              </button>}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              <div className="p-4 sm:p-5">
                <span className="text-[11px] sm:text-xs text-slate-500">
                  {isVi ? 'Tổng giá trị giao dịch' : 'Total Escrow GMV'}
                </span>
                <div className="mt-1 text-base sm:text-xl font-bold font-mono-num text-slate-900">
                  {formatMoney(totalGmv, currency)}
                </div>
              </div>
              <div className="p-4 sm:p-5 border-l border-slate-200 lg:border-l-0">
                <span className="text-[11px] sm:text-xs text-slate-500">
                  {isVi ? 'Đang giữ tại Kho Ký Quỹ' : 'Held in Escrow Vault'}
                </span>
                <div className="mt-1 text-base sm:text-xl font-bold font-mono-num text-emerald-700">
                  {formatMoney(escrowHeldTotal, currency)}
                </div>
              </div>
              <div className="p-4 sm:p-5">
                <span className="text-[11px] sm:text-xs text-slate-500">
                  {isVi ? 'Nhà máy đã đăng ký' : 'Registered Factories'}
                </span>
                <div className="mt-1 text-base sm:text-xl font-bold font-mono-num text-slate-900">
                  {allSuppliers.length}
                </div>
              </div>
              <div className="p-4 sm:p-5 border-l border-slate-200 lg:border-l-0">
                <span className="text-[11px] sm:text-xs text-slate-500">
                  {isVi ? 'Tài khoản / Lịch QC' : 'Accounts / QC'}
                </span>
                <div className="mt-1 text-base sm:text-xl font-bold font-mono-num text-slate-900">
                  {allUsers.length} / {allQc.length}
                </div>
              </div>
            </div>

            {/* Platform-wide Export Analytics & Financial Report Export */}
            <Suspense fallback={<div className="p-4 text-xs text-slate-500 bg-white border border-slate-200 rounded-xl">{isVi ? 'Đang tải báo cáo toàn sàn...' : 'Loading platform analytics...'}</div>}>
              <ExportAnalyticsPanel
                orders={allOrders}
                title={isVi ? 'Phân tích Kim ngạch Toàn sàn & Báo cáo Tài chính' : 'Platform Export GMV & Financial Reports'}
                lang={lang}
                currency={currency}
              />
            </Suspense>

            {/* Supplier Verification */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#C2410C]" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi ? `Kiểm duyệt & Xếp hạng Nhà máy Việt Nam (${allSuppliers.length})` : `Vietnamese Factory Verification & Tiers (${allSuppliers.length})`}
                </h2>
              </div>
              <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">{isVi ? 'Công ty' : 'Company'}</th>
                      <th className="py-2 px-3 font-semibold">{isVi ? 'Tỉnh/Thành' : 'Province'}</th>
                      <th className="py-2 px-3 font-semibold">{isVi ? 'Trạng thái' : 'Status'}</th>
                      <th className="py-2 px-3 font-semibold">{isVi ? 'Hạng' : 'Tier'}</th>
                      <th className="py-2 pl-3 font-semibold text-right">{isVi ? 'Kiểm duyệt' : 'Governance'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {allSuppliers.map((sup) => (
                      <tr key={sup.id}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">{sup.companyName}</td>
                        <td className="py-2.5 px-3 text-slate-600">{sup.province}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-800">
                          {isVi
                            ? sup.status === 'verified'
                              ? 'Đã xác thực'
                              : sup.status === 'suspended'
                                ? 'Tạm khóa'
                                : 'Chờ duyệt'
                            : sup.status}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {isVi ? (sup.tier === 'gold_exporter' ? 'Nhà máy Vàng' : 'Xác thực') : sup.tier}
                        </td>
                        <td className="py-2.5 pl-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAction(
                                () =>
                                  moderateSupplierAsAdmin(
                                    sup.id,
                                    'verified' as SupplierStatus,
                                    'gold_exporter' as SupplierTier,
                                  ),
                                isVi ? `Đã cấp huy hiệu Nhà máy Vàng cho ${sup.companyName}.` : `Verified ${sup.companyName} as Gold Exporter.`,
                              )
                            }
                            className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded"
                          >
                            {isVi ? 'Duyệt Vàng' : 'Verify Gold'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAction(
                                () =>
                                  moderateSupplierAsAdmin(
                                    sup.id,
                                    'suspended' as SupplierStatus,
                                    sup.tier,
                                  ),
                                isVi ? `Đã tạm khóa ${sup.companyName}.` : `Suspended ${sup.companyName}.`,
                              )
                            }
                            className="px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded"
                          >
                            {isVi ? 'Tạm khóa' : 'Suspend'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Admin Trade Credit Limit Approval Queue (Net-30 / Net-60) */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#C2410C]" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi
                    ? `Phê duyệt Hạn mức Công nợ Trả chậm 30–60 ngày (${allCreditLines.length})`
                    : `Buyer Net-30 / Net-60 Trade Credit Approval Queue (${allCreditLines.length})`}
                </h2>
              </div>
              {allCreditLines.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {isVi
                    ? 'Chưa có doanh nghiệp nào gửi hồ sơ xin cấp hạn mức công nợ trả chậm.'
                    : 'No buyer trade credit applications submitted yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {allCreditLines.map((cl) => {
                    const draftLimit = adminCreditLimits[cl.id] ?? (cl.approvedLimitUsd || cl.requestedLimitUsd);
                    const draftTerm = adminCreditTerms[cl.id] ?? cl.termDays;
                    const draftNote = adminCreditNotes[cl.id] ?? cl.reviewNotes ?? '';
                    return (
                      <div key={cl.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900 text-sm">
                              {cl.companyName} ({cl.country})
                            </div>
                            <div className="text-slate-600">
                              {cl.buyerName} · {isVi ? 'MST:' : 'Tax ID:'}{' '}
                              <span className="font-mono-num">{cl.taxId}</span> ·{' '}
                              {isVi ? 'Nhập khẩu/năm:' : 'Annual:'} {cl.annualImportUsd}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-mono-num font-bold text-slate-900">
                              {isVi ? 'Đề xuất:' : 'Requested:'} {formatMoney(cl.requestedLimitUsd, currency)}
                            </div>
                            <span
                              className={`inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded border ${
                                cl.status === 'approved'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : cl.status === 'pending'
                                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                                    : 'bg-red-50 border-red-200 text-red-700'
                              }`}
                            >
                              {cl.status === 'approved'
                                ? isVi
                                  ? `Đã duyệt (${formatMoney(cl.approvedLimitUsd, currency)})`
                                  : `Approved (${formatMoney(cl.approvedLimitUsd, currency)})`
                                : cl.status === 'pending'
                                  ? isVi
                                    ? 'Chờ duyệt'
                                    : 'Pending'
                                  : isVi
                                    ? 'Từ chối'
                                    : 'Rejected'}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            type="number"
                            min={1000}
                            max={5000000}
                            step={1000}
                            value={draftLimit}
                            onChange={(e) =>
                              setAdminCreditLimits((prev) => ({ ...prev, [cl.id]: Number(e.target.value) }))
                            }
                            aria-label={isVi ? 'Hạn mức duyệt (USD)' : 'Approved Limit USD'}
                            className="sm:col-span-3 px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono-num"
                          />
                          <select
                            value={draftTerm}
                            onChange={(e) =>
                              setAdminCreditTerms((prev) => ({
                                ...prev,
                                [cl.id]: Number(e.target.value) as 30 | 60,
                              }))
                            }
                            className="sm:col-span-2 px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                          >
                            <option value={30}>{isVi ? '30 ngày' : 'Net-30'}</option>
                            <option value={60}>{isVi ? '60 ngày' : 'Net-60'}</option>
                          </select>
                          <input
                            type="text"
                            value={draftNote}
                            onChange={(e) =>
                              setAdminCreditNotes((prev) => ({ ...prev, [cl.id]: e.target.value }))
                            }
                            placeholder={isVi ? 'Ghi chú thẩm định...' : 'Review notes...'}
                            className="sm:col-span-3 px-2.5 py-1.5 border border-slate-300 rounded-lg"
                          />
                          <div className="sm:col-span-4 flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () =>
                                    reviewTradeCreditAsAdmin(cl.id, {
                                      approvedLimitUsd: draftLimit,
                                      usedLimitUsd: cl.usedLimitUsd,
                                      termDays: draftTerm,
                                      status: 'approved',
                                      reviewNotes:
                                        draftNote ||
                                        (isVi
                                          ? 'Đã thẩm định hồ sơ pháp lý và cấp hạn mức công nợ.'
                                          : 'Verified legal profile and approved trade credit line.'),
                                    }),
                                  isVi
                                    ? `Đã duyệt hạn mức ${formatMoney(draftLimit, currency)} (${draftTerm} ngày) cho ${cl.companyName}.`
                                    : `Approved ${formatMoney(draftLimit, currency)} (Net-${draftTerm}) for ${cl.companyName}.`,
                                )
                              }
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 whitespace-nowrap"
                            >
                              {isVi ? 'Duyệt hạn mức' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () =>
                                    reviewTradeCreditAsAdmin(cl.id, {
                                      approvedLimitUsd: 0,
                                      usedLimitUsd: cl.usedLimitUsd,
                                      termDays: draftTerm,
                                      status: 'rejected',
                                      reviewNotes:
                                        draftNote ||
                                        (isVi
                                          ? 'Cần bổ sung báo cáo tài chính hoặc lịch sử nhập khẩu.'
                                          : 'Requires additional financial statements or import history.'),
                                    }),
                                  isVi
                                    ? `Đã từ chối hồ sơ hạn mức của ${cl.companyName}.`
                                    : `Rejected credit application for ${cl.companyName}.`,
                                )
                              }
                              className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50 whitespace-nowrap"
                            >
                              {isVi ? 'Từ chối' : 'Reject'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Escrow Ledger & Arbitration */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi ? `Sổ cái Kho Ký Quỹ & Phân xử Tranh chấp (${allOrders.length})` : `Escrow Ledger & Dispute Arbitration (${allOrders.length})`}
                </h2>
              </div>
              {allOrders.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {isVi ? 'Chưa có đơn hàng ký quỹ nào được ghi nhận.' : 'No live Escrow orders recorded yet.'}
                </p>
              ) : (
                <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                  <table className="w-full text-left text-xs border-collapse min-w-[560px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3 font-semibold">{isVi ? 'Mã đơn' : 'Order'}</th>
                        <th className="py-2 px-3 font-semibold">{isVi ? 'Người mua → Nhà máy' : 'Buyer → Factory'}</th>
                        <th className="py-2 px-3 font-semibold text-right">{isVi ? 'Giá trị' : 'Amount'}</th>
                        <th className="py-2 px-3 font-semibold">{isVi ? 'Trạng thái ký quỹ' : 'Escrow State'}</th>
                        <th className="py-2 pl-3 font-semibold text-right">{isVi ? 'Xử lý' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {allOrders.map((ord) => {
                        const meta = orderStatusMeta(ord.status);
                        return (
                          <tr key={ord.id}>
                            <td className="py-2.5 pr-3 font-mono-num font-semibold text-slate-900">
                              {ord.orderCode}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">
                              <div>
                                {ord.buyerName} → {ord.supplierName}
                              </div>
                              {ord.disputeReason && (
                                <div className="text-red-700 font-medium">
                                  {isVi ? 'Khiếu nại:' : 'Dispute:'} {ord.disputeReason}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900">
                              {formatMoney(ord.totalUsd, currency)}
                            </td>
                            <td className={`py-2.5 px-3 font-semibold ${meta.colorClass}`}>
                              {meta.label}
                            </td>
                            <td className="py-2.5 pl-3 text-right space-x-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setInvoiceOrder(ord)}
                                className="px-2 py-1 text-xs font-semibold text-slate-700 bg-slate-100 rounded"
                              >
                                {isVi ? 'Hợp đồng' : 'PI'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setExportDocsOrder(ord)}
                                className="px-2 py-1 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded"
                              >
                                {isVi ? 'C/O · Đóng gói' : 'Export Docs'}
                              </button>
                              {ord.status !== 'completed' && ord.status !== 'refunded' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      runAction(
                                        () =>
                                          advanceEscrowOrder(ord, {
                                            type: 'admin_resolve',
                                            resolution: 'completed',
                                          }),
                                        isVi ? `Đã giải ngân đơn ${ord.orderCode}.` : `Released Escrow for ${ord.orderCode}.`,
                                      )
                                    }
                                    className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded"
                                  >
                                    {isVi ? 'Giải ngân' : 'Release'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      runAction(
                                        () =>
                                          advanceEscrowOrder(ord, {
                                            type: 'admin_resolve',
                                            resolution: 'refunded',
                                          }),
                                        isVi ? `Đã hoàn tiền ký quỹ cho ${ord.orderCode}.` : `Refunded Escrow for ${ord.orderCode}.`,
                                      )
                                    }
                                    className="px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded"
                                  >
                                    {isVi ? 'Hoàn tiền' : 'Refund'}
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Product Moderation */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-slate-600" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi ? `Kiểm duyệt Danh mục Sản phẩm (${allProducts.length})` : `Catalog Moderation (${allProducts.length})`}
                </h2>
              </div>
              <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                <table className="w-full text-left text-xs border-collapse min-w-[480px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">{isVi ? 'Sản phẩm' : 'Product'}</th>
                      <th className="py-2 px-3 font-semibold">{isVi ? 'Nhà máy' : 'Factory'}</th>
                      <th className="py-2 px-3 font-semibold">{isVi ? 'Trạng thái' : 'Status'}</th>
                      <th className="py-2 pl-3 font-semibold text-right">{isVi ? 'Thao tác' : 'Action'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {allProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 font-medium text-slate-900 max-w-[240px] truncate">{p.title}</td>
                        <td className="py-2.5 px-3 text-slate-600">{p.supplierName}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {isVi ? (p.status === 'active' ? 'Đang hiển thị' : 'Tạm ẩn') : p.status}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runAction(
                                () =>
                                  updateProductStatus(
                                    p.id,
                                    p.status === 'active' ? 'paused' : 'active',
                                    p.featured,
                                  ),
                                isVi ? `Đã cập nhật trạng thái cho ${p.title}.` : `Updated status for ${p.title}.`,
                              )
                            }
                            className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded hover:bg-slate-50"
                          >
                            {isVi ? (p.status === 'active' ? 'Tạm ẩn' : 'Mở bán') : p.status === 'active' ? 'Pause' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* RBAC Users */}
            <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-600" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi ? `Quản lý Tài khoản & Phân quyền Hệ thống (${allUsers.length})` : `RBAC User & Role Management (${allUsers.length})`}
                </h2>
              </div>
              <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                <table className="w-full text-left text-xs border-collapse min-w-[480px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">{isVi ? 'Người dùng' : 'User'}</th>
                      <th className="py-2 px-3 font-semibold">Email</th>
                      <th className="py-2 px-3 font-semibold">{isVi ? 'Vai trò hiện tại' : 'Current Role'}</th>
                      <th className="py-2 pl-3 font-semibold text-right">{isVi ? 'Cấp quyền' : 'Assign Role'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {allUsers.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">{u.displayName}</td>
                        <td className="py-2.5 px-3 text-slate-600">{u.email}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {isVi
                            ? u.role === 'admin'
                              ? 'Quản trị tổng'
                              : u.role === 'supplier_admin'
                                ? 'Quản trị nhà máy'
                                : 'Người mua'
                            : u.role}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          <select
                            disabled={busy || u.uid === user.uid}
                            value={u.role}
                            onChange={(e) =>
                              runAction(
                                () => updateUserRoleAsAdmin(u, e.target.value as UserRole),
                                isVi ? `Đã cập nhật vai trò cho ${u.email}.` : `Assigned ${e.target.value} role to ${u.email}.`,
                              )
                            }
                            className="px-2.5 py-1 text-xs border border-slate-300 rounded bg-white disabled:opacity-50"
                          >
                            <option value="buyer">{isVi ? 'Người mua' : 'buyer'}</option>
                            <option value="supplier_admin">{isVi ? 'Quản trị nhà máy' : 'supplier_admin'}</option>
                            <option value="admin">{isVi ? 'Quản trị tổng' : 'admin'}</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* V5.8–V5.9 Business Acceptance, Market Pilot & Control Center */}
            <Suspense fallback={<div className="p-4 text-xs text-slate-500 bg-white border border-slate-200 rounded-xl">{isVi ? 'Đang tải trung tâm kiểm soát...' : 'Loading control center...'}</div>}>
              <MarketPilotCenter
                lang={lang}
                suppliers={allSuppliers}
                products={allProducts}
                orders={allOrders}
                users={allUsers}
                rfqsCount={myRfqs.length}
                currentUid={user.uid}
                isAdmin={isAdmin}
                orgId={profile?.supplierId || 'admin_ops'}
              />
            </Suspense>
          </div>
        )}

        {/* V4.4 Smart Trade Room (12-stage unified transaction workspace) */}
        <Suspense fallback={<div className="p-4 text-xs text-slate-500 bg-white border border-slate-200 rounded-xl">{isVi ? 'Đang tải phòng giao dịch...' : 'Loading trade room...'}</div>}>
          <SmartTradeRoom
            orders={
              activeTab === 'admin'
                ? allOrders
                : activeTab === 'supplier'
                  ? mySupplierOrders
                  : myBuyerOrders
            }
            lang={lang}
            currency={currency}
            roleView={activeTab}
          />

          {/* V4.4 Growth, Membership Plans & Ecosystem Integration Adapters */}
          <GrowthMonetizationPanel
            lang={lang}
            suppliers={allSuppliers.length > 0 ? allSuppliers : mySuppliers}
            products={allProducts.length > 0 ? allProducts : myProducts}
            roleView={activeTab}
            userId={user.uid}
          />
        </Suspense>
      </div>

      {/* Book Pre-Shipment QC Inspection Modal */}
      {qcBookingOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isVi ? 'Đặt lịch kiểm định chất lượng trước xuất hàng' : 'Book Pre-Shipment QC'}
        >
          <form
            onSubmit={handleBookQc}
            className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-lg p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi ? 'Đặt lịch Kiểm định Chất lượng Trước Xuất' : 'Book Pre-Shipment QC Inspection'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQcBookingOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {isVi ? 'Đơn hàng:' : 'Order:'} <strong className="font-mono-num">{qcBookingOrder.orderCode}</strong> · {qcBookingOrder.supplierName}
            </p>

            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Đơn vị giám định độc lập tại Việt Nam' : 'Accredited Inspection Agency'}
              </span>
              <select
                value={qcAgency}
                onChange={(e) => setQcAgency(e.target.value as QcAgency)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {QC_AGENCIES.map((ag) => (
                  <option key={ag} value={ag}>
                    {ag}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Gói kiểm định chất lượng' : 'Inspection Scope'}
              </span>
              <select
                value={qcType}
                onChange={(e) => setQcType(e.target.value as QcInspectionType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="psi_aql_25">
                  {isVi ? `Kiểm định thành phẩm trước xuất (AQL 2.5) — ${formatMoney(298, currency)}` : `Pre-Shipment AQL 2.5 — ${formatMoney(298, currency)}`}
                </option>
                <option value="loading_supervision">
                  {isVi ? `Giám sát đóng container & niêm phong — ${formatMoney(248, currency)}` : `Container Loading Supervision — ${formatMoney(248, currency)}`}
                </option>
                <option value="during_production">
                  {isVi ? `Kiểm tra chất lượng giữa chuyền — ${formatMoney(268, currency)}` : `During Production Check — ${formatMoney(268, currency)}`}
                </option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Ngày kiểm định dự kiến' : 'Scheduled Inspection Date'}
              </span>
              <input
                type="date"
                required
                value={qcDate}
                onChange={(e) => setQcDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQcBookingOrder(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50"
              >
                {isVi ? 'Xác nhận đặt lịch kiểm định' : 'Confirm QC Booking'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Proforma Invoice Modal */}
      {invoiceOrder && (
        <Suspense fallback={null}>
          <ProformaInvoiceModal
            order={invoiceOrder}
            lang={lang}
            currency={currency}
            onClose={() => setInvoiceOrder(null)}
          />
        </Suspense>
      )}

      {/* Automated Export Documents Vault Modal */}
      {exportDocsOrder && (
        <Suspense fallback={null}>
          <ExportDocsVaultModal
            order={exportDocsOrder}
            lang={lang}
            currency={currency}
            onClose={() => setExportDocsOrder(null)}
          />
        </Suspense>
      )}

      {/* Live Trade Negotiation Chat Drawer */}
      {activeChatInquiry && (
        <Suspense fallback={null}>
          <TradeChatDrawer
            inquiry={activeChatInquiry}
            lang={lang}
            currency={currency}
            onClose={() => setActiveChatInquiry(null)}
            onOrderCreated={async (msg) => {
              setToast({ ok: true, text: msg });
              await onRefreshAll();
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
