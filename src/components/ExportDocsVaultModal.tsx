import { useState } from 'react';
import { FileCheck2, FileText, Package, Printer, ShieldCheck, X } from 'lucide-react';
import { CurrencyCode, EscrowOrder, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';

interface ExportDocsVaultModalProps {
  order: EscrowOrder;
  lang: LangCode;
  currency: CurrencyCode;
  onClose: () => void;
}

type DocTab = 'packing_list' | 'co_form' | 'sales_contract';
type CoFormType = 'EUR.1 (EVFTA - EU 0%)' | 'CPTPP (Japan / AU / CA 0%)' | 'Form D (ATIGA ASEAN 0%)';

export function ExportDocsVaultModal({
  order,
  lang,
  currency,
  onClose,
}: ExportDocsVaultModalProps) {
  const isVi = lang === 'vi';
  const [activeDoc, setActiveDoc] = useState<DocTab>('packing_list');
  const [coFormType, setCoFormType] = useState<CoFormType>('EUR.1 (EVFTA - EU 0%)');

  // Auto-calculated container & packing specifications from order quantity
  const unitsPerCarton = order.quantity >= 500 ? 25 : Math.max(1, Math.min(10, order.quantity));
  const totalCartons = Math.max(1, Math.ceil(order.quantity / unitsPerCarton));
  const netWeightKg = Number((order.quantity * 1.05).toFixed(1));
  const grossWeightKg = Number((netWeightKg * 1.08 + totalCartons * 0.6).toFixed(1));
  const totalCbm = Number(Math.max(0.4, totalCartons * 0.068).toFixed(2));
  const suggestedContainer =
    totalCbm > 32 ? '1 x 40HC Container' : totalCbm > 14 ? '1 x 20GP Container' : 'LCL Consolidated Export';
  const docDate = new Date().toLocaleDateString('vi-VN');
  const contractNo = `VS-SC-${order.orderCode.replace(/[^A-Z0-9]/g, '').slice(-8)}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F294A]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Tủ Hồ sơ Xuất khẩu Tự động' : 'Automated Export Documents Vault'}
    >
      <div className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header Bar */}
        <div className="px-5 py-4 bg-[#0F294A] text-[#F8FAFC] flex items-center justify-between gap-3 shrink-0 no-print">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#7DD3FC] inline-flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5" />
              {isVi ? 'Tủ Hồ sơ Xuất khẩu Chuẩn Hải quan Tự động' : 'Automated Customs & Export Documents Vault'}
            </div>
            <h2 className="text-sm sm:text-base font-bold truncate mt-0.5">
              {order.orderCode} · {order.productTitle}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] bg-[#7DD3FC] rounded-lg hover:bg-[#38BDF8] whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              {isVi ? 'In / Lưu PDF' : 'Print / Save PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isVi ? 'Đóng' : 'Close'}
              className="p-1.5 text-[#CBD5E1] hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3-Document Tab Switcher */}
        <div className="px-5 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center gap-2 overflow-x-auto shrink-0 no-print">
          {(
            [
              { id: 'packing_list', icon: Package, vi: '1. Phiếu Đóng gói (Packing List)', en: '1. Packing List' },
              { id: 'co_form', icon: ShieldCheck, vi: '2. Chứng nhận Xuất xứ (C/O)', en: '2. Certificate of Origin (C/O)' },
              { id: 'sales_contract', icon: FileText, vi: '3. Hợp đồng Song ngữ Việt – Anh', en: '3. Bilingual Sales Contract' },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeDoc === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveDoc(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0F294A] text-[#F8FAFC]'
                    : 'bg-white border border-[#E2E8F0] text-slate-700 hover:border-[#1D4ED8]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {isVi ? tab.vi : tab.en}
              </button>
            );
          })}
        </div>

        {/* Document Preview Paper */}
        <div className="p-5 sm:p-8 overflow-y-auto flex-1 bg-white text-slate-900">
          {activeDoc === 'packing_list' && (
            <div className="space-y-6 text-xs sm:text-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0F294A] pb-4">
                <div>
                  <div className="text-lg font-bold text-[#0F294A] tracking-tight">
                    PHIẾU ĐÓNG GÓI HÀNG XUẤT KHẨU / EXPORT PACKING LIST
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {isVi ? 'Chứng từ hải quan sinh tự động bởi VietSource Global' : 'Customs-ready packing declaration generated by VietSource Global'}
                  </div>
                </div>
                <div className="text-right font-mono-num text-xs space-y-0.5">
                  <div>
                    <strong>No:</strong> PL-{order.orderCode}
                  </div>
                  <div>
                    <strong>Date:</strong> {docDate}
                  </div>
                  <div>
                    <strong>Incoterm:</strong> {order.incoterm}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-1">
                  <div className="font-bold text-[#0F294A]">NGƯỜI XUẤT KHẨU / EXPORTER (SHIPPER)</div>
                  <div className="font-semibold">{order.supplierName}</div>
                  <div className="text-slate-600">Socialist Republic of Vietnam · Verified Export Factory</div>
                </div>
                <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-1">
                  <div className="font-bold text-[#0F294A]">NGƯỜI NHẬP KHẨU / CONSIGNEE (BUYER)</div>
                  <div className="font-semibold">{order.buyerName}</div>
                  <div className="text-slate-600">{order.shippingAddress || 'International Port of Discharge'}</div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-[#E2E8F0] border-collapse">
                  <thead className="bg-[#0F294A] text-[#F8FAFC]">
                    <tr>
                      <th className="p-2.5 border border-[#234770]">Ký mã hiệu / Marks</th>
                      <th className="p-2.5 border border-[#234770]">Mô tả hàng hóa / Description</th>
                      <th className="p-2.5 border border-[#234770] text-right">Số lượng / Qty</th>
                      <th className="p-2.5 border border-[#234770] text-right">Số kiện / Cartons</th>
                      <th className="p-2.5 border border-[#234770] text-right">N.W (kg)</th>
                      <th className="p-2.5 border border-[#234770] text-right">G.W (kg)</th>
                      <th className="p-2.5 border border-[#234770] text-right">Thể tích (CBM)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="p-2.5 border border-[#E2E8F0] font-mono-num">
                        VS-{order.orderCode.slice(-5)}<br />MADE IN VIETNAM
                      </td>
                      <td className="p-2.5 border border-[#E2E8F0] font-semibold">
                        {order.productTitle}
                        <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                          Export 5-ply moisture-proof carton packaging · {suggestedContainer}
                        </div>
                      </td>
                      <td className="p-2.5 border border-[#E2E8F0] text-right font-mono-num">
                        {order.quantity.toLocaleString()}
                      </td>
                      <td className="p-2.5 border border-[#E2E8F0] text-right font-mono-num">
                        {totalCartons.toLocaleString()} CTNS
                      </td>
                      <td className="p-2.5 border border-[#E2E8F0] text-right font-mono-num">{netWeightKg}</td>
                      <td className="p-2.5 border border-[#E2E8F0] text-right font-mono-num">{grossWeightKg}</td>
                      <td className="p-2.5 border border-[#E2E8F0] text-right font-mono-num">{totalCbm} m³</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 text-xs font-mono-num">
                <div>
                  <span className="text-slate-500 block">Tổng kiện</span>
                  <strong className="text-[#0F294A]">{totalCartons} Cartons</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Khối lượng tịnh (N.W)</span>
                  <strong className="text-[#0F294A]">{netWeightKg} kg</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Tổng trọng lượng (G.W)</span>
                  <strong className="text-[#0F294A]">{grossWeightKg} kg</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Đề xuất đóng cont</span>
                  <strong className="text-[#1D4ED8]">{suggestedContainer}</strong>
                </div>
              </div>
            </div>
          )}

          {activeDoc === 'co_form' && (
            <div className="space-y-5 text-xs sm:text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0F294A] pb-4">
                <div>
                  <div className="text-lg font-bold text-[#0F294A]">
                    DỰ THẢO GIẤY CHỨNG NHẬN XUẤT XỨ (C/O) / CERTIFICATE OF ORIGIN
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {isVi ? 'Biểu mẫu kê khai ưu đãi thuế quan xuất khẩu từ Việt Nam (VCCI / Bộ Công Thương)' : 'Preferential Vietnam origin declaration ready for VCCI / MOIT issuance'}
                  </div>
                </div>
                <select
                  value={coFormType}
                  onChange={(e) => setCoFormType(e.target.value as CoFormType)}
                  className="px-3 py-1.5 text-xs font-semibold border border-[#CBD5E1] rounded-lg bg-[#EFF6FF] text-[#0F294A] no-print"
                >
                  <option value="EUR.1 (EVFTA - EU 0%)">C/O Form EUR.1 (EVFTA - EU 0%)</option>
                  <option value="CPTPP (Japan / AU / CA 0%)">C/O Form CPTPP (Nhật / Úc / Canada 0%)</option>
                  <option value="Form D (ATIGA ASEAN 0%)">C/O Form D (ATIGA ASEAN 0%)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 border border-[#E2E8F0] rounded-lg space-y-1">
                  <div className="font-bold text-[#0F294A]">1. Exporter (Name, Address, Country)</div>
                  <div className="font-semibold">{order.supplierName}</div>
                  <div className="text-slate-600">Vietnam Export Manufacturing Hub · Socialist Republic of Vietnam</div>
                </div>
                <div className="p-3.5 border border-[#E2E8F0] rounded-lg space-y-1">
                  <div className="font-bold text-[#0F294A]">2. Consignee & Form Reference</div>
                  <div className="font-semibold">{order.buyerName}</div>
                  <div className="text-[#1D4ED8] font-semibold">Preferential Scheme: {coFormType}</div>
                </div>
                <div className="p-3.5 border border-[#E2E8F0] rounded-lg space-y-1">
                  <div className="font-bold text-[#0F294A]">3. Transport & Route</div>
                  <div>Means of Transport: Ocean Freight Container ({order.incoterm})</div>
                  <div>Port of Discharge: {order.shippingAddress || 'Designated International Port'}</div>
                </div>
                <div className="p-3.5 border border-[#E2E8F0] rounded-lg space-y-1">
                  <div className="font-bold text-[#0F294A]">4. Origin Criterion & Valuation</div>
                  <div>Origin Criterion: <strong>WO / PE (100% Originating in Vietnam)</strong></div>
                  <div className="font-mono-num">
                    FOB Invoice Value: <strong>{formatMoney(order.totalUsd, currency)}</strong> (USD {order.totalUsd.toLocaleString()})
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs space-y-2">
                <div className="font-bold text-[#0F294A]">5. Declaration by the Exporter / Cam kết của Nhà xuất khẩu</div>
                <p className="text-slate-700 leading-relaxed">
                  The undersigned hereby declares that the goods described under Order <strong>{order.orderCode}</strong> ({order.productTitle}, Qty: {order.quantity.toLocaleString()}, Gross Weight: {grossWeightKg} kg) are produced in the Socialist Republic of Vietnam and comply with the rules of origin specified under <strong>{coFormType}</strong>.
                </p>
                <div className="pt-4 grid grid-cols-2 gap-6 text-center text-[11px] text-slate-600">
                  <div className="border-t border-slate-300 pt-2">
                    <strong>{order.supplierName}</strong><br />Authorized Exporter Signature & Stamp · {docDate}
                  </div>
                  <div className="border-t border-slate-300 pt-2">
                    <strong>Certifying Authority (VCCI / MOIT Vietnam)</strong><br />Endorsement & Official Seal
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeDoc === 'sales_contract' && (
            <div className="space-y-5 text-xs leading-relaxed">
              <div className="text-center border-b-2 border-[#0F294A] pb-4 space-y-1">
                <div className="text-base sm:text-lg font-bold text-[#0F294A]">
                  HỢP ĐỒNG NGOẠI THƯƠNG / INTERNATIONAL SALES CONTRACT
                </div>
                <div className="font-mono-num text-slate-600">
                  Số Hợp đồng / Contract No: <strong>{contractNo}</strong> · Ngày / Date: <strong>{docDate}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-1">
                  <div className="font-bold text-[#0F294A]">BÊN BÁN / THE SELLER</div>
                  <div className="font-semibold">{order.supplierName}</div>
                  <div className="text-slate-600">Cộng hòa Xã hội Chủ nghĩa Việt Nam / S.R. Vietnam</div>
                </div>
                <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-1">
                  <div className="font-bold text-[#0F294A]">BÊN MUA / THE BUYER</div>
                  <div className="font-semibold">{order.buyerName}</div>
                  <div className="text-slate-600">{order.shippingAddress || 'International Buyer Address'}</div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <strong className="text-[#0F294A]">Điều 1. Hàng hóa & Giá trị / Article 1. Commodity & Value:</strong>{' '}
                  {order.productTitle} — Số lượng / Qty: <span className="font-mono-num font-bold">{order.quantity.toLocaleString()}</span> — Đơn giá / Unit Price:{' '}
                  <span className="font-mono-num font-bold">{formatMoney(order.unitPriceUsd, currency)}</span> — Tổng trị giá / Total Contract Value:{' '}
                  <span className="font-mono-num font-bold text-[#1D4ED8]">{formatMoney(order.totalUsd, currency)}</span> (USD {order.totalUsd.toLocaleString()}) theo điều kiện giao hàng <strong>{order.incoterm}</strong>.
                </div>
                <div>
                  <strong className="text-[#0F294A]">Điều 2. Thanh toán & Bảo lãnh Ký quỹ / Article 2. Payment & Escrow Protection:</strong>{' '}
                  Phương thức thanh toán / Settlement: <strong>{order.settlementMethod}</strong> (Kế hoạch: {order.paymentPlan}). Tiền hàng được bảo vệ qua Kho Ký Quỹ Trung gian VietSource Global và chỉ giải ngân khi Bên Bán hoàn tất giao hàng kèm bộ chứng từ xuất khẩu hợp lệ.
                </div>
                <div>
                  <strong className="text-[#0F294A]">Điều 3. Kiểm định Chất lượng & Chứng từ / Article 3. Quality Inspection & Export Docs:</strong>{' '}
                  Bên Mua có quyền chỉ định đơn vị kiểm định độc lập (SGS / Intertek / Vinacontrol) kiểm tra tiêu chuẩn AQL 2.5 trước khi xếp hàng lên tàu. Bên Bán cung cấp đầy đủ Hóa đơn thương mại, Phiếu đóng gói (Packing List), Vận đơn gốc (B/L) và C/O ưu đãi thuế quan ({coFormType}).
                </div>
                <div>
                  <strong className="text-[#0F294A]">Điều 4. Tranh chấp & Luật áp dụng / Article 4. Arbitration:</strong>{' '}
                  Mọi tranh chấp phát sinh trước hết được giải quyết thông qua Hội đồng phân xử Ký quỹ VietSource Global hoặc Trung tâm Trọng tài Quốc tế Việt Nam (VIAC) theo Incoterms 2020.
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-6 text-center">
                <div className="border-t border-slate-300 pt-2.5">
                  <div className="font-bold text-[#0F294A]">ĐẠI DIỆN BÊN BÁN / FOR THE SELLER</div>
                  <div className="text-slate-600 mt-1">{order.supplierName}</div>
                </div>
                <div className="border-t border-slate-300 pt-2.5">
                  <div className="font-bold text-[#0F294A]">ĐẠI DIỆN BÊN MUA / FOR THE BUYER</div>
                  <div className="text-slate-600 mt-1">{order.buyerName}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
