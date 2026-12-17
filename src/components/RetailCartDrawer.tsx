import { useState } from 'react';
import { Minus, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { CurrencyCode, LangCode, RetailCartItem } from '../types';
import { CURRENCY_RATES, Dictionary, formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { useAuth } from '../context/AuthContext';
import { createEscrowOrder } from '../services/tradeService';

interface RetailCartDrawerProps {
  open: boolean;
  items: RetailCartItem[];
  lang: LangCode;
  currency: CurrencyCode;
  t: Dictionary;
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onOrderSuccess: (message: string) => void;
}

export function RetailCartDrawer({
  open,
  items,
  lang,
  currency,
  t,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
  onOrderSuccess,
}: RetailCartDrawerProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [address, setAddress] = useState('');
  const [country, setCountry] = useState(profile?.country || (isVi ? 'Việt Nam' : 'United States'));
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const subtotalUsd = items.reduce(
    (sum, item) => sum + item.product.retailPriceUsd * item.quantity,
    0,
  );
  const airExpressUsd = items.length > 0 ? Number((14 + items.length * 4).toFixed(2)) : 0;
  const escrowFeeUsd = Number((subtotalUsd * 0.015).toFixed(2));
  const totalUsd = Number((subtotalUsd + airExpressUsd + escrowFeeUsd).toFixed(2));

  const handleCheckout = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (items.some((i) => i.product.isDemo)) {
      setError(
        isVi
          ? 'Sản phẩm đang dùng dữ liệu mẫu. Hãy vào Quản trị Hệ thống nhấn "Đồng bộ dữ liệu mẫu lên hệ thống" để thanh toán đơn lẻ trực tiếp.'
          : 'Showcase items must be synced to Firestore via Admin CMS before creating live retail Escrow orders.',
      );
      return;
    }
    if (address.trim().length < 5) {
      setError(
        isVi ? 'Vui lòng nhập đầy đủ địa chỉ nhận hàng.' : 'Please enter a full delivery address.',
      );
      return;
    }
    setCheckingOut(true);
    setError('');
    try {
      for (const item of items) {
        await createEscrowOrder({
          orderType: 'retail_express',
          fxLockedCurrency: currency,
          fxLockedRate: CURRENCY_RATES[currency].rate,
          buyerName: profile?.displayName || user.displayName || (isVi ? 'Khách mua lẻ' : 'VietExpress Shopper'),
          buyerCountry: country,
          shippingAddress: address.trim(),
          supplierId: item.product.supplierId,
          supplierOwnerUid: item.product.supplierOwnerUid,
          supplierName: item.product.supplierName,
          productId: item.product.id,
          productTitle: item.product.title,
          quantity: item.quantity,
          unitPriceUsd: item.product.retailPriceUsd,
          freightUsd: Number((airExpressUsd / items.length).toFixed(2)),
          incoterm: 'AIR_EXPRESS',
        });
      }
      onClear();
      onOrderSuccess(
        isVi
          ? 'Đã tạo đơn mua lẻ VietExpress bảo vệ qua Kho Ký Quỹ! Mở mục Quản trị để nạp ký quỹ và theo dõi vận đơn.'
          : 'VietExpress Escrow retail order created! Open Console -> Buyer Account to fund and track shipment.',
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : isVi ? 'Thanh toán thất bại.' : 'Checkout failed.');
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t.cartTitle}
    >
      <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-slate-200">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">{t.cartTitle}</h2>
            <p className="text-xs text-slate-500">
              {isVi ? 'Gửi thẳng từ xưởng Việt Nam · Bảo vệ thanh toán ký quỹ' : 'Direct from Vietnam factories · Escrow protected'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng giỏ hàng' : 'Close bag'}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              {isVi
                ? 'Giỏ hàng lẻ VietExpress đang trống. Thêm sản phẩm từ xưởng Việt Nam để mua từ 1 sản phẩm.'
                : 'Your VietExpress bag is empty. Add single-unit products direct from Vietnamese factories.'}
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.product.id}
                className="flex gap-3.5 pb-4 border-b border-slate-200 last:border-b-0"
              >
                <SafeImage
                  src={item.product.imageUrl}
                  alt={item.product.title}
                  className="w-18 h-18 sm:w-20 sm:h-20 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-500 truncate">{item.product.supplierName}</p>
                  <h3 className="text-sm font-semibold text-slate-900 line-clamp-2">
                    {item.product.title}
                  </h3>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-mono-num text-sm font-semibold text-slate-900">
                      {formatMoney(item.product.retailPriceUsd * item.quantity, currency)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product.id, item.quantity - 1)}
                        aria-label={isVi ? 'Giảm số lượng' : 'Decrease quantity'}
                        className="w-7 h-7 flex items-center justify-center border border-slate-300 rounded text-slate-700 hover:bg-slate-100"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono-num text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.product.id, item.quantity + 1)}
                        aria-label={isVi ? 'Tăng số lượng' : 'Increase quantity'}
                        className="w-7 h-7 flex items-center justify-center border border-slate-300 rounded text-slate-700 hover:bg-slate-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemove(item.product.id)}
                        aria-label={isVi ? 'Xóa khỏi giỏ' : 'Remove item'}
                        className="ml-1 p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-4 sm:p-6 border-t border-slate-200 bg-slate-50 space-y-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <div className="space-y-2">
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder={isVi ? 'Quốc gia nhận hàng' : 'Destination Country'}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={isVi ? 'Số nhà, đường, quận/huyện, tỉnh/thành phố...' : 'Street address, city, postal code'}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>{isVi ? 'Tạm tính tiền hàng' : 'Subtotal'}</span>
                <span className="font-mono-num text-slate-900">{formatMoney(subtotalUsd, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>{isVi ? 'Chuyển phát nhanh hàng không toàn cầu' : 'DHL / Air Express Worldwide'}</span>
                <span className="font-mono-num text-slate-900">{formatMoney(airExpressUsd, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>{isVi ? 'Phí bảo vệ thanh toán ký quỹ (1,5%)' : 'Escrow Protection (1.5%)'}</span>
                <span className="font-mono-num text-slate-900">{formatMoney(escrowFeeUsd, currency)}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-semibold text-slate-900">
                <span>{isVi ? 'Tổng thanh toán' : 'Total'}</span>
                <span className="font-mono-num text-[#C2410C]">{formatMoney(totalUsd, currency)}</span>
              </div>
            </div>

            {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

            <button
              type="button"
              disabled={checkingOut}
              onClick={handleCheckout}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              {t.checkoutEscrow}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
