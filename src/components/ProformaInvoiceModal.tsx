import { Download, FileCheck2, Lock, Printer, ShieldCheck, X } from 'lucide-react';
import { CurrencyCode, EscrowOrder, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';
import { calculateContainerLoad } from '../lib/tradeCalculators';

interface ProformaInvoiceModalProps {
  order: EscrowOrder;
  lang: LangCode;
  currency: CurrencyCode;
  onClose: () => void;
}

export function ProformaInvoiceModal({
  order,
  lang,
  currency,
  onClose,
}: ProformaInvoiceModalProps) {
  const isVi = lang === 'vi';
  const subtotalUsd = Number((order.quantity * order.unitPriceUsd).toFixed(2));
  const isSplit = order.paymentPlan === 'split_30_70';
  const isLc = order.settlementMethod === 'lc_sight';
  const deposit30Usd = Number((order.totalUsd * 0.3).toFixed(2));
  const balance70Usd = Number((order.totalUsd - deposit30Usd).toFixed(2));
  const load = calculateContainerLoad(order.quantity, 'agri_coffee');
  const issueDate = new Date().toISOString().slice(0, 10);

  const settlementText = isLc
    ? isVi
      ? 'Thư Tín Dụng ngân hàng (L/C trả ngay) kèm bộ chứng từ xuất khẩu'
      : 'Bank Irrevocable L/C at Sight against verified export documents'
    : isSplit
      ? isVi
        ? 'Ký quỹ chia đợt 30% cọc sản xuất / 70% khi có vận đơn gốc'
        : '30% Production Deposit / 70% Against B/L via VietSource Escrow'
      : isVi
        ? 'Ký quỹ toàn bộ 100% tại Kho Ký Quỹ trung gian'
        : '100% VietSource Escrow Vault';

  const handleDownloadCsv = () => {
    const rows = [
      [isVi ? 'Loại chứng từ' : 'Document', isVi ? 'Hóa đơn chiếu lệ & Hợp đồng xuất khẩu ký quỹ' : 'Proforma Invoice & Escrow Sales Contract'],
      [isVi ? 'Mã hợp đồng / Đơn hàng' : 'Contract / Order Code', order.orderCode],
      [isVi ? 'Ngày phát hành' : 'Issue Date', issueDate],
      [isVi ? 'Nhà xuất khẩu (Việt Nam)' : 'Exporter (Vietnam)', order.supplierName],
      [isVi ? 'Bên nhập khẩu' : 'Importer (Buyer)', `${order.buyerName} (${order.buyerCountry})`],
      [isVi ? 'Địa chỉ giao nhận' : 'Consignee Address', order.shippingAddress],
      [isVi ? 'Mô tả hàng hóa' : 'Product Description', order.productTitle],
      [isVi ? 'Số lượng' : 'Quantity', String(order.quantity)],
      [isVi ? 'Đơn giá (USD)' : 'Unit Price (USD)', String(order.unitPriceUsd)],
      [isVi ? 'Thành tiền hàng (USD)' : 'Goods Subtotal (USD)', String(subtotalUsd)],
      [isVi ? 'Cước vận tải (USD)' : 'Logistics / Freight (USD)', String(order.freightUsd)],
      [isVi ? 'Phí bảo đảm ký quỹ (USD)' : 'Escrow Assurance Fee (USD)', String(order.escrowFeeUsd)],
      [isVi ? 'Tổng giá trị hợp đồng (USD)' : 'Grand Total (USD)', String(order.totalUsd)],
      [isVi ? 'Điều kiện giao hàng' : 'Incoterms 2020', order.incoterm],
      [isVi ? 'Phương thức thanh toán' : 'Payment Terms', settlementText],
      [
        isVi ? 'Khóa tỷ giá bảo vệ' : 'FX Rate Lock',
        order.fxLockedCurrency
          ? `${order.fxLockedCurrency} (${order.fxLockedRate || 1})`
          : 'USD (1)',
      ],
      [
        isVi ? 'Đóng gói ước tính' : 'Est. Cartons / CBM',
        `${load.cartons} ${isVi ? 'thùng' : 'ctns'} / ${load.totalCbm} m³ (${load.recommendedContainer})`,
      ],
      [isVi ? 'Mã vận đơn / Theo dõi' : 'Tracking / B/L', order.trackingNumber || (isVi ? 'Cấp khi xếp tàu' : 'Pending Shipment')],
      [
        isVi ? 'Chứng từ xuất khẩu đính kèm' : 'Attached Export Docs',
        order.tradeDocs && order.tradeDocs.length > 0 ? order.tradeDocs.join(' | ') : '-',
      ],
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HopDong_${order.orderCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${isVi ? 'Hóa đơn chiếu lệ & Hợp đồng' : 'Proforma Invoice'} ${order.orderCode}`}
    >
      <div className="bg-white border border-slate-300 rounded-t-2xl sm:rounded-xl w-full max-w-3xl max-h-[94vh] sm:max-h-[92vh] overflow-y-auto">
        {/* Toolbar */}
        <div className="sticky top-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
            {isVi ? 'Hóa đơn chiếu lệ & Hợp đồng' : 'Proforma Invoice & Escrow Contract'} · {order.orderCode}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200"
            >
              <Download className="w-3.5 h-3.5" />
              {isVi ? 'Xuất CSV' : 'Export CSV'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C]"
            >
              <Printer className="w-3.5 h-3.5" />
              {isVi ? 'In / Lưu PDF' : 'Print / Save PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isVi ? 'Đóng' : 'Close'}
              className="p-1.5 text-slate-500 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-5 sm:p-8 space-y-5 sm:space-y-6 text-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-5 border-b border-slate-200">
            <div>
              <div className="text-lg sm:text-xl font-bold tracking-tight">VietSource Global</div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isVi
                  ? 'Hóa đơn chiếu lệ · Bảng kê đóng gói · Hợp đồng bảo đảm thanh toán xuất khẩu'
                  : 'Proforma Invoice (PI) · Packing Summary · Escrow Trade Assurance Contract'}
              </p>
            </div>
            <div className="sm:text-right text-xs font-mono-num space-y-0.5">
              <div className="font-bold text-sm">{isVi ? 'Số hợp đồng' : 'PI'} #{order.orderCode}</div>
              <div className="text-slate-600">{isVi ? 'Ngày lập:' : 'Date:'} {issueDate}</div>
              <div className="text-slate-600">{isVi ? 'Điều kiện giao:' : 'Incoterms:'} {order.incoterm}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 text-xs">
            <div className="space-y-1">
              <div className="font-semibold text-slate-500">
                {isVi ? 'BÊN XUẤT KHẨU / NHÀ SẢN XUẤT (VIỆT NAM)' : 'EXPORTER / MANUFACTURER (VIETNAM)'}
              </div>
              <div className="text-sm font-bold text-slate-900">{order.supplierName}</div>
              <div className="text-slate-600">
                {isVi ? 'Xuất xứ hàng hóa: Cộng hòa Xã hội Chủ nghĩa Việt Nam' : 'Country of Origin: Socialist Republic of Vietnam'}
              </div>
              <div className="text-slate-600">
                {isVi
                  ? 'Chứng nhận ưu đãi thuế: C/O Form EUR.1 / CPTPP / Form D / Form B'
                  : 'Preferential C/O Eligibility: Form EUR.1 / CPTPP / Form D / Form B'}
              </div>
            </div>
            <div className="space-y-1">
              <div className="font-semibold text-slate-500">
                {isVi ? 'BÊN NHẬP KHẨU / NGƯỜI NHẬN HÀNG' : 'IMPORTER / CONSIGNEE'}
              </div>
              <div className="text-sm font-bold text-slate-900">{order.buyerName}</div>
              <div className="text-slate-600">
                {isVi ? 'Thị trường nhận:' : 'Destination Country:'} {order.buyerCountry}
              </div>
              <div className="text-slate-600">
                {isVi ? 'Địa chỉ giao nhận:' : 'Consignee Address:'} {order.shippingAddress}
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse border border-slate-200 min-w-[440px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">{isVi ? 'Mô tả hàng hóa' : 'Description of Goods'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{isVi ? 'Số lượng' : 'Qty'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{isVi ? 'Đơn giá' : 'Unit Price'}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{isVi ? 'Thành tiền' : 'Amount'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{order.productTitle}</div>
                    <div className="text-slate-500 mt-0.5">
                      {isVi ? 'Xuất xứ: Việt Nam' : 'Origin: Vietnam'}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num">{order.quantity.toLocaleString()}</td>
                  <td className="py-3 px-3 text-right font-mono-num">
                    {formatMoney(order.unitPriceUsd, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num font-semibold">
                    {formatMoney(subtotalUsd, currency)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals & Packing List Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <div className="font-semibold text-slate-900">
                {isVi ? 'Thông số đóng gói & Vận đơn dự kiến' : 'Estimated Packing & Load Summary'}
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Số kiện xuất khẩu' : 'Export Cartons'}</span>
                <span className="font-mono-num text-slate-900">
                  {load.cartons} {isVi ? 'thùng' : 'ctns'}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Thể tích / Tổng trọng lượng' : 'Total Volume / Gross Wt'}</span>
                <span className="font-mono-num text-slate-900">
                  {load.totalCbm} m³ · {load.totalWeightKg} kg
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Loại container khuyến nghị' : 'Container Allocation'}</span>
                <span className="font-semibold text-slate-900">{load.recommendedContainer}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Số vận đơn (B/L)' : 'Bill of Lading / Tracking'}</span>
                <span className="font-mono-num text-slate-900">
                  {order.trackingNumber || (isVi ? 'Cập nhật khi xuất cảng' : 'Issued upon loading')}
                </span>
              </div>
              {order.fxLockedCurrency && (
                <div className="flex justify-between text-emerald-800 pt-1 border-t border-slate-200">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Lock className="w-3 h-3" />
                    {isVi ? 'Tỷ giá đã khóa' : 'Locked FX Rate'}
                  </span>
                  <span className="font-mono-num font-bold">
                    1 USD = {(order.fxLockedRate || 1).toLocaleString()} {order.fxLockedCurrency}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Thành tiền hàng' : 'Goods Subtotal'}</span>
                <span className="font-mono-num text-slate-900">{formatMoney(subtotalUsd, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? `Cước vận tải (${order.incoterm})` : `Logistics & Freight (${order.incoterm})`}</span>
                <span className="font-mono-num text-slate-900">
                  {formatMoney(order.freightUsd, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isVi ? 'Phí bảo vệ ký quỹ (1,5%)' : 'VietSource Escrow Assurance (1.5%)'}</span>
                <span className="font-mono-num text-slate-900">
                  {formatMoney(order.escrowFeeUsd, currency)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold">
                <span>{isVi ? 'Tổng giá trị hợp đồng' : 'Contract Total'}</span>
                <span className="font-mono-num text-[#C2410C]">
                  {formatMoney(order.totalUsd, currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Attached Export Trade Documents */}
          {order.tradeDocs && order.tradeDocs.length > 0 && (
            <div className="p-4 border border-slate-200 bg-slate-50 rounded-lg text-xs space-y-2">
              <div className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-[#C2410C]" />
                {isVi ? 'Bộ chứng từ xuất khẩu đính kèm' : 'Attached Export Trade Documents'}
              </div>
              <div className="flex flex-wrap gap-2">
                {order.tradeDocs.map((docItem) => (
                  <span
                    key={docItem}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded font-medium text-slate-800"
                  >
                    {docItem}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Escrow Settlement Clauses */}
          <div className="p-4 border border-emerald-200 bg-emerald-50/70 rounded-lg text-xs space-y-1.5">
            <div className="font-bold text-emerald-900 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {isVi ? `Điều khoản thanh toán (${settlementText})` : `Settlement Terms (${settlementText})`}
            </div>
            {isLc ? (
              <p className="text-emerald-900 leading-relaxed">
                {isVi
                  ? 'Thanh toán qua Thư Tín Dụng không hủy ngang trả ngay (L/C trả ngay) do ngân hàng người mua phát hành. Ngân hàng giải ngân khi nhà máy Việt Nam xuất trình đủ Vận đơn gốc, Chứng nhận xuất xứ C/O và Chứng thư kiểm định đạt chuẩn.'
                  : 'Payment secured by Irrevocable L/C at Sight. Issuing bank settles upon exporter presenting original Bill of Lading, Certificate of Origin, and passed QC inspection report.'}
              </p>
            ) : isSplit ? (
              <p className="text-emerald-900 leading-relaxed">
                {isVi ? (
                  <>
                    Đợt 1 (Cọc sản xuất 30%):{' '}
                    <strong className="font-mono-num">{formatMoney(deposit30Usd, currency)}</strong> khóa tại Kho Ký Quỹ trước khi sản xuất. Đợt 2 (Thanh toán 70% còn lại):{' '}
                    <strong className="font-mono-num">{formatMoney(balance70Usd, currency)}</strong> nạp khi có vận đơn và báo cáo kiểm định; giải ngân 100% cho nhà máy sau khi người mua xác nhận nhận hàng.
                  </>
                ) : (
                  <>
                    Tranche 1 (30% Production Deposit):{' '}
                    <strong className="font-mono-num">{formatMoney(deposit30Usd, currency)}</strong> locked in VietSource Escrow Vault prior to manufacturing. Tranche 2 (70% Balance):{' '}
                    <strong className="font-mono-num">{formatMoney(balance70Usd, currency)}</strong> funded upon verified Bill of Lading / QC report; 100% released after buyer confirmation.
                  </>
                )}
              </p>
            ) : (
              <p className="text-emerald-900 leading-relaxed">
                {isVi ? (
                  <>
                    100% giá trị hợp đồng (
                    <strong className="font-mono-num">{formatMoney(order.totalUsd, currency)}</strong>) được bảo vệ tại Kho Ký Quỹ trung gian và chỉ giải ngân cho nhà sản xuất sau khi người mua nghiệm thu hàng hóa.
                  </>
                ) : (
                  <>
                    100% contract value (
                    <strong className="font-mono-num">{formatMoney(order.totalUsd, currency)}</strong>) is held in VietSource Escrow Vault and released strictly upon buyer delivery &amp; quality acceptance.
                  </>
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
