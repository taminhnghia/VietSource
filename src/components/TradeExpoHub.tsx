import { useState } from 'react';
import { Calendar, CheckCircle2, Globe2, Sparkles, Video, X } from 'lucide-react';
import {
  CurrencyCode,
  LangCode,
  ProductListing,
  SupplierStorefront,
  TourFocusArea,
} from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { SEASONAL_EXPO_PAVILIONS } from '../data/vesselSchedules';
import { SafeImage } from './SafeImage';
import { useAuth } from '../context/AuthContext';
import { bookFactoryTour } from '../services/tradeService';

interface TradeExpoHubProps {
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
  onSelectSupplier: (supplierId: string) => void;
  onSelectProduct: (product: ProductListing) => void;
  onRefreshAll: () => Promise<void>;
}

const BUYER_TIMEZONES = [
  { id: 'ICT', labelVi: 'Giờ Việt Nam (ICT · UTC+7)', labelEn: 'Vietnam Time (ICT · UTC+7)' },
  { id: 'CET', labelVi: 'Trung Âu · Đức / Hà Lan (CET · UTC+1)', labelEn: 'Central Europe (CET · UTC+1)' },
  { id: 'EST', labelVi: 'Bờ Đông Hoa Kỳ (EST · UTC-5)', labelEn: 'US East Coast (EST · UTC-5)' },
  { id: 'JST', labelVi: 'Nhật Bản / Hàn Quốc (JST · UTC+9)', labelEn: 'Japan / Korea (JST · UTC+9)' },
];

export function TradeExpoHub({
  suppliers,
  products,
  lang,
  currency,
  onSelectSupplier,
  onSelectProduct,
  onRefreshAll,
}: TradeExpoHubProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [activePavilionId, setActivePavilionId] = useState(SEASONAL_EXPO_PAVILIONS[0].id);
  const [bookingSupplier, setBookingSupplier] = useState<SupplierStorefront | null>(null);
  const [meetingDate, setMeetingDate] = useState('2026-12-23');
  const [timezone, setTimezone] = useState('ICT');
  const [slot, setSlot] = useState('14:30 (30 phút 1-1)');
  const [focusArea, setFocusArea] = useState<TourFocusArea>('sample_showroom');
  const [agenda, setAgenda] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const activePavilion =
    SEASONAL_EXPO_PAVILIONS.find((p) => p.id === activePavilionId) || SEASONAL_EXPO_PAVILIONS[0];

  const pavilionSuppliers = suppliers.filter((s) =>
    activePavilion.categories.includes(s.mainCategory),
  );
  const pavilionProducts = products.filter((p) =>
    activePavilion.categories.includes(p.category),
  );

  const handleBook1on1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingSupplier) return;
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (bookingSupplier.isDemo) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Nhà máy đang ở dữ liệu mẫu. Quản trị viên hãy vào Quản trị Hệ thống nhấn "Đồng bộ dữ liệu mẫu lên hệ thống" để đặt lịch hẹn 1-1 trực tiếp.'
          : 'Sync showcase factories to Firestore in Admin CMS first to confirm live 1-on-1 Expo bookings.',
      });
      setBookingSupplier(null);
      return;
    }

    setSubmitting(true);
    setNotice(null);
    try {
      await bookFactoryTour({
        buyerName: profile?.displayName || user.displayName || (isVi ? 'Đối tác nhập khẩu' : 'Global Importer'),
        buyerCountry: profile?.country || (isVi ? 'Quốc tế' : 'International'),
        supplier: bookingSupplier,
        preferredDate: meetingDate,
        preferredSlot: `${slot} · ${timezone}`,
        focusArea,
        notes: `[${isVi ? 'Hội chợ 1-1' : 'Online Expo 1-on-1'} · ${isVi ? activePavilion.titleVi : activePavilion.titleEn}] ${agenda.trim() || (isVi ? 'Trao đổi năng lực cung ứng & báo giá mùa vụ 2027' : 'Discuss 2027 seasonal capacity & FOB pricing')}`,
      });
      setNotice({
        ok: true,
        text: isVi
          ? `Đã đặt lịch gặp 1-1 với Giám đốc Xuất khẩu ${bookingSupplier.companyName} ngày ${meetingDate} (${slot} · ${timezone}). Xem mã phòng họp trong mục Quản trị!`
          : `Booked 1-on-1 Expo meeting with ${bookingSupplier.companyName} on ${meetingDate} (${slot} · ${timezone}). View room code in Console!`,
      });
      setBookingSupplier(null);
      setAgenda('');
      await onRefreshAll();
    } catch (err) {
      setNotice({
        ok: false,
        text:
          err instanceof Error
            ? err.message
            : isVi
              ? 'Không đặt được lịch hẹn 1-1.'
              : 'Could not schedule 1-on-1 session.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Expo Banner */}
      <section className="bg-slate-900 text-white rounded-xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-amber-400 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            {isVi ? 'Hội chợ Xuất khẩu Việt Nam Trực tuyến · Mùa vụ 2026–2027' : 'Vietnam Seasonal Online Export Expo · 2026–2027'}
          </p>
          <h2 className="text-lg sm:text-2xl font-bold leading-snug">
            {isVi
              ? 'Triển lãm trực tuyến theo ngành hàng & Ghép cặp giao thương 1-1'
              : 'Seasonal Industry Pavilions & 1-on-1 Factory Video Matchmaking'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {isVi
              ? 'Gặp trực tiếp chủ xưởng và giám đốc xuất khẩu Việt Nam theo đúng múi giờ của bạn để xem mẫu vụ mới, chốt lịch đóng container và đàm phán đơn gia công.'
              : 'Meet verified Vietnamese factory directors live in your local timezone to review seasonal samples, reserve production slots, and lock FOB quotes.'}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 shrink-0 text-xs">
          <div className="px-4 py-3 bg-white/10 rounded-lg">
            <span className="text-slate-300 block">{isVi ? 'Khu triển lãm mở cửa' : 'Active Pavilions'}</span>
            <span className="text-lg font-bold font-mono-num">{SEASONAL_EXPO_PAVILIONS.length}</span>
          </div>
          <div className="px-4 py-3 bg-white/10 rounded-lg">
            <span className="text-slate-300 block">{isVi ? 'Nhà máy tham gia' : 'Exhibiting Factories'}</span>
            <span className="text-lg font-bold font-mono-num">{suppliers.length}</span>
          </div>
        </div>
      </section>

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

      {/* Pavilion Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {SEASONAL_EXPO_PAVILIONS.map((pav) => {
          const active = pav.id === activePavilion.id;
          return (
            <button
              key={pav.id}
              type="button"
              onClick={() => setActivePavilionId(pav.id)}
              className={`p-4 rounded-xl border text-left transition-colors space-y-1.5 ${
                active
                  ? 'bg-white border-[#C2410C] ring-1 ring-[#C2410C]'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="text-[11px] font-semibold text-[#C2410C]">
                {isVi ? pav.seasonLabelVi : pav.seasonLabelEn}
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2">
                {isVi ? pav.titleVi : pav.titleEn}
              </div>
              <div className="text-[11px] font-mono-num text-slate-500">{pav.dates}</div>
            </button>
          );
        })}
      </div>

      {/* Active Pavilion Details + Participating Factories */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              {isVi ? activePavilion.titleVi : activePavilion.titleEn}
            </h3>
            <p className="text-xs text-slate-600">
              {isVi ? activePavilion.subtitleVi : activePavilion.subtitleEn}
            </p>
          </div>
          <div className="text-xs text-slate-600 sm:text-right shrink-0">
            <div className="font-semibold text-emerald-700">
              {isVi ? 'Thị trường trọng điểm' : 'Target Markets'}
            </div>
            <div>{isVi ? activePavilion.focusMarketsVi : activePavilion.focusMarketsEn}</div>
          </div>
        </div>

        {/* Participating Factories in Pavilion */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
            {isVi
              ? `Nhà máy trực phiên 1-1 trong khu triển lãm (${pavilionSuppliers.length})`
              : `Live 1-on-1 Exhibiting Factories (${pavilionSuppliers.length})`}
          </h4>
          {pavilionSuppliers.length === 0 ? (
            <p className="text-xs text-slate-500">
              {isVi
                ? 'Đang cập nhật thêm gian hàng nhà máy cho ngành hàng này.'
                : 'Additional verified factories are joining this seasonal pavilion.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pavilionSuppliers.map((sup) => (
                <div
                  key={sup.id}
                  className="p-4 border border-slate-200 rounded-xl flex flex-col justify-between gap-3.5"
                >
                  <div className="flex gap-3.5">
                    <SafeImage
                      src={sup.coverImage}
                      alt={sup.companyName}
                      className="w-20 h-20 rounded-lg object-cover bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="text-[11px] font-semibold text-emerald-700">
                        {CATEGORY_LABELS[lang][sup.mainCategory]} · {sup.province}
                      </div>
                      <h5 className="text-sm font-bold text-slate-900 line-clamp-1">
                        {sup.companyName}
                      </h5>
                      <p className="text-xs text-slate-500 line-clamp-2">{sup.description}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <span className="text-[11px] text-slate-500">
                      {sup.certifications.slice(0, 3).join(' · ')}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectSupplier(sup.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap"
                      >
                        {isVi ? 'Xem hồ sơ' : 'Profile'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            signInWithGoogle();
                            return;
                          }
                          setBookingSupplier(sup);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] whitespace-nowrap"
                      >
                        <Video className="w-3.5 h-3.5" />
                        {isVi ? 'Ghép lịch gặp 1-1' : 'Book 1-on-1 Call'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Featured Seasonal Lots */}
        {pavilionProducts.length > 0 && (
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              {isVi ? 'Lô hàng trưng bày mùa vụ mới nhất' : 'Featured Seasonal Showcase Lots'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pavilionProducts.slice(0, 3).map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => onSelectProduct(prod)}
                  className="text-left p-3 border border-slate-200 rounded-xl hover:border-[#C2410C] transition-colors flex gap-3 items-center"
                >
                  <SafeImage
                    src={prod.imageUrl}
                    alt={prod.title}
                    className="w-16 h-16 rounded-lg object-cover bg-slate-100 shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-bold text-slate-900 line-clamp-2">{prod.title}</div>
                    <div className="text-xs font-mono-num font-semibold text-[#C2410C]">
                      {formatMoney(prod.fobPriceMinUsd, currency)}–{formatMoney(prod.fobPriceMaxUsd, currency)}
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-500">
                      {isVi ? 'Tối thiểu' : 'MOQ'} {prod.moq} {prod.unit}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 1-on-1 Expo Matchmaking Modal */}
      {bookingSupplier && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isVi ? 'Ghép lịch gặp 1-1 hội chợ' : '1-on-1 Expo Matchmaking'}
        >
          <form
            onSubmit={handleBook1on1}
            className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-lg p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#C2410C]" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {isVi ? 'Ghép lịch gặp 1-1 cùng Giám đốc xưởng' : 'Schedule 1-on-1 Expo Video Call'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingSupplier(null)}
                className="p-1 text-slate-400 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {isVi ? (
                <>
                  Phiên kết nối giao thương riêng tư 30 phút với <strong>{bookingSupplier.companyName}</strong> ({bookingSupplier.province}) trong khuôn khổ hội chợ trực tuyến.
                </>
              ) : (
                <>
                  Private 30-minute trade matchmaking call with <strong>{bookingSupplier.companyName}</strong> ({bookingSupplier.province}).
                </>
              )}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label>
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Ngày gặp' : 'Meeting Date'}
                </span>
                <input
                  type="date"
                  required
                  value={meetingDate}
                  onChange={(e) => setMeetingDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-num"
                />
              </label>
              <label>
                <span className="font-medium text-slate-700 block mb-1 inline-flex items-center gap-1">
                  <Globe2 className="w-3.5 h-3.5" />
                  {isVi ? 'Múi giờ của bạn' : 'Your Timezone'}
                </span>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg"
                >
                  {BUYER_TIMEZONES.map((tz) => (
                    <option key={tz.id} value={tz.id}>
                      {isVi ? tz.labelVi : tz.labelEn}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label>
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Khung giờ họp 1-1' : 'Preferred Slot'}
                </span>
                <select
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="09:00 (30 phút 1-1)">09:00 – 09:30</option>
                  <option value="14:30 (30 phút 1-1)">14:30 – 15:00</option>
                  <option value="20:00 (30 phút 1-1)">20:00 – 20:30</option>
                </select>
              </label>
              <label>
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Chủ đề trọng tâm' : 'Session Focus'}
                </span>
                <select
                  value={focusArea}
                  onChange={(e) => setFocusArea(e.target.value as TourFocusArea)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="sample_showroom">
                    {isVi ? 'Xem bộ mẫu mùa mới & gia công OEM' : 'Review Seasonal Samples & OEM'}
                  </option>
                  <option value="production_line">
                    {isVi ? 'Kiểm tra công suất dây chuyền' : 'Production Capacity Audit'}
                  </option>
                  <option value="qc_lab">
                    {isVi ? 'Tiêu chuẩn kiểm định & C/O ưu đãi' : 'QC Compliance & Preferential C/O'}
                  </option>
                  <option value="container_loading">
                    {isVi ? 'Kế hoạch giao container & lịch tàu' : 'Container Dispatch & Schedule'}
                  </option>
                </select>
              </label>
            </div>

            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Nội dung muốn trao đổi trước với nhà máy' : 'Sourcing Agenda / Volume Target'}
              </span>
              <textarea
                rows={3}
                value={agenda}
                onChange={(e) => setAgenda(e.target.value)}
                placeholder={
                  isVi
                    ? 'VD: Cần đặt 2 container 40HC cho quý 1/2027, yêu cầu C/O Form EUR.1 và mẫu thử trước...'
                    : 'e.g. Sourcing 2x 40HC for Q1 2027, need C/O Form EUR.1 and pre-production samples...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingSupplier(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50"
              >
                {isVi ? 'Xác nhận đặt lịch 1-1' : 'Confirm 1-on-1 Booking'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* V4.9 Virtual Expo Overview (Honest Live Catalog Counts) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div>
          <div className="text-slate-500">{isVi ? 'Gian hàng ảo tại sảnh' : 'Active Pavilion Booths'}</div>
          <div className="text-lg font-bold font-mono-num text-[#0F294A]">{pavilionSuppliers.length}</div>
        </div>
        <div>
          <div className="text-slate-500">{isVi ? 'Sản phẩm trưng bày' : 'Showcased SKUs'}</div>
          <div className="text-lg font-bold font-mono-num text-[#1D4ED8]">{pavilionProducts.length}</div>
        </div>
        <div>
          <div className="text-slate-500">{isVi ? 'Chuyên khu triển lãm' : 'Exhibition Pavilions'}</div>
          <div className="text-lg font-bold font-mono-num text-[#0F294A]">{SEASONAL_EXPO_PAVILIONS.length}</div>
        </div>
        <div>
          <div className="text-slate-500">{isVi ? 'Lịch hẹn 1-1 & thăm xưởng' : '1-on-1 & Factory Visits'}</div>
          <div className="text-xs font-semibold text-emerald-700 pt-1">
            {isVi ? 'Đặt lịch trực tiếp qua Firestore' : 'Live booking via Firestore'}
          </div>
        </div>
      </section>
    </div>
  );
}
