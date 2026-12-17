import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  Bookmark,
  BookmarkCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Container,
  FileCheck2,
  Globe2,
  MessageSquare,
  Palette,
  Printer,
  QrCode,
  ShieldCheck,
  Ship,
  ShoppingBag,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  EscrowOrder,
  LangCode,
  ProductListing,
  QcInspection,
  SupplierStorefront,
  SupplierWatchlistItem,
  TourFocusArea,
  WatchlistTag,
} from '../types';
import { CATEGORY_LABELS, Dictionary, formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { useAuth } from '../context/AuthContext';
import {
  bookFactoryTour,
  createTradeInquiry,
  removeSupplierWatchlistItem,
  saveSupplierToWatchlist,
  updateSupplierWatchlistItem,
} from '../services/tradeService';
import { VietnamLogisticsMap } from './VietnamLogisticsMap';
import { TradeExpoHub } from './TradeExpoHub';
import { VesselSchedulePanel } from './VesselSchedulePanel';
import { computeFactoryTrustScorecard } from '../data/vesselSchedules';
import { STOREFRONT_THEMES } from './QuickStorefrontStudio';
import { matchesGlobalQuery } from '../lib/globalSearch';
import { VietnamCategoryDirectory } from './VietnamCategoryDirectory';
import { LclConsolidationHub } from './LclConsolidationHub';
import { DigitalPassportHub } from './DigitalPassportHub';
import { OemMockupStudio } from './OemMockupStudio';

type SuppliersSubTab = 'directory' | 'oem_studio' | 'expo' | 'vessels' | 'lcl' | 'passport' | 'watchlist';

interface SuppliersDirectoryViewProps {
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  mySuppliers?: SupplierStorefront[];
  orders?: EscrowOrder[];
  inspections?: QcInspection[];
  myWatchlist?: SupplierWatchlistItem[];
  selectedSupplierId: string | null;
  onSelectSupplier: (id: string | null) => void;
  onSelectProduct: (product: ProductListing) => void;
  onAddToRetailCart: (product: ProductListing, qty: number) => void;
  onOpenRfq?: () => void;
  onRefreshAll: () => Promise<void>;
  lang: LangCode;
  currency: CurrencyCode;
  t: Dictionary;
  searchQuery: string;
  onSearchQueryChange?: (q: string) => void;
  requestedSubTab?: SuppliersSubTab;
}

const AUDIT_ISSUERS = ['SGS Việt Nam', 'Intertek Việt Nam', 'TÜV Rheinland', 'Bureau Veritas'];

export function SuppliersDirectoryView({
  suppliers,
  products,
  mySuppliers = [],
  orders = [],
  inspections = [],
  myWatchlist = [],
  selectedSupplierId,
  onSelectSupplier,
  onSelectProduct,
  onAddToRetailCart,
  onOpenRfq,
  onRefreshAll,
  lang,
  currency,
  t,
  searchQuery,
  onSearchQueryChange,
  requestedSubTab,
}: SuppliersDirectoryViewProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [subTab, setSubTab] = useState<SuppliersSubTab>(requestedSubTab || 'directory');

  useEffect(() => {
    if (requestedSubTab) {
      setSubTab(requestedSubTab);
    }
  }, [requestedSubTab]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [editingWatchNotes, setEditingWatchNotes] = useState<Record<string, string>>({});
  const [editingWatchTarget, setEditingWatchTarget] = useState<Record<string, number>>({});
  const [editingWatchTag, setEditingWatchTag] = useState<Record<string, WatchlistTag>>({});
  const [editingWatchAlert, setEditingWatchAlert] = useState<Record<string, boolean>>({});

  // Digital Showroom / Printable Capability Sheet modal
  const [showShowroomModal, setShowShowroomModal] = useState(false);

  // Video Factory Tour modal state
  const [showTourModal, setShowTourModal] = useState(false);
  const [tourDate, setTourDate] = useState('2026-12-22');
  const [tourSlot, setTourSlot] = useState('14:00 giờ VN (07:00 UTC)');
  const [tourFocus, setTourFocus] = useState<TourFocusArea>('production_line');
  const [tourNotes, setTourNotes] = useState('');

  const activeSupplier = selectedSupplierId
    ? suppliers.find((s) => s.id === selectedSupplierId) || null
    : null;

  const findWatchItem = (supplierId: string) =>
    myWatchlist.find((w) => w.supplierId === supplierId) || null;

  const handleToggleWatchlist = async (supplier: SupplierStorefront) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setSending(true);
    setNotice(null);
    try {
      const existing = findWatchItem(supplier.id);
      if (existing) {
        await removeSupplierWatchlistItem(existing.id);
        setNotice({
          ok: true,
          text: isVi
            ? `Đã gỡ ${supplier.companyName} khỏi sổ tay nhà cung cấp yêu thích.`
            : `Removed ${supplier.companyName} from your watchlist.`,
        });
      } else {
        await saveSupplierToWatchlist({
          supplier,
          tag: 'priority',
          privateNotes: '',
          priceAlertEnabled: true,
          targetFobUsd: 0,
        });
        setNotice({
          ok: true,
          text: isVi
            ? `Đã lưu ${supplier.companyName} vào Sổ tay nhà cung cấp yêu thích!`
            : `Saved ${supplier.companyName} to your Supplier Watchlist!`,
        });
      }
      await onRefreshAll();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : isVi ? 'Không cập nhật được sổ tay.' : 'Watchlist update failed.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleSaveWatchEntry = async (item: SupplierWatchlistItem) => {
    setSending(true);
    setNotice(null);
    try {
      await updateSupplierWatchlistItem(item.id, {
        tag: editingWatchTag[item.id] ?? item.tag,
        privateNotes: editingWatchNotes[item.id] ?? item.privateNotes,
        priceAlertEnabled: editingWatchAlert[item.id] ?? item.priceAlertEnabled,
        targetFobUsd: editingWatchTarget[item.id] ?? item.targetFobUsd,
      });
      setNotice({
        ok: true,
        text: isVi ? `Đã lưu ghi chú & cảnh báo giá cho ${item.supplierName}.` : `Saved notes & alert for ${item.supplierName}.`,
      });
      await onRefreshAll();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : isVi ? 'Lưu thất bại.' : 'Update failed.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleDirectFactoryMessage = async (supplier: SupplierStorefront) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (supplier.isDemo) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Xưởng đang dùng dữ liệu mẫu. Hãy vào Quản trị Hệ thống nhấn "Đồng bộ dữ liệu mẫu lên hệ thống" để mở Phòng Đàm phán trực tiếp.'
          : 'Sync the showcase catalog to Firestore in Admin CMS first to message showcase factories.',
      });
      return;
    }
    if (subject.trim().length < 2 || message.trim().length < 5) {
      setNotice({
        ok: false,
        text: isVi ? 'Vui lòng nhập tiêu đề và nội dung trao đổi.' : 'Enter subject and message.',
      });
      return;
    }
    setSending(true);
    setNotice(null);
    try {
      await createTradeInquiry({
        buyerName: profile?.displayName || user.displayName || (isVi ? 'Khách mua hàng' : 'Global Buyer'),
        supplierId: supplier.id,
        supplierOwnerUid: supplier.ownerUid,
        supplierName: supplier.companyName,
        productId: '',
        productTitle: isVi ? 'Yêu cầu tìm nguồn nhà máy trực tiếp' : 'General Factory Sourcing Inquiry',
        subject,
        message,
      });
      setSubject('');
      setMessage('');
      setNotice({
        ok: true,
        text: isVi
          ? 'Đã mở Phòng Đàm phán trực tiếp với nhà máy! Mở mục Quản trị -> Tài khoản Người mua để nhắn tin.'
          : 'Live Trade Room opened with the factory storefront admin! Open Console to chat.',
      });
      await onRefreshAll();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : isVi ? 'Không gửi được yêu cầu.' : 'Failed to send inquiry.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleBookTour = async (e: React.FormEvent, supplier: SupplierStorefront) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (supplier.isDemo) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Hãy vào Quản trị Hệ thống nhấn "Đồng bộ dữ liệu mẫu lên hệ thống" để đặt lịch tham quan trực tuyến nhà máy.'
          : 'Sync showcase factories to Firestore in Admin CMS first to book a live video tour.',
      });
      setShowTourModal(false);
      return;
    }
    setSending(true);
    setNotice(null);
    try {
      await bookFactoryTour({
        buyerName: profile?.displayName || user.displayName || (isVi ? 'Khách mua hàng' : 'Global Buyer'),
        buyerCountry: profile?.country || (isVi ? 'Việt Nam' : 'International'),
        supplier,
        preferredDate: tourDate,
        preferredSlot: tourSlot,
        focusArea: tourFocus,
        notes: tourNotes,
      });
      setShowTourModal(false);
      setTourNotes('');
      setNotice({
        ok: true,
        text: isVi
          ? `Đã đặt lịch tham quan trực tuyến dây chuyền ${supplier.companyName} vào ${tourDate} (${tourSlot})!`
          : `Booked Live Video Factory Tour with ${supplier.companyName} for ${tourDate} (${tourSlot})!`,
      });
      await onRefreshAll();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : isVi ? 'Không đặt được lịch tham quan.' : 'Could not schedule factory tour.',
      });
    } finally {
      setSending(false);
    }
  };

  if (activeSupplier) {
    const supProducts = products.filter((p) => p.supplierId === activeSupplier.id);
    const scorecard = computeFactoryTrustScorecard(activeSupplier, orders, inspections);
    const watchItem = findWatchItem(activeSupplier.id);
    const customTheme = activeSupplier.themePreset
      ? STOREFRONT_THEMES[activeSupplier.themePreset]
      : null;

    return (
      <div className="space-y-6 sm:space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              onSelectSupplier(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            {isVi ? 'Quay lại danh bạ nhà máy Việt Nam' : 'Back to Vietnam Factory Directory'}
          </button>

          <button
            type="button"
            disabled={sending}
            onClick={() => handleToggleWatchlist(activeSupplier)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              watchItem
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
            }`}
          >
            {watchItem ? <BookmarkCheck className="w-3.5 h-3.5 text-[#C2410C]" /> : <Bookmark className="w-3.5 h-3.5" />}
            {watchItem
              ? isVi
                ? 'Đã lưu trong sổ tay'
                : 'Saved in Watchlist'
              : isVi
                ? 'Lưu vào sổ tay yêu thích'
                : 'Save to Watchlist'}
          </button>
        </div>

        {notice && (
          <div
            className={`p-3.5 sm:p-4 rounded-xl text-xs font-medium flex items-center gap-2 border ${
              notice.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice.text}</span>
          </div>
        )}

        {/* Custom Branded Storefront Banner Strip (if decorated in Quick Storefront Studio) */}
        {customTheme && (
          <div className={`${customTheme.bgClass} ${customTheme.textClass} rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-2`}>
            <div className="text-xs sm:text-sm font-semibold">
              {activeSupplier.tagline || activeSupplier.companyName}
            </div>
            <span className={`text-xs font-medium ${customTheme.accentClass}`}>
              {activeSupplier.certifications.slice(0, 3).join(' · ')}
            </span>
          </div>
        )}

        {/* Company Storefront Header */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 h-52 sm:h-64 lg:h-auto lg:min-h-[260px] bg-slate-100">
            <SafeImage
              src={activeSupplier.coverImage}
              alt={activeSupplier.companyName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-4 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  {activeSupplier.tier === 'gold_exporter'
                    ? isVi
                      ? 'Nhà máy Xuất khẩu Vàng'
                      : 'Gold Export Manufacturer'
                    : isVi
                      ? 'Nhà máy Việt Nam đã kiểm định'
                      : 'Verified Vietnam Factory'}{' '}
                  · {isVi ? 'Thành lập' : 'Est.'} {activeSupplier.yearEstablished} · {activeSupplier.province}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowShowroomModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#C2410C]" />
                    {isVi ? 'Phòng trưng bày số & Hồ sơ in' : 'Digital Showroom / PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        signInWithGoogle();
                        return;
                      }
                      setShowTourModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] transition-colors whitespace-nowrap"
                  >
                    <Video className="w-3.5 h-3.5" />
                    {isVi ? 'Đặt lịch thăm xưởng trực tuyến' : 'Book Live Video Tour'}
                  </button>
                </div>
              </div>
              <h1 className="text-xl sm:text-3xl font-bold text-slate-900 leading-tight">
                {activeSupplier.companyName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{activeSupplier.description}</p>
              <p className="text-xs text-slate-500">
                {activeSupplier.industrialZone} · {activeSupplier.certifications.join(' · ')}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-4 border-t border-slate-200 text-xs">
              <div>
                <span className="text-slate-500 block">{isVi ? 'Kim ngạch năm' : 'Annual Export'}</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {activeSupplier.annualExportUsd}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">{isVi ? 'Quy mô nhân sự' : 'Workforce'}</span>
                <span className="font-semibold text-slate-900">{activeSupplier.employeeRange}</span>
              </div>
              <div>
                <span className="text-slate-500 block">{isVi ? 'Tỷ lệ phản hồi' : 'Response Rate'}</span>
                <span className="font-mono-num font-semibold text-emerald-700">
                  {activeSupplier.responseRatePct}%
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">{isVi ? 'Cảng xuất chính' : 'Export Ports'}</span>
                <span className="font-semibold text-slate-900">
                  {activeSupplier.exportPorts.join(', ')}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Multi-Dimensional Factory Trust Scorecard */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                {isVi ? scorecard.overallGradeVi : scorecard.overallGradeEn}
              </div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {isVi ? 'Hồ sơ đánh giá tín nhiệm đa chiều của nhà máy' : 'Multi-Dimensional Factory Trust Scorecard'}
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono-num">
              {isVi ? `${scorecard.yearsExporting} năm kinh nghiệm xuất khẩu` : `${scorecard.yearsExporting} yrs export history`}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <span className="text-slate-500 block">{isVi ? 'Giao hàng đúng hẹn' : 'On-Time Delivery'}</span>
              <div className="text-lg font-bold font-mono-num text-emerald-700">{scorecard.onTimeDeliveryPct}%</div>
              <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${scorecard.onTimeDeliveryPct}%` }} />
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <span className="text-slate-500 block">{isVi ? 'Tốc độ phản hồi TB' : 'Avg Response Speed'}</span>
              <div className="text-lg font-bold font-mono-num text-slate-900">
                &lt; {scorecard.avgResponseHours} {isVi ? 'giờ' : 'hrs'}
              </div>
              <div className="text-[11px] text-slate-500">
                {isVi ? 'Trong giờ làm việc Việt Nam' : 'During Vietnam business hours'}
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <span className="text-slate-500 block">{isVi ? 'Tỷ lệ khách đặt lại đơn' : 'Buyer Reorder Rate'}</span>
              <div className="text-lg font-bold font-mono-num text-[#C2410C]">{scorecard.reorderRatePct}%</div>
              <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-[#C2410C] rounded-full" style={{ width: `${scorecard.reorderRatePct}%` }} />
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <span className="text-slate-500 block">{isVi ? 'Tỷ lệ đạt kiểm định QC' : 'Pre-Shipment QC Pass'}</span>
              <div className="text-lg font-bold font-mono-num text-emerald-700">{scorecard.qcPassRatePct}%</div>
              <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${scorecard.qcPassRatePct}%` }} />
              </div>
            </div>
          </div>
        </section>

        {/* Free OpenStreetMap Industrial Corridor for This Factory */}
        <VietnamLogisticsMap
          suppliers={[activeSupplier]}
          focusedSupplier={activeSupplier}
          lang={lang}
          currency={currency}
        />

        {/* Deep Factory Audit Dossier & Verified Certificate Registry */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <FileCheck2 className="w-4 h-4" />
                {isVi ? 'Hồ sơ kiểm định thực địa tại Việt Nam' : 'On-Site Vietnam Factory Audit Dossier'}
              </div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {isVi
                  ? 'Chứng chỉ tuân thủ & Năng lực dây chuyền sản xuất'
                  : 'Verified Compliance Certificates & Production Capability'}
              </h2>
            </div>
            <span className="text-[11px] sm:text-xs font-mono-num text-slate-500">
              {isVi
                ? `Kiểm định gần nhất: Quý 4/2026 · ${activeSupplier.province}`
                : `Last On-Site Inspection: Q4 2026 · ${activeSupplier.province}`}
            </span>
          </div>

          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left text-xs border-collapse min-w-[520px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">{isVi ? 'Tiêu chuẩn chứng nhận' : 'Certification Standard'}</th>
                  <th className="py-2 px-3 font-semibold">{isVi ? 'Đơn vị kiểm định' : 'Auditing Body'}</th>
                  <th className="py-2 px-3 font-semibold font-mono-num">{isVi ? 'Mã chứng chỉ' : 'Certificate Ref'}</th>
                  <th className="py-2 px-3 font-semibold font-mono-num">{isVi ? 'Hiệu lực đến' : 'Valid Through'}</th>
                  <th className="py-2 pl-3 font-semibold text-right">{isVi ? 'Trạng thái' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {activeSupplier.certifications.map((cert, i) => (
                  <tr key={cert}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{cert}</td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {AUDIT_ISSUERS[i % AUDIT_ISSUERS.length]}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-700">
                      VN-{activeSupplier.yearEstablished}-{(i + 1) * 408}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-700">31/12/2028</td>
                    <td className="py-2.5 pl-3 text-right font-semibold text-emerald-700 whitespace-nowrap">
                      {isVi ? 'Còn hiệu lực' : 'Verified Active'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Storefront Products (B2B + Linked VietExpress Retail) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {isVi
                ? `Danh mục sản phẩm của nhà máy (${supProducts.length})`
                : `Factory Catalog (${supProducts.length})`}
            </h2>
            {activeSupplier.retailEnabled && (
              <span className="text-xs font-medium text-[#C2410C]">
                {isVi ? 'Đã liên kết kênh bán lẻ VietExpress' : 'VietExpress Retail Channel Linked'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {supProducts.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100">
                  <SafeImage src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-slate-900 line-clamp-2">{p.title}</h3>
                    <p className="text-xs font-mono-num text-slate-600">
                      {isVi ? 'Giá xuất' : 'FOB'} {formatMoney(p.fobPriceMinUsd, currency)}–{formatMoney(p.fobPriceMaxUsd, currency)} · {isVi ? 'Tối thiểu' : 'MOQ'} {p.moq} {p.unit}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(p)}
                      className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] transition-colors"
                    >
                      {t.viewDetails}
                    </button>
                    {p.channel !== 'b2b' && (
                      <button
                        type="button"
                        onClick={() => onAddToRetailCart(p, 1)}
                        className="inline-flex items-center gap-1 py-2 px-3 text-xs font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {formatMoney(p.retailPriceUsd, currency)}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Direct Factory Admin Inquiry Box */}
        <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#C2410C]" />
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              {isVi
                ? `Mở Phòng Đàm phán trực tiếp với ${activeSupplier.companyName}`
                : `Open Live Negotiation Room with ${activeSupplier.companyName}`}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={
                isVi
                  ? 'Tiêu đề trao đổi (VD: Xin báo giá gia công & chứng nhận xuất xứ C/O)'
                  : 'Inquiry subject (e.g. OEM factory audit / C/O Form EUR.1 contract)'
              }
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            />
            <div className="flex items-center text-xs text-slate-500">
              <Globe2 className="w-4 h-4 mr-2 shrink-0" />
              {isVi
                ? 'Kết nối thẳng phòng kinh doanh xuất khẩu · Phản hồi trung bình dưới 4 giờ làm việc'
                : 'Direct factory export desk · Avg response under 4 business hours'}
            </div>
          </div>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              isVi
                ? 'Chia sẻ quy cách kỹ thuật, số lượng dự kiến, chứng chỉ yêu cầu và cảng giao hàng...'
                : 'Share product specifications, target volume, certifications needed, and destination port...'
            }
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
          />
          <button
            type="button"
            disabled={sending}
            onClick={() => handleDirectFactoryMessage(activeSupplier)}
            className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
          >
            {t.sendInquiry}
          </button>
        </section>

        {/* Gold Exporter Digital Showroom & Printable Capability Profile Modal */}
        {showShowroomModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label={isVi ? 'Phòng trưng bày số nhà máy' : 'Factory Digital Showroom'}
          >
            <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-4xl max-h-[92vh] overflow-y-auto">
              <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 print:hidden">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#C2410C]">
                    {isVi ? 'Triển lãm Số Nhà máy Vàng' : 'Gold Exporter Digital Showroom'}
                  </div>
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {activeSupplier.companyName}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {isVi ? 'In / Lưu hồ sơ PDF' : 'Print / Save PDF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowShowroomModal(false)}
                    className="p-1.5 text-slate-500 hover:text-slate-900"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pb-6 border-b border-slate-200">
                  <div className="sm:col-span-5 aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                    <SafeImage
                      src={activeSupplier.coverImage}
                      alt={activeSupplier.companyName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-7 space-y-2.5">
                    <div className="text-xs font-semibold text-emerald-700">
                      {isVi ? 'HỒ SƠ NĂNG LỰC NHÀ SẢN XUẤT VIỆT NAM' : 'VIETNAM MANUFACTURER CAPABILITY PROFILE'}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                      {activeSupplier.companyName}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {activeSupplier.description}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700 pt-1">
                      <span><strong>{isVi ? 'Khu công nghiệp:' : 'Zone:'}</strong> {activeSupplier.industrialZone}</span>
                      <span><strong>{isVi ? 'Tỉnh/Thành:' : 'Province:'}</strong> {activeSupplier.province}</span>
                      <span><strong>{isVi ? 'Năm thành lập:' : 'Est.:'}</strong> {activeSupplier.yearEstablished}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="text-slate-500 block">{isVi ? 'Kim ngạch xuất khẩu' : 'Annual Export'}</span>
                    <span className="text-sm font-bold font-mono-num text-slate-900">{activeSupplier.annualExportUsd}</span>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="text-slate-500 block">{isVi ? 'Quy mô lao động' : 'Workforce'}</span>
                    <span className="text-sm font-bold text-slate-900">{activeSupplier.employeeRange}</span>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="text-slate-500 block">{isVi ? 'Gia công theo yêu cầu' : 'Custom OEM/ODM'}</span>
                    <span className="text-sm font-bold text-emerald-700">
                      {activeSupplier.oemOdm ? (isVi ? 'Đáp ứng đầy đủ' : 'Full Support') : (isVi ? 'Theo danh mục' : 'Standard')}
                    </span>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="text-slate-500 block">{isVi ? 'Cảng xuất khẩu' : 'Export Ports'}</span>
                    <span className="text-sm font-bold text-slate-900">{activeSupplier.exportPorts.join(', ')}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    {isVi ? 'Chứng chỉ kiểm định & Sản phẩm chủ lực' : 'Verified Certifications & Featured Export Lines'}
                  </h3>
                  <div className="text-xs text-slate-800 font-medium">
                    {activeSupplier.certifications.join('  ·  ')}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {supProducts.map((p) => (
                      <div key={p.id} className="flex gap-3 p-3 border border-slate-200 rounded-lg">
                        <SafeImage
                          src={p.imageUrl}
                          alt={p.title}
                          className="w-16 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                        />
                        <div className="min-w-0 text-xs space-y-1">
                          <div className="font-bold text-slate-900 line-clamp-2">{p.title}</div>
                          <div className="font-mono-num text-[#C2410C] font-semibold">
                            {formatMoney(p.fobPriceMinUsd, currency)} – {formatMoney(p.fobPriceMaxUsd, currency)}
                          </div>
                          <div className="text-slate-500 font-mono-num">
                            {isVi ? 'Đặt tối thiểu' : 'MOQ'}: {p.moq} {p.unit} · {isVi ? 'Mã HS' : 'HS'} {p.hsCode}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Book Live Video Factory Tour Modal */}
        {showTourModal && (
          <div
            className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={isVi ? 'Đặt lịch tham quan xưởng trực tuyến' : 'Book Live Video Factory Tour'}
          >
            <form
              onSubmit={(e) => handleBookTour(e, activeSupplier)}
              className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-lg p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#C2410C]" />
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    {isVi ? 'Đặt lịch tham quan xưởng trực tuyến' : 'Schedule Live Video Factory Tour'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTourModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isVi ? (
                  <>
                    Xem trực tiếp dây chuyền của <strong>{activeSupplier.companyName}</strong> ({activeSupplier.industrialZone}) qua cuộc gọi hình ảnh độ nét cao cùng quản lý xuất khẩu nhà máy.
                  </>
                ) : (
                  <>
                    Inspect <strong>{activeSupplier.companyName}</strong> ({activeSupplier.industrialZone}) live via HD camera walk-through with the factory export manager.
                  </>
                )}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label>
                  <span className="font-medium text-slate-700 block mb-1">
                    {isVi ? 'Ngày mong muốn' : 'Preferred Date'}
                  </span>
                  <input
                    type="date"
                    required
                    value={tourDate}
                    onChange={(e) => setTourDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-num"
                  />
                </label>
                <label>
                  <span className="font-medium text-slate-700 block mb-1">
                    {isVi ? 'Khung giờ (Giờ Việt Nam)' : 'Time Slot (Vietnam ICT)'}
                  </span>
                  <select
                    value={tourSlot}
                    onChange={(e) => setTourSlot(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="09:30 giờ VN (02:30 UTC)">
                      {isVi ? '09:30 giờ VN (Châu Á / Úc)' : '09:30 ICT (02:30 UTC · Asia/AU)'}
                    </option>
                    <option value="14:00 giờ VN (07:00 UTC)">
                      {isVi ? '14:00 giờ VN (Sáng Châu Âu)' : '14:00 ICT (07:00 UTC · EU Morning)'}
                    </option>
                    <option value="20:00 giờ VN (13:00 UTC)">
                      {isVi ? '20:00 giờ VN (Sáng Bờ Đông Mỹ)' : '20:00 ICT (13:00 UTC · US East)'}
                    </option>
                  </select>
                </label>
              </div>

              <label className="block text-xs">
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Khu vực cần kiểm tra trực tiếp' : 'Inspection Focus Area'}
                </span>
                <select
                  value={tourFocus}
                  onChange={(e) => setTourFocus(e.target.value as TourFocusArea)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="production_line">
                    {isVi ? 'Dây chuyền sản xuất & Hệ thống máy móc' : 'Production Line & Machinery Walk-Through'}
                  </option>
                  <option value="qc_lab">
                    {isVi ? 'Phòng kiểm nghiệm chất lượng & Kho nguyên liệu' : 'QC Testing Lab & Raw Materials Warehouse'}
                  </option>
                  <option value="container_loading">
                    {isVi ? 'Khu vực đóng gói xuất khẩu & Đóng container' : 'Export Packaging & Container Loading Bay'}
                  </option>
                  <option value="sample_showroom">
                    {isVi ? 'Phòng trưng bày hàng mẫu & Gia công nhãn riêng' : 'OEM / Private Label Sample Showroom'}
                  </option>
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Danh mục kiểm tra / Yêu cầu đặc biệt' : 'Audit Checklist / Special Questions'}
                </span>
                <textarea
                  rows={3}
                  value={tourNotes}
                  onChange={(e) => setTourNotes(e.target.value)}
                  placeholder={
                    isVi
                      ? 'Liệt kê máy móc, chứng chỉ gốc hoặc mẫu sản phẩm bạn muốn xem trực tiếp...'
                      : 'List specific machines, certificates, or product samples you want to view live...'
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTourModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600"
                >
                  {isVi ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
                >
                  {isVi ? 'Gửi lịch hẹn thăm xưởng' : 'Request Live Tour'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  }

  const filtered = suppliers.filter((s) => {
    if (!searchQuery.trim()) return true;
    return matchesGlobalQuery(searchQuery, [
      s.companyName,
      s.province,
      s.industrialZone,
      s.description,
      s.tagline,
      CATEGORY_LABELS.vi[s.mainCategory],
      CATEGORY_LABELS.en[s.mainCategory],
      ...s.certifications,
      ...s.exportPorts,
    ]);
  });

  return (
    <div className="space-y-6 sm:space-y-7">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <section className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#1D4ED8]">
            {isVi ? 'Hệ sinh thái kết nối nhà máy, logistics LCL & truy xuất QR' : 'Verified Vietnam Supply Chain, LCL & Traceability Hub'}
          </p>
          <h1 className="text-xl sm:text-3xl font-bold text-[#0F294A]">{t.suppliersHeroTitle}</h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{t.suppliersHeroSub}</p>
        </section>

        {/* 6-Tab Trade Connection Hub Switcher */}
        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl overflow-x-auto shrink-0 shadow-xs">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              subTab === 'directory' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            {isVi ? 'Danh bạ nhà máy' : 'Factories'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('oem_studio')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              subTab === 'oem_studio' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            {isVi ? 'Phòng mẫu OEM 3D' : 'OEM 3D Studio'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('lcl')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              subTab === 'lcl' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
            }`}
          >
            <Container className="w-3.5 h-3.5" />
            {isVi ? 'Ghép Container LCL' : 'LCL Pools'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('passport')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              subTab === 'passport' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            {isVi ? 'Hộ chiếu QR · CBAM' : 'QR Passport'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('expo')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              subTab === 'expo' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            {isVi ? 'Hội chợ 1-1' : 'Online Expo'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('vessels')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              subTab === 'vessels' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
            }`}
          >
            <Ship className="w-3.5 h-3.5" />
            {isVi ? 'Lịch tàu' : 'Vessels'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('watchlist')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              subTab === 'watchlist' ? 'bg-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#0F294A]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            {isVi ? `Sổ tay (${myWatchlist.length})` : `Watchlist (${myWatchlist.length})`}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 border ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {subTab === 'oem_studio' && (
        <OemMockupStudio
          mySuppliers={mySuppliers}
          lang={lang}
          currency={currency}
          onRfqCreated={onRefreshAll}
        />
      )}

      {subTab === 'lcl' && (
        <LclConsolidationHub lang={lang} currency={currency} />
      )}

      {subTab === 'passport' && (
        <DigitalPassportHub
          suppliers={suppliers}
          products={products}
          mySuppliers={mySuppliers}
          lang={lang}
        />
      )}

      {subTab === 'expo' && (
        <TradeExpoHub
          suppliers={suppliers}
          products={products}
          lang={lang}
          currency={currency}
          onSelectSupplier={(id) => onSelectSupplier(id)}
          onSelectProduct={onSelectProduct}
          onRefreshAll={onRefreshAll}
        />
      )}

      {subTab === 'vessels' && (
        <VesselSchedulePanel
          lang={lang}
          currency={currency}
          onRequestRfqWithRoute={onOpenRfq}
        />
      )}

      {subTab === 'watchlist' && (
        <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {isVi
                ? 'Sổ tay nhà cung cấp yêu thích & Theo dõi giá nguyên liệu'
                : 'Saved Supplier Sourcing Notebook & FOB Price Watch'}
            </h2>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Gắn nhãn phân loại nội bộ, lưu ghi chú thương lượng riêng tư và đặt ngưỡng giá FOB mục tiêu cho từng nhà máy.'
                : 'Tag factories internally, store private sourcing notes, and configure target FOB price alerts.'}
            </p>
          </div>

          {!user ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-slate-500">
                {isVi ? 'Đăng nhập để đồng bộ sổ tay nhà cung cấp yêu thích trên mọi thiết bị.' : 'Sign in to sync your saved supplier notebook.'}
              </p>
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg"
              >
                {t.signIn}
              </button>
            </div>
          ) : myWatchlist.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 space-y-2">
              <p>
                {isVi
                  ? 'Chưa có nhà máy nào trong sổ tay. Quay lại "Danh bạ nhà máy" và nhấn biểu tượng Lưu trên nhà xưởng bạn quan tâm.'
                  : 'No factories saved yet. Click Save on any verified factory in the Directory.'}
              </p>
              <button
                type="button"
                onClick={() => setSubTab('directory')}
                className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200"
              >
                {isVi ? 'Mở danh bạ nhà máy' : 'Browse Factories'}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {myWatchlist.map((item) => {
                const tagVal = editingWatchTag[item.id] ?? item.tag;
                const noteVal = editingWatchNotes[item.id] ?? item.privateNotes;
                const alertVal = editingWatchAlert[item.id] ?? item.priceAlertEnabled;
                const targetVal = editingWatchTarget[item.id] ?? item.targetFobUsd;
                return (
                  <div key={item.id} className="py-4 first:pt-1 last:pb-0 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => onSelectSupplier(item.supplierId)}
                          className="text-sm font-bold text-slate-900 hover:text-[#C2410C] text-left"
                        >
                          {item.supplierName}
                        </button>
                        <div className="text-xs text-slate-500">
                          {CATEGORY_LABELS[lang][item.mainCategory]} · {item.supplierProvince}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectSupplier(item.supplierId)}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200"
                        >
                          {isVi ? 'Xem nhà máy' : 'Open Factory'}
                        </button>
                        <button
                          type="button"
                          disabled={sending}
                          onClick={async () => {
                            await removeSupplierWatchlistItem(item.id);
                            await onRefreshAll();
                          }}
                          aria-label={isVi ? 'Xóa khỏi sổ tay' : 'Remove'}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                      <select
                        value={tagVal}
                        onChange={(e) =>
                          setEditingWatchTag((p) => ({ ...p, [item.id]: e.target.value as WatchlistTag }))
                        }
                        className="sm:col-span-3 px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="priority">{isVi ? 'Ưu tiên đặt hàng' : 'Priority Sourcing'}</option>
                        <option value="evaluating">{isVi ? 'Đang đánh giá mẫu' : 'Evaluating Samples'}</option>
                        <option value="strategic_partner">{isVi ? 'Đối tác lâu dài' : 'Strategic Partner'}</option>
                        <option value="price_watch">{isVi ? 'Theo dõi giá nguyên liệu' : 'Raw Material Watch'}</option>
                      </select>

                      <input
                        type="text"
                        value={noteVal}
                        onChange={(e) =>
                          setEditingWatchNotes((p) => ({ ...p, [item.id]: e.target.value }))
                        }
                        placeholder={isVi ? 'Ghi chú nội bộ: năng lực xưởng, mức giá đàm phán...' : 'Private sourcing notes...'}
                        className="sm:col-span-5 px-3 py-2 border border-slate-300 rounded-lg"
                      />

                      <div className="sm:col-span-4 flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer text-slate-700">
                          <input
                            type="checkbox"
                            checked={alertVal}
                            onChange={(e) =>
                              setEditingWatchAlert((p) => ({ ...p, [item.id]: e.target.checked }))
                            }
                            className="accent-[#C2410C]"
                          />
                          <Bell className="w-3.5 h-3.5 text-[#C2410C]" />
                          <span>{isVi ? 'Mục tiêu:' : 'Target:'}</span>
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={targetVal}
                          onChange={(e) =>
                            setEditingWatchTarget((p) => ({ ...p, [item.id]: Number(e.target.value) || 0 }))
                          }
                          placeholder="USD"
                          className="w-20 px-2 py-1.5 border border-slate-300 rounded-lg font-mono-num"
                        />
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() => handleSaveWatchEntry(item)}
                          className="px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] whitespace-nowrap"
                        >
                          {isVi ? 'Lưu' : 'Save'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {subTab === 'directory' && (
        <>
          {/* Find Vietnam Suppliers by Category (3-Sector Mega Directory) */}
          <VietnamCategoryDirectory
            lang={lang}
            onSelectQuery={(q) => onSearchQueryChange?.(q)}
            onOpenVessels={() => setSubTab('vessels')}
            onOpenExpo={() => setSubTab('expo')}
            onOpenRfq={onOpenRfq}
          />

          {/* Free Interactive Vietnam Industrial Clusters & Export Ports Map */}
          <VietnamLogisticsMap
            suppliers={filtered.length > 0 ? filtered : suppliers}
            onSelectSupplier={(id) => onSelectSupplier(id)}
            lang={lang}
            currency={currency}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {filtered.map((sup) => {
              const count = products.filter((p) => p.supplierId === sup.id).length;
              const score = computeFactoryTrustScorecard(sup, orders, inspections);
              const isSaved = Boolean(findWatchItem(sup.id));
              return (
                <article
                  key={sup.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row"
                >
                  <div className="sm:w-44 h-44 sm:h-auto bg-slate-100 shrink-0">
                    <SafeImage
                      src={sup.coverImage}
                      alt={sup.companyName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-emerald-700 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {sup.tier === 'gold_exporter'
                            ? isVi
                              ? 'Nhà máy Vàng'
                              : 'Gold Exporter'
                            : isVi
                              ? 'Nhà máy xác thực'
                              : 'Verified Factory'}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500">{sup.province}</span>
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() => handleToggleWatchlist(sup)}
                            aria-label={isVi ? 'Lưu nhà cung cấp' : 'Save factory'}
                            className={`p-1 rounded hover:bg-slate-100 ${
                              isSaved ? 'text-[#C2410C]' : 'text-slate-400 hover:text-slate-800'
                            }`}
                          >
                            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900">{sup.companyName}</h2>
                      <p className="text-xs text-slate-500">
                        {CATEGORY_LABELS[lang][sup.mainCategory]} · {isVi ? 'Đúng hẹn' : 'OTD'}{' '}
                        <strong className="font-mono-num text-emerald-700">{score.onTimeDeliveryPct}%</strong> ·{' '}
                        {isVi ? 'Đặt lại' : 'Reorder'}{' '}
                        <strong className="font-mono-num text-slate-800">{score.reorderRatePct}%</strong>
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {sup.tagline || sup.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="text-[11px] sm:text-xs text-slate-500 font-mono-num truncate">
                        {sup.annualExportUsd} · {count} {isVi ? 'mã hàng' : 'SKU'}
                        {sup.retailEnabled ? (isVi ? ' · Có bán lẻ' : ' · VietExpress') : ''}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectSupplier(sup.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] transition-colors whitespace-nowrap shrink-0"
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        {isVi ? 'Xem xưởng & hồ sơ' : 'Visit Storefront'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
