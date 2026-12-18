import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { FactoryComplianceCert, LangCode, SupplierStorefront } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  getDemoComplianceCerts,
  registerComplianceCert,
  renewComplianceCert,
  subscribeToComplianceCerts,
} from '../services/tradeService';

interface ComplianceVaultHubProps {
  suppliers: SupplierStorefront[];
  mySuppliers: SupplierStorefront[];
  lang: LangCode;
}

const STANDARDS = [
  'ISO 9001:2015',
  'FSC Chain-of-Custody (FSC 100%)',
  'BRCGS Food Safety Grade AA',
  'OEKO-TEX Standard 100',
  'LFGB (EU) & FDA Food-Contact',
  'IATF 16949',
  'TÜV OK Compost HOME (EN 13432)',
  'BSCI / WRAP Gold',
  'HACCP / ISO 22000',
];

function computeDaysLeft(expiryDateStr: string): number {
  const target = new Date(expiryDateStr).getTime();
  if (Number.isNaN(target)) return 180;
  return Math.ceil((target - Date.now()) / (1000 * 60 * 60 * 24));
}

export function ComplianceVaultHub({
  suppliers,
  mySuppliers,
  lang,
}: ComplianceVaultHubProps) {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';

  const [liveCerts, setLiveCerts] = useState<FactoryComplianceCert[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'valid' | 'expiring'>('all');
  const [showAdd, setShowAdd] = useState(false);

  const [selectedSupplierId, setSelectedSupplierId] = useState(
    mySuppliers[0]?.id || suppliers[0]?.id || '',
  );
  const [standardName, setStandardName] = useState(STANDARDS[0]);
  const [certNumber, setCertNumber] = useState('ISO-VN-2026-9910');
  const [issuer, setIssuer] = useState('SGS Việt Nam');
  const [scope, setScope] = useState('Sản xuất, kiểm định chất lượng và xuất khẩu trực tiếp');
  const [issueDate, setIssueDate] = useState('2026-01-15');
  const [expiryDate, setExpiryDate] = useState('2028-01-15');

  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    return subscribeToComplianceCerts(setLiveCerts);
  }, []);

  const allCerts = useMemo(() => {
    return [...liveCerts, ...getDemoComplianceCerts()];
  }, [liveCerts]);

  const stats = useMemo(() => {
    let valid = 0;
    let expiring = 0;
    allCerts.forEach((c) => {
      const days = computeDaysLeft(c.expiryDate);
      if (days <= 60) expiring += 1;
      else valid += 1;
    });
    return { total: allCerts.length, valid, expiring };
  }, [allCerts]);

  const filteredCerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCerts.filter((c) => {
      const days = computeDaysLeft(c.expiryDate);
      if (statusFilter === 'valid' && days <= 60) return false;
      if (statusFilter === 'expiring' && days > 60) return false;
      if (!q) return true;
      return (
        c.supplierName.toLowerCase().includes(q) ||
        c.standardName.toLowerCase().includes(q) ||
        c.certNumber.toLowerCase().includes(q) ||
        c.issuer.toLowerCase().includes(q)
      );
    });
  }, [allCerts, search, statusFilter]);

  const handleRegisterCert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    const sup =
      mySuppliers.find((s) => s.id === selectedSupplierId) ||
      suppliers.find((s) => s.id === selectedSupplierId) ||
      suppliers[0];
    if (!sup) return;

    setSubmitting(true);
    setNotice(null);
    try {
      await registerComplianceCert({
        supplier: sup,
        standardName,
        certNumber,
        issuer,
        scope,
        issueDate,
        expiryDate,
        isAdmin,
      });
      setShowAdd(false);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã lưu chứng chỉ ${standardName} (${certNumber}) vào Kho Chứng nhận Pháp lý!`
          : `Saved ${standardName} (${certNumber}) to the Factory Compliance Vault!`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to save certificate.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickRenew = async (cert: FactoryComplianceCert) => {
    if (cert.isDemo) {
      setNotice({
        ok: false,
        text: isVi
          ? 'Đây là chứng chỉ mẫu. Hãy bấm "Đăng ký Chứng chỉ mới" để lưu chứng chỉ thật của xưởng bạn.'
          : 'This is a showcase certificate. Register a live certificate to test one-click renewal.',
      });
      return;
    }
    setSubmitting(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const plusTwo = new Date();
      plusTwo.setFullYear(plusTwo.getFullYear() + 2);
      const nextExp = plusTwo.toISOString().slice(0, 10);
      await renewComplianceCert(cert.id, `${cert.certNumber}-R2`, today, nextExp);
      setNotice({
        ok: true,
        text: isVi
          ? `Đã gia hạn hiệu lực chứng chỉ ${cert.standardName} đến ${nextExp}!`
          : `Renewed ${cert.standardName} validity until ${nextExp}!`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Renewal failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="vs-hero-surface border border-[#DCE7F7] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_4px_20px_rgba(15,41,74,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
              <Award className="w-4 h-4" />
              {isVi
                ? 'Kho Chứng nhận & Nhắc lịch Gia hạn Kiểm định Nhà máy (Compliance Vault)'
                : 'Factory Compliance Vault & Automated Certificate Expiry Monitor'}
            </div>
            <h2 className="text-lg sm:text-2xl font-bold text-[#0F294A]">
              {isVi
                ? 'Quản lý tập trung ISO · FSC · FDA · BRCGS · OEKO-TEX & Xuất Hồ sơ 1 Chạm'
                : 'Verified ISO, FSC, FDA, BRCGS & OEKO-TEX Vault with 1-Click Dossier Print'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              {isVi
                ? 'Tự động cảnh báo chứng chỉ sắp hết hạn dưới 60 ngày cho nhà máy, đồng thời cho phép khách nhập khẩu kiểm tra tính hợp lệ và in trọn bộ Hồ sơ Pháp lý nộp hải quan/siêu thị.'
                : 'Automatically flags certificates expiring within 60 days and lets international buyers print a clean verified legal compliance dossier in one click.'}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              <Printer className="w-4 h-4 text-[#1D4ED8]" />
              {isVi ? 'Xuất Hồ sơ Pháp lý (PDF)' : 'Export Legal Dossier (PDF)'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  signInWithGoogle();
                  return;
                }
                setShowAdd((v) => !v);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl"
            >
              <Plus className="w-4 h-4" />
              {isVi ? 'Đăng ký Chứng chỉ' : 'Add Certificate'}
            </button>
          </div>
        </div>

        {/* 3 Live Status Counters */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-3.5">
            <div className="text-[11px] text-slate-500">
              {isVi ? 'Tổng chứng chỉ lưu kho' : 'Total Vault Certs'}
            </div>
            <div className="text-xl font-mono-num font-bold text-[#0F294A] mt-0.5">
              {stats.total}
            </div>
          </div>
          <div className="bg-white border border-emerald-200 rounded-xl p-3.5">
            <div className="text-[11px] text-emerald-700">
              {isVi ? 'Đang còn hiệu lực tốt' : 'Active & Valid'}
            </div>
            <div className="text-xl font-mono-num font-bold text-emerald-700 mt-0.5">
              {stats.valid}
            </div>
          </div>
          <div className="bg-white border border-amber-200 rounded-xl p-3.5">
            <div className="text-[11px] text-amber-700">
              {isVi ? 'Sắp hết hạn (≤ 60 ngày)' : 'Expiring ≤ 60 Days'}
            </div>
            <div className="text-xl font-mono-num font-bold text-amber-700 mt-0.5">
              {stats.expiring}
            </div>
          </div>
        </div>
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

      {/* Add Certificate Form */}
      {showAdd && (
        <form
          onSubmit={handleRegisterCert}
          className="no-print bg-white border border-[#BFDBFE] rounded-2xl p-5 sm:p-6 space-y-4 shadow-[0_8px_24px_rgba(15,41,74,0.05)]"
        >
          <div className="text-sm font-bold text-[#0F294A]">
            {isVi ? 'Nộp Chứng chỉ Quốc tế lên Kho Pháp lý Nhà máy' : 'Register Export Certification'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Nhà máy sở hữu' : 'Factory Storefront'}
              </span>
              <select
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {(mySuppliers.length > 0 ? mySuppliers : suppliers).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.companyName}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Tiêu chuẩn chứng nhận' : 'Certification Standard'}
              </span>
              <select
                value={standardName}
                onChange={(e) => setStandardName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {STANDARDS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Số hiệu chứng chỉ' : 'Certificate Number'}
              </span>
              <input
                type="text"
                required
                value={certNumber}
                onChange={(e) => setCertNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Tổ chức cấp chứng nhận' : 'Auditing Body / Issuer'}
              </span>
              <input
                type="text"
                required
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Ngày cấp' : 'Issue Date'}
              </span>
              <input
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>

            <label className="block text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Ngày hết hạn' : 'Expiry Date'}
              </span>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="font-semibold text-slate-700 block mb-1">
              {isVi ? 'Phạm vi chứng nhận' : 'Certification Scope'}
            </span>
            <input
              type="text"
              required
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-50"
            >
              {isVi ? 'Lưu lên Kho Chứng nhận' : 'Save to Compliance Vault'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isVi
                ? 'Tìm theo tên nhà máy, ISO, FSC, BRCGS, số chứng chỉ...'
                : 'Search factory, ISO, FSC, BRCGS, certificate no...'
            }
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {([
            { id: 'all', vi: 'Tất cả', en: 'All' },
            { id: 'valid', vi: 'Còn hiệu lực', en: 'Valid' },
            { id: 'expiring', vi: 'Cần gia hạn sớm', en: 'Expiring Soon' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-[#93C5FD]'
              }`}
            >
              {isVi ? tab.vi : tab.en}
            </button>
          ))}
        </div>
      </div>

      {/* Certificates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCerts.map((cert) => {
          const daysLeft = computeDaysLeft(cert.expiryDate);
          const isExpired = daysLeft <= 0;
          const isExpiringSoon = daysLeft > 0 && daysLeft <= 60;
          const canRenew =
            !cert.isDemo && user && (cert.supplierOwnerUid === user.uid || isAdmin);

          return (
            <article
              key={cert.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 vs-card-luxury shadow-[0_2px_10px_rgba(15,41,74,0.03)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-mono-num font-bold text-[#1D4ED8]">
                    {cert.standardName}
                  </div>
                  <h3 className="text-sm font-bold text-[#0F294A] mt-0.5">
                    {cert.supplierName}
                  </h3>
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg border shrink-0 ${
                    isExpired
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : isExpiringSoon
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  {isExpired || isExpiringSoon ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    <ShieldCheck className="w-3 h-3" />
                  )}
                  {isExpired
                    ? isVi
                      ? 'Đã hết hạn'
                      : 'Expired'
                    : isExpiringSoon
                      ? isVi
                        ? `Còn ${daysLeft} ngày`
                        : `${daysLeft}d left`
                      : isVi
                        ? `Hiệu lực (${daysLeft}n)`
                        : `Valid (${daysLeft}d)`}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{cert.scope}</p>

              <div className="grid grid-cols-3 gap-2 bg-[#F8FAFC] border border-slate-100 rounded-xl p-3 text-[11px]">
                <div>
                  <span className="text-slate-500 block">{isVi ? 'Số chứng chỉ' : 'Cert No.'}</span>
                  <span className="font-mono-num font-semibold text-[#0F294A]">
                    {cert.certNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">{isVi ? 'Đơn vị cấp' : 'Issuer'}</span>
                  <span className="font-medium text-[#0F294A]">{cert.issuer}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">{isVi ? 'Hết hạn' : 'Expires'}</span>
                  <span className="font-mono-num font-semibold text-[#1D4ED8]">
                    {cert.expiryDate}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#0284C7]" />
                  {isVi ? 'Ngày cấp:' : 'Issued:'} {cert.issueDate}
                  {cert.verifiedByAdmin && (
                    <span className="text-emerald-700 font-semibold ml-1.5">
                      · {isVi ? 'Đã đối chiếu gốc' : 'Admin Verified'}
                    </span>
                  )}
                </span>

                {canRenew && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleQuickRenew(cert)}
                    className="no-print inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE]"
                  >
                    <RefreshCw className="w-3 h-3" />
                    {isVi ? 'Gia hạn +2 năm' : 'Renew +2y'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
