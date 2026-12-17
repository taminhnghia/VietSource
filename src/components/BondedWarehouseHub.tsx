import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, MapPin, Package, Plus, ShieldCheck, Truck, X } from 'lucide-react';
import {
  BondedHubName,
  BondedWarehouseStock,
  CurrencyCode,
  LangCode,
  ProductCategory,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import {
  consignBondedStock,
  createEscrowOrder,
  getDemoBondedStock,
  reserveBondedStock,
  subscribeToBondedStock,
} from '../services/tradeService';
import { PRODUCT_IMAGES } from '../data/seedCatalog';
import { SafeImage } from './SafeImage';

interface BondedWarehouseHubProps {
  mySuppliers: SupplierStorefront[];
  lang: LangCode;
  currency: CurrencyCode;
  onOrderCreated: (msg: string) => void;
}

const HUBS: BondedHubName[] = [
  'Rotterdam (EU)',
  'Los Angeles (US)',
  'Osaka (JP)',
  'Busan (KR)',
];

const CATEGORIES: ProductCategory[] = [
  'agri_coffee',
  'wood_furniture',
  'garment_textile',
  'cnc_electronics',
  'ceramics_craft',
  'packaging_logistics',
];

export function BondedWarehouseHub({
  mySuppliers,
  lang,
  currency,
  onOrderCreated,
}: BondedWarehouseHubProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';

  const [liveItems, setLiveItems] = useState<BondedWarehouseStock[]>([]);
  const [hubFilter, setHubFilter] = useState<BondedHubName | 'all'>('all');
  const [showConsignForm, setShowConsignForm] = useState(false);
  const [buyingItem, setBuyingItem] = useState<BondedWarehouseStock | null>(null);
  const [orderQty, setOrderQty] = useState(20);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Consign new stock form state
  const [selectedSupplierId, setSelectedSupplierId] = useState(mySuppliers[0]?.id || '');
  const [productTitle, setProductTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('agri_coffee');
  const [warehouseHub, setWarehouseHub] = useState<BondedHubName>('Rotterdam (EU)');
  const [deliveryHours, setDeliveryHours] = useState<24 | 48>(24);
  const [unitPriceUsd, setUnitPriceUsd] = useState(12);
  const [minOrderQty, setMinOrderQty] = useState(10);
  const [availableUnits, setAvailableUnits] = useState(500);
  const [unit, setUnit] = useState('kg');
  const [hsCode, setHsCode] = useState('0901.11');

  useEffect(() => {
    const unsub = subscribeToBondedStock((items) => setLiveItems(items));
    return () => unsub();
  }, []);

  const allItems = useMemo(() => {
    return [...liveItems, ...getDemoBondedStock()];
  }, [liveItems]);

  const filteredItems = useMemo(() => {
    if (hubFilter === 'all') return allItems;
    return allItems.filter((item) => item.warehouseHub === hubFilter);
  }, [allItems, hubFilter]);

  const handleConsign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    const sup = mySuppliers.find((s) => s.id === (selectedSupplierId || mySuppliers[0]?.id));
    if (!sup) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Bạn cần mở Gian hàng Nhà máy trong mục Quản trị trước khi ký gửi hàng sang kho ngoại quan.'
          : 'Register your Factory Storefront in Console before consigning overseas bonded stock.',
      });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const catImgMap: Record<ProductCategory, string> = {
        agri_coffee: PRODUCT_IMAGES.coffee,
        wood_furniture: PRODUCT_IMAGES.furniture,
        garment_textile: PRODUCT_IMAGES.garment,
        cnc_electronics: PRODUCT_IMAGES.cnc,
        ceramics_craft: PRODUCT_IMAGES.ceramic,
        packaging_logistics: PRODUCT_IMAGES.cnc,
      };
      const created = await consignBondedStock({
        supplier: sup,
        productTitle,
        category,
        imageUrl: catImgMap[category],
        warehouseHub,
        deliveryHours,
        unitPriceUsd,
        minOrderQty,
        availableUnits,
        unit,
        hsCode,
      });
      setProductTitle('');
      setShowConsignForm(false);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã ký gửi thành công ${created.availableUnits.toLocaleString()} ${created.unit} "${created.productTitle}" tại kho ${created.warehouseHub}!`
          : `Consigned ${created.availableUnits.toLocaleString()} ${created.unit} at ${created.warehouseHub}!`,
      });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Consignment failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleExpressOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !buyingItem) {
      await signInWithGoogle();
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const qty = Math.max(buyingItem.minOrderQty, Math.min(buyingItem.availableUnits, orderQty));
      const order = await createEscrowOrder({
        orderType: 'b2b_wholesale',
        buyerName: profile?.companyName || profile?.displayName || user.displayName || 'Global Buyer',
        buyerCountry: buyingItem.warehouseHub,
        shippingAddress: `${deliveryAddress} (Xuất kho ${buyingItem.warehouseHub} · Giao ${buyingItem.deliveryHours}h)`,
        supplierId: buyingItem.supplierId,
        supplierOwnerUid: buyingItem.supplierOwnerUid,
        supplierName: buyingItem.supplierName,
        productId: buyingItem.productId,
        productTitle: `[Kho Ngoại quan ${buyingItem.warehouseHub}] ${buyingItem.productTitle}`,
        quantity: qty,
        unitPriceUsd: buyingItem.unitPriceUsd,
        freightUsd: 35,
        incoterm: 'DDP',
      });
      if (!buyingItem.isDemo) {
        await reserveBondedStock(buyingItem, qty);
      }
      setBuyingItem(null);
      setDeliveryAddress('');
      onOrderCreated(
        isVi
          ? `Đã đặt giao nhanh ${buyingItem.deliveryHours}h từ kho ${buyingItem.warehouseHub} · Mã đơn Ký quỹ ${order.orderCode}!`
          : `Placed ${buyingItem.deliveryHours}h Express Order from ${buyingItem.warehouseHub} (${order.orderCode})!`,
      );
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Express order failed.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Bright Luxury Header */}
      <section className="bg-gradient-to-br from-white via-[#F7FAFF] to-[#EFF6FF] border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
            <Truck className="w-4 h-4" />
            {isVi ? 'Sàn Ký gửi Kho Ngoại quan & Giao nhanh 48h' : 'Overseas Bonded Warehouse & 48h Express Fulfillment'}
          </p>
          <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
            {isVi
              ? 'Hàng Việt Nam sẵn kho Mỹ · EU · Nhật · Hàn — Nhận trong 24–48 giờ'
              : 'Vietnam Export Stock Ready in US · EU · Japan · Korea — 24–48h Delivery'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {isVi
              ? 'Các nhà máy Việt Nam đẩy sẵn hàng đã thông quan sang kho vệ tinh nước ngoài. Người mua sỉ và lẻ quốc tế đặt mua trực tiếp, giao nội địa 24–48 giờ mà không cần chờ 28 ngày tàu biển.'
              : 'Vietnamese factories pre-position customs-cleared stock in international hubs. Buyers receive DDP delivery in 24–48 hours with zero ocean transit wait.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!user) {
              signInWithGoogle();
              return;
            }
            setShowConsignForm((v) => !v);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors whitespace-nowrap self-start md:self-auto shadow-xs"
        >
          <Plus className="w-4 h-4" />
          {isVi ? 'Ký gửi hàng sang Kho Ngoại quan' : 'Consign Overseas Stock'}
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

      {/* Consign Form */}
      {showConsignForm && (
        <form
          onSubmit={handleConsign}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F294A]">
              {isVi ? 'Ký gửi lô hàng vào Kho Ngoại quan Quốc tế' : 'Consign Batch to Overseas Bonded Hub'}
            </h3>
            <button type="button" onClick={() => setShowConsignForm(false)} className="text-slate-400 hover:text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>

          {mySuppliers.length === 0 ? (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-xl">
              {isVi
                ? 'Bạn chưa có Gian hàng Nhà máy. Hãy mở gian hàng nhanh trong mục Quản trị -> Tạo & Trang trí Gian hàng Nhanh để ký gửi hàng sang kho Mỹ/EU.'
                : 'Register your Factory Storefront in Console first to consign inventory.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <label className="block">
                <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Nhà máy ký gửi' : 'Factory'}</span>
                <select
                  value={selectedSupplierId || mySuppliers[0].id}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {mySuppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.companyName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Kho ngoại quan đích' : 'Destination Hub'}</span>
                <select
                  value={warehouseHub}
                  onChange={(e) => setWarehouseHub(e.target.value as BondedHubName)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {HUBS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Cam kết giao nội địa' : 'Local SLA'}</span>
                <select
                  value={deliveryHours}
                  onChange={(e) => setDeliveryHours(Number(e.target.value) as 24 | 48)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value={24}>{isVi ? 'Giao hỏa tốc 24 giờ' : '24h Express'}</option>
                  <option value={48}>{isVi ? 'Giao nhanh 48 giờ' : '48h Express'}</option>
                </select>
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Tên sản phẩm ký gửi' : 'Product Title'}</span>
              <input
                required
                minLength={3}
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                placeholder={isVi ? 'VD: Hạt điều rang muối đóng hộp thiếc 500g (Sẵn kho Rotterdam)' : 'e.g. Roasted Cashews 500g Tin (Rotterdam Stock)'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Ngành hàng' : 'Category'}</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[lang][c]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Đơn giá DDP (USD)' : 'DDP Price (USD)'}</span>
              <input
                type="number"
                step="0.1"
                min={0.5}
                required
                value={unitPriceUsd}
                onChange={(e) => setUnitPriceUsd(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Đặt tối thiểu' : 'MOQ'}</span>
              <input
                type="number"
                min={1}
                required
                value={minOrderQty}
                onChange={(e) => setMinOrderQty(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Tồn kho ký gửi' : 'Stock Units'}</span>
              <input
                type="number"
                min={1}
                required
                value={availableUnits}
                onChange={(e) => setAvailableUnits(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Đơn vị' : 'Unit'}</span>
              <input
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block col-span-2 md:col-span-1">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Mã HS' : 'HS Code'}</span>
              <input
                required
                value={hsCode}
                onChange={(e) => setHsCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowConsignForm(false)} className="px-4 py-2 text-xs text-slate-600">
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={busy || mySuppliers.length === 0}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isVi ? 'Xác nhận ký gửi tồn kho' : 'Confirm Hub Consignment'}
            </button>
          </div>
        </form>
      )}

      {/* Hub Filter Row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setHubFilter('all')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
            hubFilter === 'all'
              ? 'bg-[#0F294A] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          {isVi ? 'Tất cả kho quốc tế' : 'All Overseas Hubs'}
        </button>
        {HUBS.map((hub) => (
          <button
            key={hub}
            type="button"
            onClick={() => setHubFilter(hub)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
              hubFilter === hub
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {hub}
          </button>
        ))}
      </div>

      {/* Inventory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredItems.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_2px_10px_rgba(15,41,74,0.03)] hover:border-[#93C5FD] transition-colors"
          >
            <div>
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden relative">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.productTitle}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-4 space-y-2">
                <div className="text-[11px] text-slate-500 flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1D4ED8] inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {item.warehouseHub}
                  </span>
                  <span className="font-semibold text-emerald-700 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {item.deliveryHours}h
                  </span>
                </div>

                <h3 className="text-sm font-bold text-[#0F294A] line-clamp-2 leading-snug">
                  {item.productTitle}
                </h3>

                <p className="text-xs text-slate-500 truncate">{item.supplierName}</p>

                <div className="pt-1 flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-base font-bold font-mono-num text-[#0F294A]">
                      {formatMoney(item.unitPriceUsd, currency)}
                      <span className="text-[11px] font-normal text-slate-500"> / {item.unit}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      {isVi ? 'Tối thiểu' : 'MOQ'} {item.minOrderQty} · {isVi ? 'Sẵn kho' : 'Stock'}{' '}
                      {item.availableUnits.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-2">
              <div className="text-[11px] text-slate-600 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {isVi ? 'Đã thông quan DDP · Giao nội địa' : 'Customs-cleared DDP · Local dispatch'}
              </div>
              <button
                type="button"
                disabled={item.availableUnits < item.minOrderQty}
                onClick={() => {
                  if (!user) {
                    signInWithGoogle();
                    return;
                  }
                  setBuyingItem(item);
                  setOrderQty(item.minOrderQty);
                  setDeliveryAddress(
                    item.warehouseHub.includes('EU')
                      ? 'Amsterdam, Netherlands'
                      : item.warehouseHub.includes('US')
                        ? 'Los Angeles, CA, USA'
                        : item.warehouseHub.includes('JP')
                          ? 'Osaka, Japan'
                          : 'Seoul, South Korea',
                  );
                }}
                className="w-full py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
              >
                <Package className="w-3.5 h-3.5" />
                {isVi ? `Đặt giao nhanh ${item.deliveryHours}h` : `Order ${item.deliveryHours}h Express`}
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Express Order Modal */}
      {buyingItem && (
        <div className="fixed inset-0 z-50 bg-[#0F294A]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handleExpressOrder}
            className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-md p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1D4ED8]">
                  {buyingItem.warehouseHub} · {isVi ? `Giao nội địa ${buyingItem.deliveryHours} giờ` : `${buyingItem.deliveryHours}h Local Dispatch`}
                </p>
                <h3 className="text-base font-bold text-[#0F294A]">{buyingItem.productTitle}</h3>
              </div>
              <button type="button" onClick={() => setBuyingItem(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? `Số lượng (${buyingItem.unit}, tối thiểu ${buyingItem.minOrderQty})` : `Quantity (MOQ ${buyingItem.minOrderQty})`}
              </span>
              <input
                type="number"
                min={buyingItem.minOrderQty}
                max={buyingItem.availableUnits}
                required
                value={orderQty}
                onChange={(e) => setOrderQty(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Địa chỉ nhận hàng nội địa' : 'Local Delivery Address'}
              </span>
              <input
                required
                minLength={4}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>

            <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Tiền hàng DDP đã thông quan' : 'Cleared Goods Value'}</span>
                <span className="font-mono-num">
                  {formatMoney(orderQty * buyingItem.unitPriceUsd, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? `Vận chuyển hỏa tốc ${buyingItem.deliveryHours}h` : `${buyingItem.deliveryHours}h Local Courier`}</span>
                <span className="font-mono-num">{formatMoney(35, currency)}</span>
              </div>
              <div className="flex justify-between font-bold text-[#0F294A] text-sm pt-1 border-t border-slate-200">
                <span>{isVi ? 'Tổng thanh toán Ký quỹ' : 'Total Escrow'}</span>
                <span className="font-mono-num text-[#1D4ED8]">
                  {formatMoney(orderQty * buyingItem.unitPriceUsd + 35, currency)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBuyingItem(null)} className="px-4 py-2 text-xs text-slate-600">
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-50"
              >
                {isVi ? 'Xác nhận đặt giao nhanh 48h' : 'Place 48h Express Order'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
