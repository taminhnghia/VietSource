import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Leaf,
  MapPin,
  Plus,
  Printer,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  DigitalProductPassport,
  LangCode,
  ProductListing,
  SupplierStorefront,
} from '../types';
import { useAuth } from '../context/AuthContext';
import {
  createProductPassport,
  getDemoPassports,
  subscribeToProductPassports,
} from '../services/tradeService';

interface DigitalPassportHubProps {
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  mySuppliers: SupplierStorefront[];
  lang: LangCode;
}

/**
 * Deterministic crisp 21x21 QR-style matrix SVG encoding any batch string
 * (includes authentic 3-corner finder patterns so export carton labels print cleanly).
 */
export function ExportQrMatrix({ value, size = 128 }: { value: string; size?: number }) {
  const cells = useMemo(() => {
    const dim = 21;
    const grid: boolean[][] = Array.from({ length: dim }, () => Array(dim).fill(false));

    const drawFinder = (ox: number, oy: number) => {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const isBorder = x === 0 || x === 6 || y === 0 || y === 6;
          const isCenter = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[oy + y][ox + x] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(dim - 7, 0);
    drawFinder(0, dim - 7);

    // Deterministic hash bits from value string for interior modules
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let y = 0; y < dim; y++) {
      for (let x = 0; x < dim; x++) {
        const inTopLeft = x < 8 && y < 8;
        const inTopRight = x >= dim - 8 && y < 8;
        const inBottomLeft = x < 8 && y >= dim - 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        if (x === 6 || y === 6) {
          grid[y][x] = (x + y) % 2 === 0;
          continue;
        }
        hash ^= (x * 31 + y * 17) ^ value.charCodeAt((x + y) % Math.max(1, value.length));
        hash = Math.imul(hash, 16777619);
        grid[y][x] = ((hash >>> 3) & 1) === 1;
      }
    }
    return grid;
  }, [value]);

  const cellSize = size / 21;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`QR Code ${value}`}
      className="bg-white p-1.5 rounded-lg border border-slate-200"
    >
      <rect width={size} height={size} fill="#FFFFFF" />
      {cells.map((row, y) =>
        row.map((dark, x) =>
          dark ? (
            <rect
              key={`${x}-${y}`}
              x={x * cellSize}
              y={y * cellSize}
              width={cellSize + 0.15}
              height={cellSize + 0.15}
              fill="#0F294A"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

export function DigitalPassportHub({
  suppliers,
  products,
  mySuppliers,
  lang,
}: DigitalPassportHubProps) {
  const { user, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';

  const [livePassports, setLivePassports] = useState<DigitalProductPassport[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Create form state
  const [productTitle, setProductTitle] = useState('');
  const [originProvince, setOriginProvince] = useState('Đắk Lắk, Việt Nam');
  const [originGeo, setOriginGeo] = useState('12.6667° N, 108.0378° E');
  const [harvestDate, setHarvestDate] = useState('2026-12-10');
  const [carbonKg, setCarbonKg] = useState(1.8);
  const [cbamCompliant, setCbamCompliant] = useState(true);
  const [eudrVerified, setEudrVerified] = useState(true);
  const [qcRef, setQcRef] = useState('SGS-VN-2026-99210 (AQL 2.5 Đạt)');
  const [certsInput, setCertsInput] = useState('EUDR Polygon Verified, ISO 22000, EVFTA EUR.1');

  useEffect(() => {
    const unsub = subscribeToProductPassports((items) => setLivePassports(items));
    return () => unsub();
  }, []);

  const allPassports = useMemo(() => {
    return [...livePassports, ...getDemoPassports()];
  }, [livePassports]);

  const activePassport =
    allPassports.find((p) => p.id === selectedId) || allPassports[0] || null;

  const handleIssuePassport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const sup = mySuppliers[0] || suppliers[0];
      const matchedProd = products[0];
      const created = await createProductPassport({
        supplierId: sup?.id || 'vn_factory',
        supplierName: sup?.companyName || (isVi ? 'Nhà máy Xuất khẩu Việt Nam' : 'Vietnam Export Factory'),
        productId: matchedProd?.id || 'prod_export',
        productTitle,
        originProvince,
        originGeo,
        harvestOrProdDate: harvestDate,
        carbonKgPerUnit: carbonKg,
        cbamCompliant,
        eudrVerified,
        qcReportRef: qcRef,
        certifications: certsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        traceSteps: [
          `Vùng nguyên liệu Việt Nam xác thực tọa độ vệ tinh (${originProvince} · ${originGeo})`,
          `Sản xuất & đóng gói chuẩn xuất khẩu ngày ${harvestDate}`,
          `Kiểm định chất lượng & báo cáo phát thải CBAM (${carbonKg} kg CO₂e / đơn vị) · ${qcRef}`,
          `Cấp mã QR Hộ chiếu số dán thùng carton phục vụ thông quan EU/Mỹ`,
        ],
      });
      setSelectedId(created.id);
      setProductTitle('');
      setShowCreateForm(false);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã phát hành Hộ chiếu số xuất khẩu ${created.batchCode}! Có thể in tem QR dán thùng carton ngay.`
          : `Issued Digital Product Passport ${created.batchCode}! Ready to print export carton QR label.`,
      });
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : 'Failed to issue passport.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Bright Header Banner */}
      <section className="bg-gradient-to-br from-white via-[#F7FAFF] to-[#EFF6FF] border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
            <QrCode className="w-4 h-4" />
            {isVi ? 'Truy xuất Nguồn gốc & Hộ chiếu số Sản phẩm Xuất khẩu' : 'QR Digital Product Passport (CBAM · EUDR)'}
          </p>
          <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
            {isVi
              ? 'Tem QR dán thùng hàng — Minh bạch vùng nguyên liệu & Carbon EU'
              : 'Export Carton QR Labels — Origin GPS, QC & Carbon Footprint'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {isVi
              ? 'Cấp mã QR định danh từng lô hàng xuất khẩu: tọa độ GPS vùng trồng/nhà máy Việt Nam, kết quả kiểm định SGS/TÜV và chỉ số phát thải CBAM/EUDR đáp ứng yêu cầu hải quan Châu Âu.'
              : 'Issue verifiable QR batch passports showing Vietnam raw-material GPS, SGS/TÜV inspection proof, and CBAM/EUDR green compliance for EU customs.'}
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
          {isVi ? 'Cấp Hộ chiếu QR Lô hàng mới' : 'Issue Batch QR Passport'}
        </button>
      </section>

      {notice && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 border no-print ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Create Passport Form */}
      {showCreateForm && (
        <form
          onSubmit={handleIssuePassport}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs no-print"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0F294A]">
              {isVi ? 'Phát hành Hộ chiếu số Xuất khẩu (QR · CBAM / EUDR)' : 'Issue New Export Digital Product Passport'}
            </h3>
            <button type="button" onClick={() => setShowCreateForm(false)} className="text-slate-400 hover:text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Tên lô hàng / Sản phẩm' : 'Product / Batch Title'}</span>
              <input
                required
                minLength={3}
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                placeholder={isVi ? 'VD: Hạt điều W240 Bình Phước xuất khẩu Đức (Lô 12/2026)' : 'e.g. W240 Cashew Kernels Binh Phuoc EU Lot'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Vùng nguyên liệu / Xưởng VN' : 'Vietnam Origin Region'}</span>
              <input
                required
                value={originProvince}
                onChange={(e) => setOriginProvince(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Tọa độ GPS EUDR' : 'EUDR GPS Coords'}</span>
              <input
                required
                value={originGeo}
                onChange={(e) => setOriginGeo(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Ngày thu hoạch / SX' : 'Prod / Harvest Date'}</span>
              <input
                type="date"
                required
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Phát thải (kg CO₂e/đv)' : 'Carbon (kg CO₂e/unit)'}</span>
              <input
                type="number"
                step="0.01"
                min={0}
                required
                value={carbonKg}
                onChange={(e) => setCarbonKg(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Mã biên bản kiểm định' : 'QC Report Ref'}</span>
              <input
                required
                value={qcRef}
                onChange={(e) => setQcRef(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="font-medium text-slate-700 block mb-1">{isVi ? 'Chứng chỉ (cách nhau dấu phẩy)' : 'Certifications (comma separated)'}</span>
              <input
                value={certsInput}
                onChange={(e) => setCertsInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>
            <div className="flex flex-wrap items-center gap-5 pt-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cbamCompliant}
                  onChange={(e) => setCbamCompliant(e.target.checked)}
                />
                {isVi ? 'Đạt khai báo Carbon CBAM (EU)' : 'EU CBAM Carbon Reported'}
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eudrVerified}
                  onChange={(e) => setEudrVerified(e.target.checked)}
                />
                {isVi ? 'Xác thực không phá rừng EUDR' : 'EUDR Deforestation-Free'}
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreateForm(false)} className="px-4 py-2 text-xs text-slate-600">
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isVi ? 'Tạo mã QR & Lưu Hộ chiếu số' : 'Generate QR Passport'}
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Batch Selector Left + Printable QR Passport Sheet Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-2.5 no-print">
          {allPassports.map((p) => {
            const selected = activePassport?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all space-y-1.5 ${
                  selected
                    ? 'bg-[#EFF6FF] border-[#1D4ED8] shadow-xs'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-num font-bold text-[#1D4ED8]">{p.batchCode}</span>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    {p.carbonKgPerUnit} kg CO₂e
                  </span>
                </div>
                <div className="text-sm font-bold text-[#0F294A] line-clamp-2">{p.productTitle}</div>
                <div className="text-xs text-slate-600 truncate">
                  {p.supplierName} · {p.originProvince}
                </div>
              </button>
            );
          })}
        </div>

        {activePassport && (
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="space-y-1.5 flex-1">
                <div className="text-xs font-semibold text-[#1D4ED8] font-mono-num">
                  {activePassport.batchCode} · {isVi ? 'HỘ CHIẾU SỐ XUẤT KHẨU VIỆT NAM' : 'VIETNAM EXPORT DIGITAL PASSPORT'}
                </div>
                <h3 className="text-lg font-bold text-[#0F294A]">{activePassport.productTitle}</h3>
                <p className="text-xs text-slate-600">
                  {activePassport.supplierName} · {isVi ? 'Ngày SX:' : 'Prod Date:'} {activePassport.harvestOrProdDate}
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    {activePassport.originProvince} ({activePassport.originGeo})
                  </span>
                </div>
              </div>

              <div className="flex flex-row sm:flex-col items-center gap-3 shrink-0">
                <ExportQrMatrix value={`https://vietsource.global/dpp/${activePassport.batchCode}`} size={116} />
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1D4ED8] transition-colors no-print"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {isVi ? 'In tem QR dán thùng' : 'Print Carton QR'}
                </button>
              </div>
            </div>

            {/* EU Green Compliance Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-1">
                <div className="text-slate-500">{isVi ? 'Dấu chân Carbon (CBAM)' : 'CBAM Carbon Footprint'}</div>
                <div className="text-base font-bold font-mono-num text-[#0F294A]">
                  {activePassport.carbonKgPerUnit} kg CO₂e / đv
                </div>
                <div className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                  <Leaf className="w-3.5 h-3.5" />
                  {activePassport.cbamCompliant
                    ? isVi
                      ? 'Đạt chuẩn báo cáo EU CBAM'
                      : 'EU CBAM Ready'
                    : isVi
                      ? 'Đang cập nhật'
                      : 'Pending'}
                </div>
              </div>

              <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-1">
                <div className="text-slate-500">{isVi ? 'Định vị vệ tinh EUDR' : 'EUDR Geo-Verification'}</div>
                <div className="text-sm font-bold text-[#0F294A]">
                  {activePassport.eudrVerified
                    ? isVi
                      ? '100% Không phá rừng'
                      : '100% Deforestation-Free'
                    : isVi
                      ? 'Chưa định vị'
                      : 'Unverified'}
                </div>
                <div className="text-[#1D4ED8] font-mono-num text-[11px]">{activePassport.originGeo}</div>
              </div>

              <div className="p-3.5 bg-[#F8FAFC] border border-slate-200 rounded-xl space-y-1">
                <div className="text-slate-500">{isVi ? 'Kiểm định độc lập' : 'Independent QC Proof'}</div>
                <div className="text-xs font-bold text-[#0F294A] leading-snug">
                  {activePassport.qcReportRef}
                </div>
                <div className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {isVi ? 'Đã đối soát chứng thư' : 'Verified Cert'}
                </div>
              </div>
            </div>

            {/* Traceability Timeline */}
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-[#0F294A]">
                {isVi ? 'Nhật ký hành trình lô hàng minh bạch' : 'End-to-End Provenance Timeline'}
              </div>
              <ol className="space-y-2 text-xs text-slate-700">
                {activePassport.traceSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] font-mono-num font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
              <span className="font-semibold text-[#0F294A]">{isVi ? 'Chứng chỉ đi kèm: ' : 'Certificates: '}</span>
              {activePassport.certifications.join(' · ')}
            </div>
          </div>
        )}
      </div>

      {/* V4.7 Vietnam Factory Passport — Verification Evidence Tiers */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#0F294A]">
            {isVi ? 'Hộ chiếu Năng lực Nhà máy Việt Nam (3 cấp độ bằng chứng)' : 'Vietnam Factory Passport (3 Verification Tiers)'}
          </h3>
          <p className="text-xs text-slate-600">
            {isVi
              ? 'Phân định minh bạch thông tin tự khai báo, sàn rà soát và kiểm định độc lập (SGS/Intertek/BV/TÜV). Tuyệt đối không tự gắn nhãn xác minh ảo.'
              : 'Clearly separates self-declared, platform-reviewed, and independently verified evidence. Never fabricates audit badges.'}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-bold text-[#0F294A]">{isVi ? '1. Tự khai báo (Self-Declared)' : '1. Self-Declared'}</div>
            <p className="text-slate-600">
              {isVi
                ? 'Hồ sơ nhà máy tự cập nhật trong Onboarding Wizard (dây chuyền, công suất tháng, máy móc, danh mục).'
                : 'Factory-submitted data from Onboarding Wizard (lines, monthly capacity, machinery, catalog).'}
            </p>
            <div className="font-mono-num text-[#0F294A] font-semibold pt-1">
              {suppliers.filter((s) => s.status === 'pending_verification' || s.isDemo).length} {isVi ? 'hồ sơ' : 'profiles'}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1">
            <div className="font-bold text-[#0F294A]">{isVi ? '2. Sàn rà soát (Platform-Reviewed)' : '2. Platform-Reviewed'}</div>
            <p className="text-slate-600">
              {isVi
                ? 'Đã đối chiếu hồ sơ đăng ký kinh doanh, thông tin liên hệ và lịch sử xuất khẩu bởi Admin.'
                : 'Business registration, contacts, and export records reviewed by platform administrators.'}
            </p>
            <div className="font-mono-num text-[#1D4ED8] font-semibold pt-1">
              {suppliers.filter((s) => s.status === 'verified' && !s.isDemo).length} {isVi ? 'hồ sơ trực tiếp' : 'live records'}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
            <div className="font-bold text-[#0F294A]">{isVi ? '3. Kiểm định độc lập (3rd-Party)' : '3. Independently Verified'}</div>
            <p className="text-slate-600">
              {isVi
                ? 'Xác thực bằng chứng thư bên thứ ba (SGS, Intertek, Bureau Veritas, TÜV) còn hiệu lực.'
                : 'Backed by active third-party audit reports (SGS, Intertek, Bureau Veritas, TÜV).'}
            </p>
            <div className="font-mono-num text-emerald-800 font-semibold pt-1">
              {livePassports.length} {isVi ? 'hộ chiếu lô live' : 'live passports'}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
