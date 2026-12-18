import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  FileSpreadsheet,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  EscrowOrder,
  LangCode,
  OrderIncoterm,
  ProductListing,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import { SafeImage } from './SafeImage';
import { computeExportReadiness } from '../lib/exportReadiness';
import { BRAND_ASSETS } from '../data/seedCatalog';

interface ProformaInvoiceModalProps {
  order?: EscrowOrder;
  supplier?: SupplierStorefront;
  products?: ProductListing[];
  initialProduct?: ProductListing | null;
  initialTab?: 'pi' | 'catalog';
  lang: LangCode;
  currency: CurrencyCode;
  onClose: () => void;
}

const DESTINATION_PORTS = [
  { id: 'Rotterdam, Netherlands (EU)', freight20ft: 1450 },
  { id: 'Los Angeles, USA (USWC)', freight20ft: 1890 },
  { id: 'Hamburg, Germany (EU)', freight20ft: 1520 },
  { id: 'Tokyo / Osaka, Japan', freight20ft: 780 },
  { id: 'Busan, South Korea', freight20ft: 690 },
  { id: 'Sydney, Australia', freight20ft: 1120 },
];

export function ProformaInvoiceModal({
  order,
  supplier,
  products = [],
  initialProduct,
  initialTab = 'pi',
  lang,
  currency,
  onClose,
}: ProformaInvoiceModalProps) {
  const isVi = lang === 'vi';
  const [tab, setTab] = useState<'pi' | 'catalog'>(order ? 'pi' : initialTab);
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProduct?.id || products[0]?.id || '',
  );
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0] || null,
    [products, selectedProductId],
  );

  const [quantity, setQuantity] = useState<number>(
    order?.quantity || initialProduct?.moq || products[0]?.moq || 100,
  );
  const [incoterm, setIncoterm] = useState<OrderIncoterm>(order?.incoterm || 'FOB');
  const [destPort, setDestPort] = useState<string>(
    order?.shippingAddress || DESTINATION_PORTS[0].id,
  );
  const [paymentTerm, setPaymentTerm] = useState<'escrow_30_70' | 'lc_sight' | 'net_60'>(
    order?.settlementMethod === 'lc_sight'
      ? 'lc_sight'
      : order?.settlementMethod === 'net_60'
        ? 'net_60'
        : 'escrow_30_70',
  );
  const [buyerCompany, setBuyerCompany] = useState(
    order?.buyerName ||
      (isVi ? 'Công ty Nhập khẩu Đối tác Quốc tế' : 'Global Import Partner Co., Ltd.'),
  );
  const [buyerCountry, setBuyerCountry] = useState(order?.buyerCountry || 'EU / USA');
  const [copied, setCopied] = useState(false);

  const invoiceRef = useMemo(() => {
    if (order?.orderCode) return `PI-${order.orderCode}`;
    const code = (supplier?.id || 'VNSR').slice(-4).toUpperCase();
    return `PI-VS2026-${code}-${String(quantity).slice(0, 3)}`;
  }, [order?.orderCode, supplier?.id, quantity]);

  const readiness = useMemo(
    () => (supplier ? computeExportReadiness(supplier, products) : null),
    [supplier, products],
  );

  // Automatic Tier 1 / Tier 2 / Tier 3 pricing calculation (or fixed from order)
  const pricing = useMemo(() => {
    if (order) {
      const subtotalUsd = Number((order.unitPriceUsd * order.quantity).toFixed(2));
      return {
        unitPriceUsd: order.unitPriceUsd,
        subtotalUsd,
        freightUsd: order.freightUsd,
        escrowUsd: order.escrowFeeUsd,
        grandTotalUsd: order.totalUsd,
        activeTier: 1,
      };
    }
    if (!selectedProduct) {
      return { unitPriceUsd: 0, subtotalUsd: 0, freightUsd: 0, escrowUsd: 0, grandTotalUsd: 0, activeTier: 1 };
    }
    let unitPriceUsd = selectedProduct.tier1PriceUsd || selectedProduct.fobPriceMaxUsd;
    let activeTier = 1;
    if (quantity >= selectedProduct.tier3Qty && selectedProduct.tier3PriceUsd > 0) {
      unitPriceUsd = selectedProduct.tier3PriceUsd;
      activeTier = 3;
    } else if (quantity >= selectedProduct.tier2Qty && selectedProduct.tier2PriceUsd > 0) {
      unitPriceUsd = selectedProduct.tier2PriceUsd;
      activeTier = 2;
    }
    const subtotalUsd = Number((unitPriceUsd * quantity).toFixed(2));
    const destObj = DESTINATION_PORTS.find((d) => d.id === destPort) || DESTINATION_PORTS[0];
    const freightUsd =
      incoterm === 'FOB' || incoterm === 'EXW'
        ? 0
        : incoterm === 'CIF'
          ? destObj.freight20ft
          : Math.round(destObj.freight20ft * 1.32);
    const escrowUsd = Number((subtotalUsd * 0.015).toFixed(2));
    const grandTotalUsd = Number((subtotalUsd + freightUsd + escrowUsd).toFixed(2));
    return { unitPriceUsd, subtotalUsd, freightUsd, escrowUsd, grandTotalUsd, activeTier };
  }, [order, selectedProduct, quantity, incoterm, destPort]);

  const exporterName = order?.supplierName || supplier?.companyName || 'VietSource Partner Factory';
  const lineTitle = order?.productTitle || selectedProduct?.title || '';
  const lineQty = order ? order.quantity : quantity;
  const lineUnit = order ? (isVi ? 'đv' : 'units') : selectedProduct?.unit || 'units';

  const handleCopySummary = () => {
    const summary = [
      `PROFORMA INVOICE: ${invoiceRef}`,
      `Exporter: ${exporterName}`,
      `Buyer: ${buyerCompany} (${buyerCountry})`,
      `Product: ${lineTitle}${selectedProduct ? ` | HS Code: ${selectedProduct.hsCode}` : ''}`,
      `Quantity: ${lineQty} ${lineUnit} | Unit Price: ${formatMoney(pricing.unitPriceUsd, currency)}`,
      `Incoterm: ${incoterm} · ${destPort}`,
      `Grand Total: ${formatMoney(pricing.grandTotalUsd, currency)}`,
    ].join('\n');
    navigator.clipboard?.writeText(summary).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F294A]/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Trình tạo Báo giá PI & Catalog Xuất khẩu PDF' : 'Proforma Invoice & PDF Catalog Generator'}
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Action Header (hidden when printing) */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-gradient-to-r from-[#F8FBFF] via-white to-[#F0F7FF] flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            {supplier ? (
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setTab('pi')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    tab === 'pi' ? 'bg-[#1D4ED8] text-white' : 'text-slate-600 hover:text-[#0F294A]'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  {isVi ? 'Báo giá Proforma Invoice (PI)' : 'Proforma Invoice (PI)'}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('catalog')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                    tab === 'catalog' ? 'bg-[#1D4ED8] text-white' : 'text-slate-600 hover:text-[#0F294A]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {isVi ? 'Catalog Gian hàng PDF' : 'Export Catalog PDF'}
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0F294A]">
                <FileSpreadsheet className="w-4 h-4 text-[#1D4ED8]" />
                {isVi ? `Hóa đơn Chiếu lệ (PI) · ${invoiceRef}` : `Proforma Invoice · ${invoiceRef}`}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {tab === 'pi' && (
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-lg hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied
                  ? isVi
                    ? 'Đã sao chép PI'
                    : 'PI Copied'
                  : isVi
                    ? 'Sao chép tóm tắt'
                    : 'Copy Summary'}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white vs-btn-royal rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" />
              {isVi ? 'In / Xuất tệp PDF' : 'Print / Save PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isVi ? 'Đóng' : 'Close'}
              className="p-1.5 text-slate-500 hover:text-[#0F294A] rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Document Workspace */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#F8FAFC]">
          {tab === 'pi' || !supplier ? (
            <div className={`grid grid-cols-1 ${order ? '' : 'lg:grid-cols-12'} gap-5 items-start`}>
              {/* Interactive PI Controls (only shown in Storefront PI Builder mode; hidden on print) */}
              {!order && (
                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5 text-xs print:hidden">
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    {isVi ? 'Thiết lập Thông số Báo giá (PI)' : 'Configure Proforma Invoice'}
                  </h3>

                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">
                      {isVi ? 'Chọn sản phẩm xuất khẩu' : 'Select Export SKU'}
                    </span>
                    <select
                      value={selectedProduct?.id || ''}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSelectedProductId(nextId);
                        const nextProd = products.find((p) => p.id === nextId);
                        if (nextProd) setQuantity(nextProd.moq);
                      }}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-[#0F294A]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block space-y-1">
                      <span className="font-semibold text-slate-700">
                        {isVi ? `Số lượng (${selectedProduct?.unit || 'unit'})` : 'Quantity'}
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono-num text-[#0F294A]"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="font-semibold text-slate-700">Incoterms 2020</span>
                      <select
                        value={incoterm}
                        onChange={(e) => setIncoterm(e.target.value as OrderIncoterm)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-[#0F294A]"
                      >
                        <option value="FOB">FOB ({selectedProduct?.fobPort || 'VN Port'})</option>
                        <option value="CIF">CIF (Cảng đích)</option>
                        <option value="DDP">DDP (Giao tận kho)</option>
                        <option value="EXW">EXW (Tại xưởng)</option>
                      </select>
                    </label>
                  </div>

                  {selectedProduct && (
                    <div className="p-2.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl space-y-1 text-[11px]">
                      <div className="font-semibold text-[#1D4ED8]">
                        {isVi ? 'Tự động áp dụng giá theo bậc số lượng:' : 'Auto-applied Volume Tier:'}
                      </div>
                      <div className="grid grid-cols-3 gap-1 font-mono-num text-center">
                        <div
                          className={`p-1.5 rounded-lg ${
                            pricing.activeTier === 1 ? 'bg-[#1D4ED8] text-white font-bold' : 'bg-white text-slate-600'
                          }`}
                        >
                          <div>≥{selectedProduct.tier1Qty}</div>
                          <div>{formatMoney(selectedProduct.tier1PriceUsd, currency)}</div>
                        </div>
                        <div
                          className={`p-1.5 rounded-lg ${
                            pricing.activeTier === 2 ? 'bg-[#1D4ED8] text-white font-bold' : 'bg-white text-slate-600'
                          }`}
                        >
                          <div>≥{selectedProduct.tier2Qty}</div>
                          <div>{formatMoney(selectedProduct.tier2PriceUsd, currency)}</div>
                        </div>
                        <div
                          className={`p-1.5 rounded-lg ${
                            pricing.activeTier === 3 ? 'bg-[#1D4ED8] text-white font-bold' : 'bg-white text-slate-600'
                          }`}
                        >
                          <div>≥{selectedProduct.tier3Qty}</div>
                          <div>{formatMoney(selectedProduct.tier3PriceUsd, currency)}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">
                      {isVi ? 'Cảng đích dự kiến' : 'Destination Port'}
                    </span>
                    <select
                      value={destPort}
                      onChange={(e) => setDestPort(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-[#0F294A]"
                    >
                      {DESTINATION_PORTS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.id}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">
                      {isVi ? 'Điều khoản thanh toán' : 'Payment Terms'}
                    </span>
                    <select
                      value={paymentTerm}
                      onChange={(e) => setPaymentTerm(e.target.value as 'escrow_30_70' | 'lc_sight' | 'net_60')}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white text-[#0F294A]"
                    >
                      <option value="escrow_30_70">
                        {isVi ? 'Ký quỹ VietSource 30% cọc / 70% sau B/L' : 'VietSource Escrow 30% Deposit / 70% B/L'}
                      </option>
                      <option value="lc_sight">
                        {isVi ? 'Thư tín dụng L/C trả ngay (L/C at Sight)' : 'Irrevocable L/C at Sight'}
                      </option>
                      <option value="net_60">
                        {isVi ? 'Công nợ trả chậm 60 ngày (Net-60)' : 'Net-60 Trade Credit Line'}
                      </option>
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">
                      {isVi ? 'Tên Doanh nghiệp Mua hàng' : 'Buyer Company Name'}
                    </span>
                    <input
                      type="text"
                      value={buyerCompany}
                      onChange={(e) => setBuyerCompany(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-[#0F294A]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-semibold text-slate-700">
                      {isVi ? 'Quốc gia / Thị trường nhập khẩu' : 'Destination Country'}
                    </span>
                    <input
                      type="text"
                      value={buyerCountry}
                      onChange={(e) => setBuyerCountry(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-[#0F294A]"
                    />
                  </label>
                </div>
              )}

              {/* Printable Proforma Invoice Document Sheet */}
              <div className={`${order ? 'max-w-4xl mx-auto w-full' : 'lg:col-span-8'} bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6`}>
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b-2 border-[#0F294A]">
                  <div className="flex items-center gap-3">
                    <img
                      src={BRAND_ASSETS.logo}
                      alt="VietSource Global"
                      className="w-12 h-12 rounded-xl object-contain border border-slate-200 p-1"
                    />
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                        VietSource Global · Official Export Proforma Invoice
                      </div>
                      <h2 className="text-xl font-extrabold text-[#0F294A]">
                        {isVi ? 'HÓA ĐƠN CHIẾU LỆ XUẤT KHẨU (PI)' : 'PROFORMA INVOICE'}
                      </h2>
                    </div>
                  </div>
                  <div className="text-right text-xs font-mono-num space-y-0.5">
                    <div className="font-bold text-[#0F294A]">{invoiceRef}</div>
                    <div className="text-slate-500">
                      {isVi ? 'Ngày phát hành:' : 'Issue Date:'} {new Date().toLocaleDateString(isVi ? 'vi-VN' : 'en-US')}
                    </div>
                    <div className="text-[#0284C7] font-semibold">
                      {isVi ? 'Hiệu lực báo giá: 15 ngày' : 'Validity: 15 Days'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {isVi ? 'Bên Xuất Khẩu (Nhà Máy Việt Nam)' : 'Exporter / Manufacturer'}
                    </div>
                    <div className="font-bold text-[#0F294A] text-sm">{exporterName}</div>
                    {supplier && (
                      <>
                        <div className="text-slate-600">
                          {supplier.industrialZone}, {supplier.province}, Việt Nam
                        </div>
                        <div className="text-[11px] text-[#1D4ED8] font-medium">
                          {supplier.certifications.slice(0, 4).join(' · ')}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {isVi ? 'Bên Nhập Khẩu (Khách Mua Hàng)' : 'Consignee / Buyer'}
                    </div>
                    <div className="font-bold text-[#0F294A] text-sm">{buyerCompany}</div>
                    <div className="text-slate-600">{buyerCountry}</div>
                    <div className="text-[11px] text-slate-500">
                      {isVi ? 'Cảng đích / Địa chỉ:' : 'Destination:'} {destPort}
                    </div>
                  </div>
                </div>

                {lineTitle ? (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#0F294A] text-white">
                          <th className="py-2.5 px-3 font-semibold">{isVi ? 'Mô tả hàng hóa & Quy cách' : 'Description of Goods'}</th>
                          <th className="py-2.5 px-3 font-semibold font-mono-num">{isVi ? 'Mã HS' : 'HS Code'}</th>
                          <th className="py-2.5 px-3 font-semibold font-mono-num text-right">{isVi ? 'SL' : 'Qty'}</th>
                          <th className="py-2.5 px-3 font-semibold font-mono-num text-right">{isVi ? 'Đơn giá' : 'Unit Price'}</th>
                          <th className="py-2.5 px-3 font-semibold font-mono-num text-right">{isVi ? 'Thành tiền' : 'Amount'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        <tr>
                          <td className="py-3 px-3">
                            <div className="font-bold text-[#0F294A]">{lineTitle}</div>
                            {selectedProduct && (
                              <div className="text-[11px] text-slate-500 mt-0.5">{selectedProduct.specsSummary}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono-num text-slate-700">
                            {selectedProduct?.hsCode || 'VN-EXP'}
                          </td>
                          <td className="py-3 px-3 font-mono-num text-right">
                            {lineQty.toLocaleString()} {lineUnit}
                          </td>
                          <td className="py-3 px-3 font-mono-num text-right font-semibold">
                            {formatMoney(pricing.unitPriceUsd, currency)}
                          </td>
                          <td className="py-3 px-3 font-mono-num text-right font-bold text-[#0F294A]">
                            {formatMoney(pricing.subtotalUsd, currency)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    {isVi ? 'Nhà máy chưa có sản phẩm để lập báo giá.' : 'No products available for invoice.'}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div>
                      <strong className="text-[#0F294A]">{isVi ? 'Điều kiện giao hàng:' : 'Incoterm:'}</strong>{' '}
                      {incoterm} · {selectedProduct?.fobPort || supplier?.exportPorts[0] || destPort}
                    </div>
                    <div>
                      <strong className="text-[#0F294A]">{isVi ? 'Thanh toán:' : 'Payment:'}</strong>{' '}
                      {paymentTerm === 'lc_sight'
                        ? 'Irrevocable L/C at Sight'
                        : paymentTerm === 'net_60'
                          ? 'Net-60 Trade Credit'
                          : isVi
                            ? 'Ký quỹ VietSource 30% / 70%'
                            : 'VietSource Escrow 30% / 70%'}
                    </div>
                    <div>
                      <strong className="text-[#0F294A]">{isVi ? 'Chứng từ đi kèm:' : 'Export Docs:'}</strong>{' '}
                      {order?.tradeDocs?.length
                        ? order.tradeDocs.join(', ')
                        : 'Commercial Invoice, Packing List, B/L, C/O Form EUR.1 / CPTPP, QC Report'}
                    </div>
                  </div>

                  <div className="p-4 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>{isVi ? 'Tiền hàng xuất xưởng' : 'Goods Subtotal'}</span>
                      <span className="font-mono-num font-semibold text-[#0F294A]">
                        {formatMoney(pricing.subtotalUsd, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>{isVi ? `Cước quốc tế (${incoterm})` : `Freight (${incoterm})`}</span>
                      <span className="font-mono-num font-semibold text-[#0F294A]">
                        {pricing.freightUsd > 0 ? formatMoney(pricing.freightUsd, currency) : isVi ? 'Người mua chỉ định' : 'Buyer Nominated'}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>{isVi ? 'Bảo đảm Ký quỹ (1,5%)' : 'Escrow Assurance (1.5%)'}</span>
                      <span className="font-mono-num font-semibold text-[#0F294A]">
                        {formatMoney(pricing.escrowUsd, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-[#1D4ED8] pt-2 border-t border-slate-200">
                      <span>{isVi ? 'TỔNG GIÁ TRỊ PI' : 'TOTAL PI VALUE'}</span>
                      <span className="font-mono-num">{formatMoney(pricing.grandTotalUsd, currency)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Printable Export Storefront Catalog Sheet */
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pb-6 border-b border-slate-200">
                <div className="sm:col-span-5 aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                  <SafeImage src={supplier.coverImage} alt={supplier.companyName} className="w-full h-full object-cover" />
                </div>
                <div className="sm:col-span-7 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                    <Award className="w-4 h-4" />
                    {isVi
                      ? `CATALOG XUẤT KHẨU CHÍNH THỨC · ĐIỂM SẴN SÀNG ${readiness?.score ?? 92}/100`
                      : `OFFICIAL EXPORT CATALOG · READINESS ${readiness?.score ?? 92}/100`}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F294A]">{supplier.companyName}</h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{supplier.description}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">
                    <span><strong>{isVi ? 'Ngành chính:' : 'Sector:'}</strong> {CATEGORY_LABELS[lang][supplier.mainCategory]}</span>
                    <span><strong>{isVi ? 'KCN:' : 'Zone:'}</strong> {supplier.industrialZone}</span>
                    <span><strong>{isVi ? 'Cảng xuất:' : 'Ports:'}</strong> {supplier.exportPorts.join(', ')}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl">
                  <span className="text-slate-500 block">{isVi ? 'Kim ngạch năm' : 'Annual Export'}</span>
                  <span className="font-mono-num font-bold text-[#0F294A] text-sm">{supplier.annualExportUsd}</span>
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl">
                  <span className="text-slate-500 block">{isVi ? 'Nhân sự' : 'Workforce'}</span>
                  <span className="font-bold text-[#0F294A] text-sm">{supplier.employeeRange}</span>
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl">
                  <span className="text-slate-500 block">{isVi ? 'Tỷ lệ phản hồi' : 'Response Rate'}</span>
                  <span className="font-mono-num font-bold text-emerald-700 text-sm">{supplier.responseRatePct}%</span>
                </div>
                <div className="p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl">
                  <span className="text-slate-500 block">{isVi ? 'Chứng chỉ' : 'Certifications'}</span>
                  <span className="font-bold text-[#1D4ED8] text-sm">{supplier.certifications.length} {isVi ? 'chuẩn quốc tế' : 'standards'}</span>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#0F294A]">
                  {isVi ? `Bảng giá Xuất khẩu & Sản phẩm Chủ lực (${products.length} mã)` : `Export Price List (${products.length} SKUs)`}
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F8FBFF] border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-3 font-semibold">{isVi ? 'Sản phẩm' : 'Product'}</th>
                        <th className="py-2.5 px-3 font-semibold font-mono-num">{isVi ? 'Mã HS' : 'HS Code'}</th>
                        <th className="py-2.5 px-3 font-semibold font-mono-num">{isVi ? 'MOQ' : 'MOQ'}</th>
                        <th className="py-2.5 px-3 font-semibold font-mono-num text-right">{isVi ? 'Bậc 1 / Bậc 3 (FOB)' : 'Tier 1 / Tier 3'}</th>
                        <th className="py-2.5 px-3 font-semibold font-mono-num text-right">{isVi ? 'Giá Mẫu' : 'Sample'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {products.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <SafeImage src={p.imageUrl} alt={p.title} className="w-10 h-10 rounded-lg object-cover shrink-0" />
                              <div>
                                <div className="font-semibold text-[#0F294A]">{p.title}</div>
                                <div className="text-[10px] text-slate-500">{p.fobPort} · {p.leadTimeDays} {isVi ? 'ngày' : 'd'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono-num text-slate-600">{p.hsCode}</td>
                          <td className="py-2.5 px-3 font-mono-num">{p.moq} {p.unit}</td>
                          <td className="py-2.5 px-3 font-mono-num text-right font-bold text-[#1D4ED8]">
                            {formatMoney(p.tier1PriceUsd, currency)} → {formatMoney(p.tier3PriceUsd, currency)}
                          </td>
                          <td className="py-2.5 px-3 font-mono-num text-right text-slate-700">
                            {formatMoney(p.samplePriceUsd, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <ShieldCheck className="w-4 h-4" />
                  {isVi
                    ? 'Hồ sơ xác thực trên nền tảng xuất khẩu VietSource Global · Bảo vệ giao dịch 100% qua Ký quỹ'
                    : 'Verified on VietSource Global Export Platform · 100% Escrow Protected'}
                </span>
                <span className="font-mono-num">ID: {supplier.id}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
