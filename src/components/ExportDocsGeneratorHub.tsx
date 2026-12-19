import { useMemo, useState } from 'react';
import { CheckSquare, FileCheck2, FileSignature, FileText, Package, Printer, Square } from 'lucide-react';
import { CurrencyCode, Incoterm, LangCode, ProductListing, SupplierStorefront } from '../types';
import { formatMoney } from '../i18n/translations';
import { calculateContainerLoad } from '../lib/tradeCalculators';
import { CompanyLogoBadge } from './CompanyLogoBadge';

interface ExportDocsGeneratorHubProps {
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
}

type DocType = 'sales_contract' | 'commercial_invoice' | 'packing_list' | 'co_checklist';

const CO_FORMS = [
  { id: 'EUR.1', labelVi: 'EUR.1 / REX (Hiệp định EVFTA · EU)', market: 'EU' },
  { id: 'CPTPP', labelVi: 'Form CPTPP (Nhật Bản · Canada · Úc)', market: 'CPTPP' },
  { id: 'RCEP', labelVi: 'Form RCEP (Đông Á & ASEAN)', market: 'RCEP' },
  { id: 'FORM_D', labelVi: 'Form D (Nội khối ASEAN)', market: 'ASEAN' },
  { id: 'FORM_B', labelVi: 'Form B (Hoa Kỳ & Thị trường MFN)', market: 'US/MFN' },
];

const CO_CHECKLIST_ITEMS = [
  {
    id: 'co_app',
    vi: 'Đơn đề nghị cấp C/O khai trên hệ thống điện tử Bộ Công Thương (ECOSYS / eCoSys)',
    en: 'C/O electronic application form submitted on Vietnam MOIT portal (ECOSYS)',
  },
  {
    id: 'inv_pl',
    vi: 'Bản sao Hóa đơn thương mại (Commercial Invoice) & Phiếu đóng gói (Packing List)',
    en: 'Signed Commercial Invoice and Packing List matching cargo details',
  },
  {
    id: 'bl',
    vi: 'Vận đơn đường biển / hàng không (Bill of Lading / Air Waybill)',
    en: 'Original or surrendered Bill of Lading / Air Waybill',
  },
  {
    id: 'customs_decl',
    vi: 'Tờ khai hải quan xuất khẩu đã thông quan (VNACCS)',
    en: 'Cleared Vietnam Customs Export Declaration (VNACCS)',
  },
  {
    id: 'bom',
    vi: 'Bảng kê khai nguyên phụ liệu & hóa đơn đầu vào chứng minh xuất xứ Việt Nam (RVC / CTC)',
    en: 'Bill of Materials & domestic raw material invoices proving origin criteria (RVC / CTC)',
  },
  {
    id: 'phyto',
    vi: 'Giấy chứng nhận kiểm dịch thực vật / động vật / hun trùng (nếu thuộc nhóm nông sản, gỗ)',
    en: 'Phytosanitary / Health / Fumigation Certificate (for agri, seafood, or wood cargo)',
  },
];

export function ExportDocsGeneratorHub({
  suppliers,
  products,
  lang,
  currency,
}: ExportDocsGeneratorHubProps) {
  const isVi = lang === 'vi';
  const [docType, setDocType] = useState<DocType>('sales_contract');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const activeSupplier = useMemo(
    () => suppliers.find((s) => s.id === supplierId) || suppliers[0],
    [suppliers, supplierId],
  );
  const supProducts = useMemo(
    () => products.filter((p) => p.supplierId === activeSupplier?.id),
    [products, activeSupplier],
  );
  const [productId, setProductId] = useState(supProducts[0]?.id || products[0]?.id || '');
  const activeProduct = useMemo(
    () =>
      supProducts.find((p) => p.id === productId) ||
      supProducts[0] ||
      products.find((p) => p.id === productId) ||
      products[0],
    [supProducts, products, productId],
  );

  const [docNumber, setDocNumber] = useState('VS-EXP-2026-051');
  const [docDate, setDocDate] = useState('2026-12-18');
  const [buyerName, setBuyerName] = useState('EuroTrade GmbH');
  const [buyerAddress, setBuyerAddress] = useState('Hafenstrasse 28, 20457 Hamburg, Germany');
  const [incoterm, setIncoterm] = useState<Incoterm>('FOB');
  const [quantity, setQuantity] = useState(activeProduct?.moq || 500);
  const [unitPriceUsd, setUnitPriceUsd] = useState(activeProduct?.tier1PriceUsd || 8.5);
  const [paymentTerms, setPaymentTerms] = useState('30% Escrow Deposit / 70% against B/L copy');
  const [destPort, setDestPort] = useState('Rotterdam Port, Netherlands');
  const [coForm, setCoForm] = useState('EUR.1');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    co_app: true,
    inv_pl: true,
    bl: false,
    customs_decl: false,
    bom: true,
    phyto: false,
  });

  const handleChangeSupplier = (nextId: string) => {
    setSupplierId(nextId);
    const nextProds = products.filter((p) => p.supplierId === nextId);
    if (nextProds[0]) {
      setProductId(nextProds[0].id);
      setQuantity(nextProds[0].moq);
      setUnitPriceUsd(nextProds[0].tier1PriceUsd);
    }
  };

  const handleChangeProduct = (nextId: string) => {
    setProductId(nextId);
    const prod = products.find((p) => p.id === nextId);
    if (prod) {
      setQuantity(prod.moq);
      setUnitPriceUsd(prod.tier1PriceUsd);
    }
  };

  const subtotalUsd = Number((Math.max(1, quantity) * Math.max(0.01, unitPriceUsd)).toFixed(2));
  const load = useMemo(
    () => calculateContainerLoad(Math.max(1, quantity), activeProduct?.category || 'agri_coffee'),
    [quantity, activeProduct],
  );
  const netWeightKg = Number((load.totalWeightKg * 0.91).toFixed(1));
  const checkedCount = Object.values(checkedItems).filter(Boolean).length;

  return (
    <div className="space-y-5">
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
            <FileSignature className="w-4 h-4" />
            {isVi ? 'Trình tạo Bộ Chứng từ Xuất khẩu 1 chạm' : '1-Click Export Docs Generator'}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A]">
            {isVi
              ? 'Hợp đồng Ngoại thương, Hóa đơn, Phiếu Đóng gói & C/O'
              : 'Sales Contract, Commercial Invoice, Packing List & C/O Pack'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            {isVi
              ? 'Tự động điền dữ liệu từ 50 nhà máy và 134 sản phẩm Việt Nam để xem trước chuẩn A4 và in / xuất PDF gửi đối tác quốc tế ngay.'
              : 'Auto-populate clean A4 international trade documents directly from verified factories & SKUs and print/save as PDF in one click.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl whitespace-nowrap self-start md:self-auto"
        >
          <Printer className="w-4 h-4" />
          {isVi ? 'In / Xuất PDF chuẩn A4' : 'Print / Export A4 PDF'}
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Controls */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5 print:hidden">
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { id: 'sales_contract', labelVi: 'Hợp đồng NT', labelEn: 'Sales Contract', icon: FileSignature },
              { id: 'commercial_invoice', labelVi: 'Hóa đơn TM', labelEn: 'Invoice (CI)', icon: FileText },
              { id: 'packing_list', labelVi: 'Phiếu đóng gói', labelEn: 'Packing List', icon: Package },
              { id: 'co_checklist', labelVi: 'Hồ sơ C/O', labelEn: 'C/O Checklist', icon: FileCheck2 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDocType(tab.id as DocType)}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                    docType === tab.id
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isVi ? tab.labelVi : tab.labelEn}</span>
                </button>
              );
            })}
          </div>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Bên bán (Nhà máy VN)' : 'Exporter (VN Factory)'}</span>
            <select
              value={supplierId}
              onChange={(e) => handleChangeSupplier(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.companyName} ({s.province})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Sản phẩm xuất khẩu' : 'Export Product'}</span>
            <select
              value={activeProduct?.id || ''}
              onChange={(e) => handleChangeProduct(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
            >
              {(supProducts.length > 0 ? supProducts : products).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label>
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Số chứng từ' : 'Ref No.'}</span>
              <input
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl font-mono-num"
              />
            </label>
            <label>
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Ngày lập' : 'Issue Date'}</span>
              <input
                type="date"
                value={docDate}
                onChange={(e) => setDocDate(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl font-mono-num"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Bên mua (Buyer)' : 'Buyer Company'}</span>
            <input
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Địa chỉ bên mua' : 'Buyer Address'}</span>
            <input
              value={buyerAddress}
              onChange={(e) => setBuyerAddress(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </label>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <label>
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'SL' : 'Qty'}</span>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2 py-2 border border-slate-300 rounded-xl font-mono-num"
              />
            </label>
            <label>
              <span className="font-semibold text-slate-700 block mb-1">USD/sp</span>
              <input
                type="number"
                step="0.01"
                min={0.01}
                value={unitPriceUsd}
                onChange={(e) => setUnitPriceUsd(Math.max(0.01, Number(e.target.value) || 0.01))}
                className="w-full px-2 py-2 border border-slate-300 rounded-xl font-mono-num"
              />
            </label>
            <label>
              <span className="font-semibold text-slate-700 block mb-1">Incoterm</span>
              <select
                value={incoterm}
                onChange={(e) => setIncoterm(e.target.value as Incoterm)}
                className="w-full px-2 py-2 border border-slate-300 rounded-xl bg-white"
              >
                {(['EXW', 'FOB', 'CIF', 'DDP'] as Incoterm[]).map((inc) => (
                  <option key={inc} value={inc}>
                    {inc}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Cảng đích' : 'Destination Port'}</span>
            <input
              value={destPort}
              onChange={(e) => setDestPort(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </label>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Điều khoản thanh toán' : 'Payment Terms'}</span>
            <input
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
            />
          </label>

          {docType === 'co_checklist' && (
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">{isVi ? 'Mẫu C/O áp dụng' : 'C/O Form Type'}</span>
              <select
                value={coForm}
                onChange={(e) => setCoForm(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
              >
                {CO_FORMS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.labelVi}
                  </option>
                ))}
              </select>
            </label>
          )}
        </section>

        {/* Live A4 Document Preview */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-sm space-y-6">
          {/* Document Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-[#0F294A]">
            <div className="flex items-start gap-3">
              {activeSupplier && (
                <CompanyLogoBadge
                  supplierId={activeSupplier.id}
                  companyName={activeSupplier.companyName}
                  size="md"
                />
              )}
              <div className="space-y-0.5 text-xs">
                <div className="text-sm sm:text-base font-bold text-[#0F294A]">
                  {activeSupplier?.companyName}
                </div>
                <div className="text-slate-600">
                  {activeSupplier?.industrialZone}, {activeSupplier?.province}, Vietnam
                </div>
                <div className="text-slate-500">
                  Certs: {activeSupplier?.certifications.slice(0, 4).join(' · ')}
                </div>
              </div>
            </div>
            <div className="sm:text-right text-xs font-mono-num shrink-0">
              <div className="text-base sm:text-lg font-extrabold tracking-tight text-[#1D4ED8] uppercase font-sans">
                {docType === 'sales_contract'
                  ? 'SALES CONTRACT'
                  : docType === 'commercial_invoice'
                    ? 'COMMERCIAL INVOICE'
                    : docType === 'packing_list'
                      ? 'PACKING LIST'
                      : `C/O CHECKLIST (${coForm})`}
              </div>
              <div className="text-slate-700 font-semibold mt-1">No.: {docNumber}</div>
              <div className="text-slate-500">Date: {docDate}</div>
            </div>
          </div>

          {/* Parties */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <div className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">
                {docType === 'sales_contract' ? 'SELLER / EXPORTER' : 'SHIPPER / EXPORTER'}
              </div>
              <div className="font-bold text-[#0F294A]">{activeSupplier?.companyName}</div>
              <div className="text-slate-600">{activeSupplier?.province}, Vietnam</div>
              <div className="text-slate-600">Port of Loading: {activeProduct?.fobPort || activeSupplier?.exportPorts[0]}</div>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              <div className="font-bold text-slate-500 uppercase tracking-wide text-[10px]">
                {docType === 'sales_contract' ? 'BUYER / IMPORTER' : 'CONSIGNEE / BILL TO'}
              </div>
              <div className="font-bold text-[#0F294A]">{buyerName}</div>
              <div className="text-slate-600">{buyerAddress}</div>
              <div className="text-slate-600">Port of Discharge: {destPort}</div>
            </div>
          </div>

          {/* Document Body */}
          {docType === 'co_checklist' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#0F294A]">
                  {isVi
                    ? `Bộ hồ sơ xin cấp C/O Mẫu ${coForm} — Xuất xứ Việt Nam`
                    : `Document Checklist for C/O Form ${coForm} — Made in Vietnam`}
                </span>
                <span className="font-mono-num font-bold text-emerald-700">
                  {checkedCount} / {CO_CHECKLIST_ITEMS.length} {isVi ? 'đã chuẩn bị' : 'ready'}
                </span>
              </div>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                {CO_CHECKLIST_ITEMS.map((item) => {
                  const checked = Boolean(checkedItems[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setCheckedItems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors"
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span
                        className={`text-xs leading-relaxed ${
                          checked ? 'text-[#0F294A] font-medium' : 'text-slate-600'
                        }`}
                      >
                        {isVi ? item.vi : item.en}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-slate-100 text-[#0F294A]">
                      <th className="p-2.5 border border-slate-300 text-left">Description of Goods</th>
                      <th className="p-2.5 border border-slate-300 text-center">HS Code</th>
                      <th className="p-2.5 border border-slate-300 text-right">Quantity</th>
                      {docType === 'packing_list' ? (
                        <>
                          <th className="p-2.5 border border-slate-300 text-right">Cartons</th>
                          <th className="p-2.5 border border-slate-300 text-right">Net Wt (kg)</th>
                          <th className="p-2.5 border border-slate-300 text-right">Gross Wt (kg)</th>
                          <th className="p-2.5 border border-slate-300 text-right">CBM (m³)</th>
                        </>
                      ) : (
                        <>
                          <th className="p-2.5 border border-slate-300 text-right">Unit Price ({incoterm})</th>
                          <th className="p-2.5 border border-slate-300 text-right">Amount (USD)</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-3 border border-slate-300">
                        <div className="font-bold text-[#0F294A]">{activeProduct?.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Origin: Vietnam · {activeProduct?.certifications.slice(0, 3).join(', ')}
                        </div>
                      </td>
                      <td className="p-3 border border-slate-300 text-center font-mono-num">
                        {activeProduct?.hsCode}
                      </td>
                      <td className="p-3 border border-slate-300 text-right font-mono-num whitespace-nowrap">
                        {quantity.toLocaleString()} {activeProduct?.unit}
                      </td>
                      {docType === 'packing_list' ? (
                        <>
                          <td className="p-3 border border-slate-300 text-right font-mono-num">{load.cartons}</td>
                          <td className="p-3 border border-slate-300 text-right font-mono-num">{netWeightKg}</td>
                          <td className="p-3 border border-slate-300 text-right font-mono-num">{load.totalWeightKg}</td>
                          <td className="p-3 border border-slate-300 text-right font-mono-num font-bold">{load.totalCbm}</td>
                        </>
                      ) : (
                        <>
                          <td className="p-3 border border-slate-300 text-right font-mono-num">
                            ${unitPriceUsd.toFixed(2)}
                          </td>
                          <td className="p-3 border border-slate-300 text-right font-mono-num font-bold text-[#0F294A]">
                            ${subtotalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </>
                      )}
                    </tr>
                  </tbody>
                </table>
              </div>

              {docType !== 'packing_list' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-[#F8FBFF] border border-[#DCE7F7] rounded-xl text-xs">
                  <div>
                    <span className="text-slate-500">Payment Terms: </span>
                    <strong className="text-[#0F294A]">{paymentTerms}</strong>
                  </div>
                  <div className="font-mono-num text-right">
                    <div className="text-sm font-extrabold text-[#1D4ED8]">
                      TOTAL ({incoterm}): ${subtotalUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      ≈ {formatMoney(subtotalUsd, currency)}
                    </div>
                  </div>
                </div>
              )}

              {docType === 'sales_contract' && (
                <div className="text-[11px] text-slate-600 space-y-1.5 leading-relaxed">
                  <div><strong>1. Incoterms 2020:</strong> {incoterm} {activeProduct?.fobPort || activeSupplier?.exportPorts[0]} → {destPort}.</div>
                  <div><strong>2. Shipment & Lead Time:</strong> Within {activeProduct?.leadTimeDays || 18} days after Escrow deposit confirmation. Recommended equipment: {load.recommendedContainer}.</div>
                  <div><strong>3. Quality & Inspection:</strong> Pre-shipment QC per AQL 2.5 standard. Original Certificate of Origin ({coForm}) issued by Vietnam MOIT / VCCI.</div>
                  <div><strong>4. Governing Terms:</strong> Protected under VietSource Milestone Escrow Trade Assurance.</div>
                </div>
              )}
            </>
          )}

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 pt-6 border-t border-slate-200 text-xs text-center">
            <div className="space-y-10">
              <div className="font-bold text-[#0F294A]">FOR & ON BEHALF OF SELLER</div>
              <div className="border-t border-slate-300 pt-2 text-slate-500">
                {activeSupplier?.companyName}
              </div>
            </div>
            <div className="space-y-10">
              <div className="font-bold text-[#0F294A]">FOR & ON BEHALF OF BUYER</div>
              <div className="border-t border-slate-300 pt-2 text-slate-500">{buyerName}</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
