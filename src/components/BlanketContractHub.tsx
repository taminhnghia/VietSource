import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  FileSignature,
  Lock,
  Play,
  Plus,
  TrendingDown,
} from 'lucide-react';
import {
  BlanketContract,
  CurrencyCode,
  Incoterm,
  LangCode,
  ProductCategory,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  createBlanketContract,
  createEscrowOrder,
  getDemoBlanketContracts,
  releaseNextBlanketTranche,
  subscribeToBlanketContracts,
} from '../services/tradeService';

interface BlanketContractHubProps {
  suppliers: SupplierStorefront[];
  lang: LangCode;
  currency: CurrencyCode;
  onOrderCreated: (msg: string) => void;
}

export function BlanketContractHub({
  suppliers,
  lang,
  currency,
  onOrderCreated,
}: BlanketContractHubProps) {
  const { user, profile, isAdmin, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';

  const [liveContracts, setLiveContracts] = useState<BlanketContract[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [productTitle, setProductTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('agri_coffee');
  const [lockedUnitPriceUsd, setLockedUnitPriceUsd] = useState(6.8);
  const [spotPriceUsd, setSpotPriceUsd] = useState(7.9);
  const [qtyPerShipment, setQtyPerShipment] = useState(2500);
  const [unit, setUnit] = useState('kg');
  const [totalShipments, setTotalShipments] = useState<6 | 12>(12);
  const [incoterm, setIncoterm] = useState<Incoterm>('FOB');
  const [destinationPort, setDestinationPort] = useState('Cảng Rotterdam, Hà Lan');
  const [nextShipmentDate, setNextShipmentDate] = useState('2027-01-15');

  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!user) {
      setLiveContracts([]);
      return;
    }
    return subscribeToBlanketContracts(user.uid, isAdmin, setLiveContracts);
  }, [user, isAdmin]);

  const contracts = useMemo(() => {
    return [...liveContracts, ...getDemoBlanketContracts()];
  }, [liveContracts]);

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    const sup = suppliers.find((s) => s.id === supplierId) || suppliers[0];
    if (!sup) return;

    setSubmitting(true);
    setNotice(null);
    try {
      const created = await createBlanketContract({
        buyerName:
          profile?.companyName ||
          profile?.displayName ||
          user.displayName ||
          (isVi ? 'Doanh nghiệp nhập khẩu' : 'Global Importer'),
        supplier: sup,
        productTitle:
          productTitle.trim() ||
          (isVi
            ? `Hợp đồng cung ứng ${CATEGORY_LABELS.vi[category]} khóa giá ${totalShipments} tháng`
            : `${totalShipments}-Month Fixed-FOB ${CATEGORY_LABELS.en[category]} Blanket PO`),
        category,
        lockedUnitPriceUsd,
        spotPriceUsd: Math.max(lockedUnitPriceUsd, spotPriceUsd),
        qtyPerShipment,
        unit,
        totalShipments,
        incoterm,
        destinationPort,
        nextShipmentDate,
      });
      setProductTitle('');
      setShowCreate(false);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã ký Hợp đồng Khung ${created.contractCode} khóa giá ${formatMoney(created.lockedUnitPriceUsd, currency)}/${created.unit} trong ${created.totalShipments} kỳ giao hàng!`
          : `Created Blanket PO ${created.contractCode} locking ${formatMoney(created.lockedUnitPriceUsd, currency)}/${created.unit} for ${created.totalShipments} monthly releases!`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to create Blanket PO.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReleaseTranche = async (contract: BlanketContract) => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (contract.releasedShipments >= contract.totalShipments) return;

    setSubmitting(true);
    setNotice(null);
    try {
      const nextIndex = contract.releasedShipments + 1;
      const order = await createEscrowOrder({
        orderType: 'b2b_wholesale',
        buyerName:
          profile?.companyName ||
          profile?.displayName ||
          user.displayName ||
          contract.buyerName,
        buyerCountry: profile?.country || (isVi ? 'Quốc tế' : 'International'),
        shippingAddress: contract.destinationPort,
        supplierId: contract.supplierId,
        supplierOwnerUid: contract.supplierOwnerUid,
        supplierName: contract.supplierName,
        productId: contract.id,
        productTitle: `${contract.productTitle} (${isVi ? `Kỳ ${nextIndex}/${contract.totalShipments}` : `Tranche ${nextIndex}/${contract.totalShipments}`})`,
        quantity: contract.qtyPerShipment,
        unitPriceUsd: contract.lockedUnitPriceUsd,
        freightUsd: contract.incoterm === 'FOB' || contract.incoterm === 'EXW' ? 0 : 480,
        incoterm: contract.incoterm,
      });
      if (!contract.isDemo) {
        await releaseNextBlanketTranche(contract);
      }
      onOrderCreated(
        isVi
          ? `Đã giải phóng Kỳ ${nextIndex}/${contract.totalShipments} từ Hợp đồng Khung ${contract.contractCode} và tạo Đơn Ký quỹ ${order.orderCode}!`
          : `Released Tranche ${nextIndex}/${contract.totalShipments} from ${contract.contractCode} as Escrow Order ${order.orderCode}!`,
      );
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Could not release next tranche.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="vs-hero-surface border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
            <FileSignature className="w-4 h-4" />
            {isVi
              ? 'Hợp đồng Khung & Đặt hàng Định kỳ Tự động (Blanket PO)'
              : 'Blanket Purchase Orders & Recurring Monthly Escrow Releases'}
          </div>
          <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
            {isVi
              ? 'Khóa giá FOB cố định 6–12 tháng · Chia lịch giao định kỳ qua Ký quỹ Escrow'
              : 'Lock Fixed FOB Prices for 6–12 Months · Auto-Schedule Monthly Shipments'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            {isVi
              ? 'Tránh biến động giá nguyên liệu và giữ công suất xưởng cố định hàng tháng. Mỗi kỳ giao hàng chỉ cần 1 chạm để giải phóng thành đơn hàng Ký quỹ Escrow riêng biệt.'
              : 'Hedge against raw material volatility and reserve monthly factory capacity. Release each scheduled tranche into an independent Escrow order in one click.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              signInWithGoogle();
              return;
            }
            setShowCreate((v) => !v);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl whitespace-nowrap self-start lg:self-auto"
        >
          <Plus className="w-4 h-4" />
          {isVi ? 'Lập Hợp đồng Khung mới' : 'Create Blanket PO'}
        </button>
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

      {/* Create Blanket PO Form */}
      {showCreate && (
        <form
          onSubmit={handleCreateContract}
          className="bg-white border border-[#BFDBFE] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_rgba(15,41,74,0.05)]"
        >
          <div className="text-sm font-bold text-[#0F294A]">
            {isVi ? 'Thiết lập Hợp đồng Khung Khóa giá (6 hoặc 12 kỳ)' : 'Configure New Blanket PO Contract'}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Chọn Nhà máy Việt Nam ký hợp đồng' : 'Select Vietnamese Manufacturer'}
              </span>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.companyName} ({s.province})
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Tên hàng hóa & quy cách khóa giá' : 'Contract Product & Spec Title'}
              </span>
              <input
                type="text"
                required
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                placeholder={
                  isVi
                    ? 'VD: Cà phê Robusta sàng 18 đóng bao 60kg...'
                    : 'e.g. Robusta Screen 18 Green Beans 60kg Bags...'
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Ngành hàng' : 'Category'}
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {(['agri_coffee', 'wood_furniture', 'garment_textile', 'cnc_electronics', 'ceramics_craft', 'packaging_logistics'] as ProductCategory[]).map(
                  (c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[lang][c]}
                    </option>
                  ),
                )}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 block mb-1">
                  {isVi ? 'Giá FOB khóa (USD)' : 'Locked FOB (USD)'}
                </span>
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  required
                  value={lockedUnitPriceUsd}
                  onChange={(e) => setLockedUnitPriceUsd(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </label>
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 block mb-1">
                  {isVi ? 'Giá thị trường hiện tại (USD)' : 'Current Spot Price (USD)'}
                </span>
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  required
                  value={spotPriceUsd}
                  onChange={(e) => setSpotPriceUsd(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 block mb-1">
                  {isVi ? 'SL / kỳ' : 'Qty / Month'}
                </span>
                <input
                  type="number"
                  min={1}
                  required
                  value={qtyPerShipment}
                  onChange={(e) => setQtyPerShipment(Number(e.target.value) || 100)}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </label>
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 block mb-1">
                  {isVi ? 'Đơn vị' : 'Unit'}
                </span>
                <input
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </label>
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 block mb-1">
                  {isVi ? 'Thời hạn' : 'Duration'}
                </span>
                <select
                  value={totalShipments}
                  onChange={(e) => setTotalShipments(Number(e.target.value) === 6 ? 6 : 12)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value={6}>{isVi ? '6 tháng' : '6 Months'}</option>
                  <option value={12}>{isVi ? '12 tháng' : '12 Months'}</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 block mb-1">
                  {isVi ? 'Điều kiện giao' : 'Incoterm'}
                </span>
                <select
                  value={incoterm}
                  onChange={(e) => setIncoterm(e.target.value as Incoterm)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="FOB">FOB</option>
                  <option value="CIF">CIF</option>
                  <option value="EXW">EXW</option>
                  <option value="DDP">DDP</option>
                </select>
              </label>
              <label className="block text-xs">
                <span className="font-semibold text-slate-700 block mb-1">
                  {isVi ? 'Ngày giao kỳ đầu' : 'First Release Date'}
                </span>
                <input
                  type="date"
                  value={nextShipmentDate}
                  onChange={(e) => setNextShipmentDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
                />
              </label>
            </div>
          </div>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Cảng đích nhận hàng định kỳ' : 'Destination Port'}
            </span>
            <input
              type="text"
              required
              value={destinationPort}
              onChange={(e) => setDestinationPort(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {submitting
                ? isVi
                  ? 'Đang khóa hợp đồng...'
                  : 'Locking contract...'
                : isVi
                  ? 'Ký Hợp đồng Khung & Khóa giá'
                  : 'Sign & Lock Blanket PO'}
            </button>
          </div>
        </form>
      )}

      {/* Active Blanket PO Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {contracts.map((c) => {
          const progressPct = Math.round((c.releasedShipments / c.totalShipments) * 100);
          const totalAnnualSavingsUsd = Math.max(
            0,
            (c.spotPriceUsd - c.lockedUnitPriceUsd) * c.qtyPerShipment * c.totalShipments,
          );
          const perTrancheUsd = c.lockedUnitPriceUsd * c.qtyPerShipment;

          return (
            <article
              key={c.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 vs-card-luxury shadow-[0_4px_16px_rgba(15,41,74,0.03)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono-num font-bold text-[#1D4ED8]">
                      {c.contractCode}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs font-medium text-slate-500">
                      {c.incoterm} · {c.destinationPort}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[#0F294A] mt-1">
                    {c.productTitle}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">{c.supplierName}</p>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8]">
                  <Lock className="w-3 h-3" />
                  {c.totalShipments} {isVi ? 'tháng' : 'mos'}
                </span>
              </div>

              {/* Price Lock & Savings Metrics */}
              <div className="grid grid-cols-3 gap-2.5 bg-[#F8FAFC] border border-slate-100 rounded-xl p-3 text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">
                    {isVi ? 'Đơn giá đã khóa' : 'Locked FOB'}
                  </div>
                  <div className="font-mono-num font-bold text-[#0F294A]">
                    {formatMoney(c.lockedUnitPriceUsd, currency)}/{c.unit}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">
                    {isVi ? 'Giá trị / kỳ giao' : 'Per Tranche'}
                  </div>
                  <div className="font-mono-num font-bold text-[#1D4ED8]">
                    {formatMoney(perTrancheUsd, currency)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-emerald-700 inline-flex items-center gap-0.5">
                    <TrendingDown className="w-3 h-3" />
                    {isVi ? 'Tiết kiệm cả kỳ' : 'Total Hedged'}
                  </div>
                  <div className="font-mono-num font-bold text-emerald-700">
                    +{formatMoney(totalAnnualSavingsUsd, currency)}
                  </div>
                </div>
              </div>

              {/* Delivery Schedule Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F294A] inline-flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-[#0284C7]" />
                    {isVi
                      ? `Tiến độ giao: ${c.releasedShipments}/${c.totalShipments} kỳ (${c.qtyPerShipment.toLocaleString()} ${c.unit}/kỳ)`
                      : `Progress: ${c.releasedShipments}/${c.totalShipments} tranches (${c.qtyPerShipment.toLocaleString()} ${c.unit}/mo)`}
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-500">
                    {isVi ? 'Kỳ tới:' : 'Next:'} {c.nextShipmentDate}
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] rounded-full transition-all"
                    style={{ width: `${Math.max(4, progressPct)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500">
                  {isVi ? 'Bên mua:' : 'Buyer:'} {c.buyerName}
                </span>
                {c.releasedShipments < c.totalShipments ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleReleaseTranche(c)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {isVi
                      ? `Giải phóng Kỳ ${c.releasedShipments + 1} (Escrow)`
                      : `Release Tranche #${c.releasedShipments + 1}`}
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    {isVi ? 'Đã hoàn thành hợp đồng' : 'Contract Completed'}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
