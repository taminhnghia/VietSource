import { useState } from 'react';
import { CheckCircle2, PackageCheck, Plane, ShieldCheck, Trash2, X } from 'lucide-react';
import { CurrencyCode, LangCode, SampleBasketItem } from '../types';
import { formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { useAuth } from '../context/AuthContext';
import { createEscrowOrder } from '../services/tradeService';

interface SampleHubDrawerProps {
  open: boolean;
  items: SampleBasketItem[];
  lang: LangCode;
  currency: CurrencyCode;
  onClose: () => void;
  onUpdateCourier: (
    productId: string,
    courier: SampleBasketItem['courier'],
    airFreightUsd: number,
  ) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onOrderSuccess: (message: string) => void;
}

const COURIER_RATES: Record<SampleBasketItem['courier'], number> = {
  'DHL Express': 24,
  'FedEx IE': 19,
  'UPS Worldwide': 21,
};

export function SampleHubDrawer({
  open,
  items,
  lang,
  currency,
  onClose,
  onUpdateCourier,
  onRemove,
  onClear,
  onOrderSuccess,
}: SampleHubDrawerProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [address, setAddress] = useState(
    profile?.country ? `${profile.companyName || profile.displayName}, ${profile.country}` : '',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const totalSamplesUsd = items.reduce((s, i) => s + i.product.samplePriceUsd, 0);
  const totalFreightUsd = items.reduce((s, i) => s + i.airFreightUsd, 0);
  const escrowFeeUsd = Number((totalSamplesUsd * 0.015).toFixed(2));
  const grandTotalUsd = Number((totalSamplesUsd + totalFreightUsd + escrowFeeUsd).toFixed(2));

  const handleCheckoutAll = async () => {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (items.length === 0) return;
    if (items.some((i) => i.product.isDemo)) {
      setError(
        isVi
          ? 'Một số mẫu thử đang là dữ liệu giới thiệu. Quản trị viên hãy vào Quản trị Hệ thống nhấn "Đồng bộ dữ liệu mẫu lên hệ thống" trước.'
          : 'Sync showcase items to Firestore in Admin CMS before placing live sample orders.',
      );
      return;
    }
    if (address.trim().length < 4) {
      setError(
        isVi
          ? 'Vui lòng nhập địa chỉ nhận mẫu chuyển phát nhanh quốc tế.'
          : 'Please enter your international air courier delivery address.',
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const codes: string[] = [];
      for (const item of items) {
        const ord = await createEscrowOrder({
          orderType: 'sample',
          paymentPlan: 'full_100',
          settlementMethod: 'escrow_vault',
          buyerName: profile?.displayName || user.displayName || (isVi ? 'Khách mua hàng' : 'Global Buyer'),
          buyerCountry: profile?.country || 'International',
          shippingAddress: `${address.trim()} (${item.courier})`,
          supplierId: item.product.supplierId,
          supplierOwnerUid: item.product.supplierOwnerUid,
          supplierName: item.product.supplierName,
          productId: item.product.id,
          productTitle: `[${isVi ? 'Mẫu thử' : 'Sample'} · ${item.courier}] ${item.product.title}`,
          quantity: 1,
          unitPriceUsd: item.product.samplePriceUsd,
          freightUsd: item.airFreightUsd,
          incoterm: 'AIR_EXPRESS',
        });
        codes.push(ord.orderCode);
      }
      onClear();
      onClose();
      onOrderSuccess(
        isVi
          ? `Đã tạo ${codes.length} đơn mẫu thử tập trung (${codes.join(', ')}). Phí mẫu sẽ được tự động khấu trừ khi bạn chốt đơn sỉ với nhà máy tương ứng!`
          : `Created ${codes.length} consolidated sample orders (${codes.join(', ')}). Sample fees auto-deduct on your official bulk order!`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể đặt khay mẫu thử.'
            : 'Sample checkout failed.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end items-end sm:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Khay đặt & so sánh hàng mẫu đa nhà máy' : 'Multi-Factory Sample Hub'}
    >
      <div className="bg-white w-full sm:max-w-xl h-[92vh] sm:h-full rounded-t-2xl sm:rounded-none flex flex-col border-t sm:border-t-0 sm:border-l border-slate-200">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#C2410C]" />
              {isVi
                ? `Khay hàng mẫu đa nhà máy (${items.length})`
                : `Multi-Factory Sample Hub (${items.length})`}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              {isVi
                ? 'So sánh giá mẫu, cước bay quốc tế & tự động khấu trừ 100% phí mẫu khi chốt đơn sỉ'
                : 'Compare samples side-by-side · 100% auto-deducted on bulk wholesale order'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {items.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <Plane className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                {isVi ? 'Khay mẫu thử đang trống' : 'Your sample tray is empty'}
              </p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                {isVi
                  ? 'Mở chi tiết bất kỳ sản phẩm sỉ nào và nhấn "Thêm vào khay mẫu" để gom mẫu từ nhiều xưởng Việt Nam trong một lần đặt.'
                  : 'Open any wholesale product and click "Add to Sample Hub" to consolidate samples from multiple Vietnamese factories.'}
              </p>
            </div>
          ) : (
            <>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  {isVi
                    ? 'Chính sách hoàn phí mẫu: Khi bạn đặt đơn hàng sỉ chính thức đạt số lượng tối thiểu với nhà máy, 100% phí hàng mẫu đã thanh toán sẽ tự động trừ thẳng vào giá trị hợp đồng.'
                    : 'Sample Fee Credit Policy: 100% of paid sample fees automatically deduct from your official bulk order with the same factory.'}
                </span>
              </div>

              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="p-3.5 border border-slate-200 rounded-xl space-y-3 bg-white"
                  >
                    <div className="flex gap-3">
                      <SafeImage
                        src={item.product.imageUrl}
                        alt={item.product.title}
                        className="w-16 h-16 rounded-lg object-cover bg-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-slate-500 truncate">
                              {item.product.supplierName} · {item.product.supplierProvince}
                            </p>
                            <h3 className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-1">
                              {item.product.title}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemove(item.product.id)}
                            aria-label={isVi ? 'Xóa khỏi khay mẫu' : 'Remove sample'}
                            className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-num text-slate-600">
                          <span>
                            {isVi ? 'Giá mẫu:' : 'Sample:'}{' '}
                            <strong className="text-slate-900">
                              {formatMoney(item.product.samplePriceUsd, currency)}
                            </strong>
                          </span>
                          <span>·</span>
                          <span>
                            {isVi ? 'Đơn sỉ tối thiểu:' : 'MOQ:'} {item.product.moq} {item.product.unit}
                          </span>
                          <span>·</span>
                          <span>
                            {isVi ? 'Giá sỉ:' : 'FOB:'} {formatMoney(item.product.fobPriceMinUsd, currency)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <label className="inline-flex items-center gap-2">
                        <span className="text-slate-500">{isVi ? 'Hãng chuyển phát:' : 'Courier:'}</span>
                        <select
                          value={item.courier}
                          onChange={(e) => {
                            const next = e.target.value as SampleBasketItem['courier'];
                            onUpdateCourier(item.product.id, next, COURIER_RATES[next]);
                          }}
                          className="px-2 py-1 border border-slate-300 rounded-md text-xs bg-white text-slate-900"
                        >
                          <option value="DHL Express">DHL Express (3–4 {isVi ? 'ngày' : 'days'})</option>
                          <option value="FedEx IE">FedEx IE (4–6 {isVi ? 'ngày' : 'days'})</option>
                          <option value="UPS Worldwide">UPS Worldwide (4–5 {isVi ? 'ngày' : 'days'})</option>
                        </select>
                      </label>
                      <span className="font-mono-num text-slate-700 font-semibold">
                        {isVi ? 'Cước bay:' : 'Air:'} {formatMoney(item.airFreightUsd, currency)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-4 sm:p-6 border-t border-slate-200 bg-slate-50 space-y-3.5">
            <label className="block text-xs">
              <span className="font-medium text-slate-700 block mb-1">
                {isVi ? 'Địa chỉ văn phòng nhận mẫu chuyển phát nhanh' : 'International Sample Delivery Address'}
              </span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={
                  isVi
                    ? 'Tên công ty, địa chỉ đường, thành phố, mã bưu điện...'
                    : 'Company, street address, city, postal code, country...'
                }
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
              />
            </label>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>
                  {isVi ? `Tổng phí mẫu (${items.length} nhà máy)` : `Samples Subtotal (${items.length} factories)`}
                </span>
                <span className="font-mono-num text-slate-900">{formatMoney(totalSamplesUsd, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Cước chuyển phát nhanh quốc tế' : 'International Air Express'}</span>
                <span className="font-mono-num text-slate-900">{formatMoney(totalFreightUsd, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Phí bảo đảm ký quỹ (1,5%)' : 'Escrow Assurance (1.5%)'}</span>
                <span className="font-mono-num text-slate-900">{formatMoney(escrowFeeUsd, currency)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                <span>{isVi ? 'Tổng thanh toán khay mẫu' : 'Consolidated Sample Total'}</span>
                <span className="font-mono-num text-[#C2410C]">{formatMoney(grandTotalUsd, currency)}</span>
              </div>
            </div>

            {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckoutAll}
              className="w-full py-3 px-4 text-xs sm:text-sm font-semibold text-white bg-[#C2410C] rounded-lg hover:bg-[#9A3412] disabled:opacity-50 transition-colors"
            >
              {submitting
                ? isVi
                  ? 'Đang tạo đơn hàng mẫu...'
                  : 'Creating sample orders...'
                : isVi
                  ? `Đặt toàn bộ ${items.length} mẫu thử qua Ký quỹ`
                  : `Order All ${items.length} Samples via Escrow`}
            </button>

            <p className="text-[11px] text-slate-500 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              {isVi
                ? 'Theo dõi vận đơn từng nhà máy trong Quản trị · Hoàn 100% phí mẫu vào đơn sỉ'
                : 'Track every courier AWB in Console · 100% credited toward bulk orders'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
