import { useEffect, useMemo, useState } from 'react';
import { Anchor, CheckCircle2, Container, Plus, Ship, TrendingDown, Users, X } from 'lucide-react';
import { CurrencyCode, LangCode, LclConsolidationPool } from '../types';
import { formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  bookLclSlot,
  createLclPool,
  getDemoLclPools,
  subscribeToLclPools,
} from '../services/tradeService';

interface LclConsolidationHubProps {
  lang: LangCode;
  currency: CurrencyCode;
}

const REGION_FILTERS = [
  { id: 'all', vi: 'Tất cả tuyến cảng', en: 'All Corridors' },
  { id: 'Châu Âu', vi: 'Châu Âu (Rotterdam · Hamburg)', en: 'Europe (EVFTA)' },
  { id: 'Bắc Mỹ', vi: 'Bắc Mỹ (Los Angeles · New York)', en: 'North America' },
  { id: 'Đông Á', vi: 'Đông Á (Tokyo · Busan)', en: 'East Asia (CPTPP)' },
];

export function LclConsolidationHub({ lang, currency }: LclConsolidationHubProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';

  const [livePools, setLivePools] = useState<LclConsolidationPool[]>([]);
  const [regionFilter, setRegionFilter] = useState('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [bookingPool, setBookingPool] = useState<LclConsolidationPool | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Create new LCL consolidation container state
  const [originPort, setOriginPort] = useState('Cảng Cát Lái (TP.HCM)');
  const [destinationPort, setDestinationPort] = useState('Cảng Rotterdam (Hà Lan)');
  const [destinationRegion, setDestinationRegion] = useState('Châu Âu (EVFTA)');
  const [containerType, setContainerType] = useState<'20GP' | '40HC'>('40HC');
  const [initialCbm, setInitialCbm] = useState(8);
  const [soloRate, setSoloRate] = useState(165);
  const [departureDate, setDepartureDate] = useState('2026-12-30');
  const [transitDays, setTransitDays] = useState(28);
  const [vesselName, setVesselName] = useState('MAERSK EDINBURGH · Voy 704W');

  // Book CBM slot state
  const [cargoSummary, setCargoSummary] = useState('');
  const [hsCode, setHsCode] = useState('0901.11');
  const [slotCbm, setSlotCbm] = useState(4);

  useEffect(() => {
    const unsub = subscribeToLclPools((items) => setLivePools(items));
    return () => unsub();
  }, []);

  const allPools = useMemo(() => {
    const demo = getDemoLclPools();
    return [...livePools, ...demo];
  }, [livePools]);

  const filteredPools = useMemo(() => {
    if (regionFilter === 'all') return allPools;
    return allPools.filter((p) => p.destinationRegion.includes(regionFilter));
  }, [allPools, regionFilter]);

  const handleCreatePool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const created = await createLclPool({
        originPort,
        destinationPort,
        destinationRegion,
        containerType,
        initialCbm,
        soloRatePerCbmUsd: soloRate,
        departureDate,
        transitDays,
        vesselName,
      });
      setShowCreateForm(false);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã mở chuyến ghép container ${created.containerType} từ ${created.originPort} đi ${created.destinationPort}. Các doanh nghiệp khác có thể đặt chỗ ghép ngay!`
          : `Opened live ${created.containerType} LCL pool to ${created.destinationPort}!`,
      });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Could not open LCL pool.' });
    } finally {
      setBusy(false);
    }
  };

  const handleBookSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !bookingPool) {
      await signInWithGoogle();
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const booked = await bookLclSlot({
        pool: bookingPool,
        buyerName: profile?.companyName || profile?.displayName || user.displayName || 'Doanh nghiệp nhập khẩu',
        cargoSummary,
        hsCode,
        cbm: slotCbm,
      });
      const soloTotal = booked.cbm * bookingPool.soloRatePerCbmUsd;
      const saved = Math.max(0, soloTotal - booked.estimatedFreightUsd);
      setBookingPool(null);
      setCargoSummary('');
      setNotice({
        ok: true,
        text: isVi
          ? `Đã giữ thành công ${booked.cbm} CBM trên chuyến đi ${bookingPool.destinationPort} · Tiết kiệm khoảng ${formatMoney(saved, currency)} so với đi lẻ!`
          : `Reserved ${booked.cbm} CBM to ${bookingPool.destinationPort} — saving approx. ${formatMoney(saved, currency)}!`,
      });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Slot reservation failed.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Bright Luxury Header Card */}
      <section className="bg-gradient-to-br from-white via-[#F7FAFF] to-[#EFF6FF] border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
            <Container className="w-4 h-4" />
            {isVi ? 'Ghép Container LCL Tự động theo Cảng đến' : 'Automated LCL Container Consolidation'}
          </p>
          <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
            {isVi
              ? 'Gom đơn lẻ cùng cảng đích — Giảm 25%–42% cước tàu biển'
              : 'Share Ocean Containers by Destination Port — Save 25%–42%'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {isVi
              ? 'Kết nối nhiều lô hàng xuất khẩu từ Việt Nam đi chung một container 20GP/40HC tới Rotterdam, Los Angeles, Tokyo hoặc Busan. Container càng đầy, cước trên mỗi CBM càng rẻ tự động.'
              : 'Pool partial LCL shipments heading to the same destination port into one 20GP/40HC container. Rates drop automatically as container utilization increases.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              signInWithGoogle();
              return;
            }
            setShowCreateForm((v) => !v);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors whitespace-nowrap self-start md:self-auto shadow-xs"
        >
          <Plus className="w-4 h-4" />
          {isVi ? 'Mở chuyến ghép Container mới' : 'Launch LCL Pool'}
        </button>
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

      {/* Create New Live LCL Pool Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreatePool}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F294A]">
              {isVi ? 'Mở chuyến ghép Container xuất khẩu mới' : 'Open New LCL Consolidation Container'}
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Cảng đi (Việt Nam)' : 'Origin Port'}</span>
              <select
                value={originPort}
                onChange={(e) => setOriginPort(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Cảng Cát Lái (TP.HCM)">Cảng Cát Lái (TP.HCM)</option>
                <option value="Cảng Cái Mép – Thị Vải">Cảng Cái Mép – Thị Vải</option>
                <option value="Cảng Lạch Huyện (Hải Phòng)">Cảng Lạch Huyện (Hải Phòng)</option>
                <option value="Cảng Tiên Sa (Đà Nẵng)">Cảng Tiên Sa (Đà Nẵng)</option>
              </select>
            </label>

            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Cảng đến quốc tế' : 'Destination Port'}</span>
              <input
                required
                value={destinationPort}
                onChange={(e) => setDestinationPort(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Khu vực tuyến' : 'Corridor Region'}</span>
              <select
                value={destinationRegion}
                onChange={(e) => setDestinationRegion(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Châu Âu (EVFTA)">Châu Âu (EVFTA)</option>
                <option value="Bắc Mỹ (US West)">Bắc Mỹ (US West)</option>
                <option value="Đông Á (CPTPP)">Đông Á (CPTPP)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Loại Container' : 'Container'}</span>
              <select
                value={containerType}
                onChange={(e) => setContainerType(e.target.value as '20GP' | '40HC')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="20GP">20GP (28 CBM)</option>
                <option value="40HC">40HC (68 CBM)</option>
              </select>
            </label>

            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'CBM hàng của bạn' : 'Your CBM'}</span>
              <input
                type="number"
                step="0.5"
                min={1}
                max={containerType === '40HC' ? 60 : 24}
                required
                value={initialCbm}
                onChange={(e) => setInitialCbm(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Cước lẻ (USD/CBM)' : 'Solo USD/CBM'}</span>
              <input
                type="number"
                min={40}
                required
                value={soloRate}
                onChange={(e) => setSoloRate(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Ngày tàu chạy (ETD)' : 'ETD Date'}</span>
              <input
                type="date"
                required
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block col-span-2 md:col-span-1">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Hải trình (ngày)' : 'Transit Days'}</span>
              <input
                type="number"
                min={3}
                max={60}
                required
                value={transitDays}
                onChange={(e) => setTransitDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Tên tàu & Số chuyến' : 'Vessel & Voyage'}</span>
            <input
              required
              value={vesselName}
              onChange={(e) => setVesselName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isVi ? 'Đăng chuyến ghép Container' : 'Publish LCL Pool'}
            </button>
          </div>
        </form>
      )}

      {/* Corridor Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {REGION_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setRegionFilter(f.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
              regionFilter === f.id
                ? 'bg-[#0F294A] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isVi ? f.vi : f.en}
          </button>
        ))}
      </div>

      {/* Container Pool Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredPools.map((pool) => {
          const fillPct = Math.min(100, Math.round((pool.bookedCbm / pool.capacityCbm) * 100));
          const remainingCbm = Math.max(0, Number((pool.capacityCbm - pool.bookedCbm).toFixed(1)));
          const savePct = Math.round(
            ((pool.soloRatePerCbmUsd - pool.sharedRatePerCbmUsd) / pool.soloRatePerCbmUsd) * 100,
          );

          return (
            <article
              key={pool.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-[0_2px_10px_rgba(15,41,74,0.03)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#1D4ED8]">{pool.containerType}</span>
                    <span>·</span>
                    <span>{pool.destinationRegion}</span>
                    <span>·</span>
                    <span>{pool.isDemo ? (isVi ? 'Chuyến mẫu' : 'Showcase') : (isVi ? 'Đang nhận hàng' : 'Live')}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F294A] leading-snug">
                    {pool.originPort} → {pool.destinationPort}
                  </h3>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Ship className="w-3.5 h-3.5 text-[#0284C7]" />
                      {pool.vesselName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Anchor className="w-3.5 h-3.5 text-slate-400" />
                      ETD {pool.departureDate} ({pool.transitDays} {isVi ? 'ngày' : 'days'})
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[11px] text-slate-500 line-through font-mono-num">
                    {formatMoney(pool.soloRatePerCbmUsd, currency)}/CBM
                  </div>
                  <div className="text-lg font-bold font-mono-num text-[#1D4ED8]">
                    {formatMoney(pool.sharedRatePerCbmUsd, currency)}
                    <span className="text-xs font-normal text-slate-500">/CBM</span>
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-0.5">
                    <TrendingDown className="w-3 h-3" />
                    {isVi ? `Tiết kiệm ${savePct}%` : `Save ${savePct}%`}
                  </div>
                </div>
              </div>

              {/* Fill Gauge */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    {pool.participantCount} {isVi ? 'đơn hàng đã ghép' : 'shipments pooled'} ·{' '}
                    <strong className="font-mono-num text-[#0F294A]">
                      {pool.bookedCbm}/{pool.capacityCbm} CBM ({fillPct}%)
                    </strong>
                  </span>
                  <span className="font-mono-num text-slate-500">
                    {isVi ? `Còn trống ${remainingCbm} CBM` : `${remainingCbm} CBM left`}
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      fillPct >= 80 ? 'bg-[#0284C7]' : 'bg-[#1D4ED8]'
                    }`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="text-[11px] text-slate-500">
                  {isVi
                    ? 'Tự động chia bill phụ phí THC, chứng từ B/L & kiểm hóa'
                    : 'Auto-split THC, B/L docs & destination handling fees'}
                </div>

                <button
                  type="button"
                  disabled={pool.status === 'sealed' || remainingCbm < 0.5}
                  onClick={() => {
                    if (!user) {
                      signInWithGoogle();
                      return;
                    }
                    setBookingPool(pool);
                    setSlotCbm(Math.min(4, Math.max(1, Math.floor(remainingCbm))));
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-xl hover:bg-[#1D4ED8] transition-colors disabled:opacity-40 whitespace-nowrap"
                >
                  {pool.status === 'sealed'
                    ? isVi
                      ? 'Đã đóng seal'
                      : 'Sealed'
                    : isVi
                      ? 'Đặt chỗ ghép CBM'
                      : 'Book LCL Slot'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Book LCL Slot Modal */}
      {bookingPool && (
        <div className="fixed inset-0 z-50 bg-[#0F294A]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleBookSlot}
            className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1D4ED8]">
                  {bookingPool.containerType} · {bookingPool.vesselName}
                </p>
                <h3 className="text-base font-bold text-[#0F294A]">
                  {isVi ? 'Đặt chỗ ghép container đi ' : 'Reserve LCL Slot to '}
                  {bookingPool.destinationPort}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingPool(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingPool.isDemo && (
              <p className="text-xs bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF] p-3 rounded-xl">
                {isVi
                  ? 'Đây là chuyến ghép mẫu minh họa. Hãy nhấn "Mở chuyến ghép Container mới" ở trên để tạo chuyến trực tiếp và đặt chỗ thật.'
                  : 'Showcase LCL pool. Click "Launch LCL Pool" above to open a live pool and book real slots.'}
              </p>
            )}

            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Mô tả kiện hàng cần ghép' : 'Cargo Description'}
              </span>
              <input
                required
                minLength={3}
                value={cargoSummary}
                onChange={(e) => setCargoSummary(e.target.value)}
                placeholder={isVi ? 'VD: 80 thùng gốm sứ Bát Tràng đóng pallet gỗ' : 'e.g. 80 cartons palletized ceramics'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="block">
                <span className="font-medium text-slate-700 block mb-1">
                  {isVi ? 'Thể tích đăng ký (CBM)' : 'Volume (CBM)'}
                </span>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={Math.max(0.5, bookingPool.capacityCbm - bookingPool.bookedCbm)}
                  required
                  value={slotCbm}
                  onChange={(e) => setSlotCbm(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </label>

              <label className="block">
                <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Mã HS dự kiến' : 'HS Code'}</span>
                <input
                  required
                  value={hsCode}
                  onChange={(e) => setHsCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </label>
            </div>

            <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Cước đi lẻ thông thường' : 'Solo LCL Rate'}</span>
                <span className="font-mono-num line-through">
                  {formatMoney(slotCbm * bookingPool.soloRatePerCbmUsd, currency)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-[#0F294A] text-sm">
                <span>{isVi ? 'Cước ghép Container' : 'Shared Pool Cost'}</span>
                <span className="font-mono-num text-[#1D4ED8]">
                  {formatMoney(slotCbm * bookingPool.sharedRatePerCbmUsd, currency)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>{isVi ? 'Bạn tiết kiệm được' : 'Estimated Savings'}</span>
                <span className="font-mono-num">
                  {formatMoney(
                    slotCbm * (bookingPool.soloRatePerCbmUsd - bookingPool.sharedRatePerCbmUsd),
                    currency,
                  )}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingPool(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={busy || bookingPool.isDemo}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-50"
              >
                {isVi ? 'Xác nhận giữ chỗ CBM' : 'Confirm LCL Reservation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
