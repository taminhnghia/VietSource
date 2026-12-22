import { useMemo, useState } from 'react';
import { Building2, CheckCircle2, ClipboardCheck, Save, Send, UserCheck } from 'lucide-react';
import type { LangCode, SupplierType } from '../types';
import { SUPPLIER_TYPES } from '../lib/supplierTypes';
import { useAuth } from '../context/AuthContext';
import { saveSourcingRequest } from '../services/platformOpsService';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface OnboardingWizardHubProps {
  lang: LangCode;
}

const BUYER_TYPES = [
  { key: 'importer', vi: 'Nhà nhập khẩu', en: 'Importer' },
  { key: 'wholesaler', vi: 'Nhà bán buôn', en: 'Wholesaler' },
  { key: 'distributor', vi: 'Nhà phân phối', en: 'Distributor' },
  { key: 'retail_chain', vi: 'Chuỗi bán lẻ', en: 'Retail Chain' },
  { key: 'brand_owner', vi: 'Chủ thương hiệu', en: 'Brand Owner' },
  { key: 'procurement_team', vi: 'Đội thu mua doanh nghiệp', en: 'Procurement Team' },
  { key: 'individual_buyer', vi: 'Người mua cá nhân', en: 'Individual Buyer' },
] as const;

const SUPPLIER_DRAFT_KEY = 'vs_supplier_onboarding_draft_v1';
const BUYER_DRAFT_KEY = 'vs_buyer_onboarding_draft_v1';

export function OnboardingWizardHub({ lang }: OnboardingWizardHubProps) {
  const { user, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [mode, setMode] = useState<'supplier' | 'buyer'>('supplier');
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Supplier Onboarding State
  const [supForm, setSupForm] = useState(() => {
    try {
      const cached = localStorage.getItem(SUPPLIER_DRAFT_KEY);
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore storage errors
    }
    return {
      supplierType: 'direct_manufacturer' as SupplierType,
      companyName: '',
      taxRegistration: '',
      province: '',
      industrialZone: '',
      monthlyCapacity: '',
      machineryList: '',
      productCategories: '',
      moqSummary: '',
      leadTimeDays: '21',
      certifications: '',
      exportMarkets: 'EU, USA, Japan',
      oemCapabilities: true,
      contactEmail: '',
      contactPhone: '',
      status: 'draft' as 'draft' | 'submitted',
    };
  });

  // Buyer Onboarding State
  const [buyerForm, setBuyerForm] = useState(() => {
    try {
      const cached = localStorage.getItem(BUYER_DRAFT_KEY);
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore storage errors
    }
    return {
      buyerType: 'importer',
      companyName: '',
      country: '',
      targetCategories: '',
      annualVolumeUsd: '',
      requiredCerts: '',
      incoterms: 'FOB / CIF',
      savedNotes: '',
      status: 'draft' as 'draft' | 'submitted',
    };
  });

  const supplierCompletionScore = useMemo(() => {
    const fields = [
      supForm.companyName,
      supForm.taxRegistration,
      supForm.province,
      supForm.monthlyCapacity,
      supForm.machineryList,
      supForm.productCategories,
      supForm.moqSummary,
      supForm.certifications,
      supForm.exportMarkets,
      supForm.contactEmail,
    ];
    const filled = fields.filter((v) => String(v || '').trim().length >= 2).length;
    return Math.round((filled / fields.length) * 100);
  }, [supForm]);

  const buyerCompletionScore = useMemo(() => {
    const fields = [
      buyerForm.companyName,
      buyerForm.country,
      buyerForm.targetCategories,
      buyerForm.annualVolumeUsd,
      buyerForm.requiredCerts,
    ];
    const filled = fields.filter((v) => String(v || '').trim().length >= 2).length;
    return Math.round((filled / fields.length) * 100);
  }, [buyerForm]);

  const persistDraftLocally = () => {
    try {
      if (mode === 'supplier') {
        localStorage.setItem(SUPPLIER_DRAFT_KEY, JSON.stringify(supForm));
      } else {
        localStorage.setItem(BUYER_DRAFT_KEY, JSON.stringify(buyerForm));
      }
      setNotice(isVi ? 'Đã lưu bản nháp trên thiết bị.' : 'Draft saved locally.');
    } catch {
      setNotice(isVi ? 'Không thể lưu nháp cục bộ.' : 'Could not save draft locally.');
    }
  };

  const handleSubmit = async (submitStatus: 'draft' | 'submitted') => {
    persistDraftLocally();
    if (!user) {
      setNotice(
        isVi
          ? 'Đã lưu nháp cục bộ. Đăng nhập Google để gửi hồ sơ xét duyệt lên hệ thống.'
          : 'Draft saved locally. Sign in with Google to submit for review.',
      );
      if (submitStatus === 'submitted') await signInWithGoogle();
      return;
    }

    setBusy(true);
    try {
      if (mode === 'supplier') {
        await saveSourcingRequest({
          ownerUid: user.uid,
          requestKind: 'supplier_onboarding',
          status: submitStatus,
          title: supForm.companyName || 'Supplier Onboarding Draft',
          completionScore: supplierCompletionScore,
          payload: supForm,
        });
        setSupForm((p: typeof supForm) => ({ ...p, status: submitStatus }));
      } else {
        await saveSourcingRequest({
          ownerUid: user.uid,
          requestKind: 'buyer_profile',
          status: submitStatus,
          title: buyerForm.companyName || 'Buyer Sourcing Profile',
          completionScore: buyerCompletionScore,
          payload: buyerForm,
        });
        setBuyerForm((p: typeof buyerForm) => ({ ...p, status: submitStatus }));
      }
      setNotice(
        submitStatus === 'submitted'
          ? isVi
            ? 'Đã gửi hồ sơ lên Firestore với trạng thái Chờ xét duyệt (chưa tự cấp huy hiệu xác minh).'
            : 'Submitted to Firestore as Pending Review (verification badge requires admin KYB approval).'
          : isVi
            ? 'Đã lưu bản nháp lên Firestore.'
            : 'Draft synced to Firestore.',
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save request.');
    } finally {
      setBusy(false);
    }
  };

  const activeScore = mode === 'supplier' ? supplierCompletionScore : buyerCompletionScore;

  return (
    <section className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] inline-flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-[#1D4ED8]" />
                {isVi ? 'Trung tâm Đăng ký & Hồ sơ Năng lực' : 'Onboarding & Capability Center'}
              </h2>
              <DataProvenanceBadge provenance={user ? 'live_verified' : 'demo_sample'} lang={lang} compact />
            </div>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Hỗ trợ 8 loại hình nhà cung cấp Việt Nam và 7 nhóm người mua quốc tế. Hồ sơ tự khai chỉ được cấp dấu xác thực sau khi Ban Quản trị kiểm duyệt.'
                : 'Guides 8 Vietnamese supplier types and 7 global buyer profiles. Self-declared profiles remain Pending Review until admin verification.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('supplier')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                mode === 'supplier' ? 'bg-white text-[#0F294A] shadow-xs' : 'text-slate-600'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 inline mr-1" />
              {isVi ? 'Nhà cung cấp (8 loại)' : 'Supplier (8 Types)'}
            </button>
            <button
              type="button"
              onClick={() => setMode('buyer')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                mode === 'buyer' ? 'bg-white text-[#0F294A] shadow-xs' : 'text-slate-600'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 inline mr-1" />
              {isVi ? 'Người mua (7 nhóm)' : 'Buyer (7 Types)'}
            </button>
          </div>
        </div>

        {/* Completion meter */}
        <div className="pt-2 border-t border-slate-100 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0F294A]">
              {isVi ? 'Mức độ hoàn thiện hồ sơ' : 'Profile Completion'}
            </span>
            <span className="font-mono-num font-bold text-[#1D4ED8]">{activeScore}%</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-[#1D4ED8] transition-all" style={{ width: `${activeScore}%` }} />
          </div>
        </div>

        {notice && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1D4ED8]" />
            <span>{notice}</span>
          </div>
        )}

        {mode === 'supplier' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Loại hình doanh nghiệp' : 'Supplier Type'}
              </label>
              <select
                value={supForm.supplierType}
                onChange={(e) => setSupForm({ ...supForm, supplierType: e.target.value as SupplierType })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {SUPPLIER_TYPES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {isVi ? st.labelVi : st.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Tên pháp lý công ty' : 'Legal Company Name'}
              </label>
              <input
                type="text"
                value={supForm.companyName}
                onChange={(e) => setSupForm({ ...supForm, companyName: e.target.value })}
                placeholder="VD: Công ty TNHH Sản xuất ..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Mã số thuế / Đăng ký kinh doanh' : 'Business Registration / Tax ID'}
              </label>
              <input
                type="text"
                value={supForm.taxRegistration}
                onChange={(e) => setSupForm({ ...supForm, taxRegistration: e.target.value })}
                placeholder="031xxxxxxx"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Tỉnh/Thành & KCN đặt nhà máy' : 'Factory Province & Industrial Zone'}
              </label>
              <input
                type="text"
                value={supForm.province}
                onChange={(e) => setSupForm({ ...supForm, province: e.target.value })}
                placeholder="Bình Dương · KCN VSIP II"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Công suất hàng tháng' : 'Monthly Production Capacity'}
              </label>
              <input
                type="text"
                value={supForm.monthlyCapacity}
                onChange={(e) => setSupForm({ ...supForm, monthlyCapacity: e.target.value })}
                placeholder="VD: 120 tấn / 40.000 pcs"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Máy móc & dây chuyền chủ lực' : 'Key Machinery & Lines'}
              </label>
              <input
                type="text"
                value={supForm.machineryList}
                onChange={(e) => setSupForm({ ...supForm, machineryList: e.target.value })}
                placeholder="VD: 6 dây chuyền rang khí nóng / 18 máy CNC 5 trục"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Danh mục sản phẩm chính' : 'Primary Product Catalog'}
              </label>
              <input
                type="text"
                value={supForm.productCategories}
                onChange={(e) => setSupForm({ ...supForm, productCategories: e.target.value })}
                placeholder="VD: Cà phê Robusta, bao bì kraft..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'MOQ & Thời gian giao hàng (Lead time)' : 'MOQ & Lead Time'}
              </label>
              <input
                type="text"
                value={supForm.moqSummary}
                onChange={(e) => setSupForm({ ...supForm, moqSummary: e.target.value })}
                placeholder="MOQ 500 pcs · 18–25 ngày"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Chứng chỉ tự khai (cần đối chiếu gốc)' : 'Certifications (Self-Declared)'}
              </label>
              <input
                type="text"
                value={supForm.certifications}
                onChange={(e) => setSupForm({ ...supForm, certifications: e.target.value })}
                placeholder="ISO 22000, FSC, OEKO-TEX, EUDR..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Thị trường xuất khẩu & Email liên hệ' : 'Export Markets & Contact Email'}
              </label>
              <input
                type="text"
                value={supForm.contactEmail}
                onChange={(e) => setSupForm({ ...supForm, contactEmail: e.target.value })}
                placeholder="export@factory.vn"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <label className="md:col-span-2 inline-flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={supForm.oemCapabilities}
                onChange={(e) => setSupForm({ ...supForm, oemCapabilities: e.target.checked })}
              />
              {isVi ? 'Nhận gia công OEM / ODM & thiết kế nhãn riêng' : 'Accepts OEM / ODM & private-label manufacturing'}
            </label>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Loại hình người mua' : 'Buyer Type'}
              </label>
              <select
                value={buyerForm.buyerType}
                onChange={(e) => setBuyerForm({ ...buyerForm, buyerType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {BUYER_TYPES.map((bt) => (
                  <option key={bt.key} value={bt.key}>
                    {isVi ? bt.vi : bt.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Tên doanh nghiệp / Đơn vị thu mua' : 'Company / Organization'}
              </label>
              <input
                type="text"
                value={buyerForm.companyName}
                onChange={(e) => setBuyerForm({ ...buyerForm, companyName: e.target.value })}
                placeholder="Nordic Roast GmbH"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Quốc gia nhập khẩu' : 'Importing Country'}
              </label>
              <input
                type="text"
                value={buyerForm.country}
                onChange={(e) => setBuyerForm({ ...buyerForm, country: e.target.value })}
                placeholder="Germany / USA / Japan"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Ngành hàng cần tìm' : 'Target Sourcing Categories'}
              </label>
              <input
                type="text"
                value={buyerForm.targetCategories}
                onChange={(e) => setBuyerForm({ ...buyerForm, targetCategories: e.target.value })}
                placeholder="Coffee, Wooden Furniture, Apparel..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Sản lượng thu mua năm (USD)' : 'Annual Purchasing Volume (USD)'}
              </label>
              <input
                type="text"
                value={buyerForm.annualVolumeUsd}
                onChange={(e) => setBuyerForm({ ...buyerForm, annualVolumeUsd: e.target.value })}
                placeholder="$250,000 – $1,000,000"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {isVi ? 'Chứng chỉ & Incoterms ưu tiên' : 'Required Certs & Preferred Incoterms'}
              </label>
              <input
                type="text"
                value={buyerForm.requiredCerts}
                onChange={(e) => setBuyerForm({ ...buyerForm, requiredCerts: e.target.value })}
                placeholder="EUDR, FSC, BSCI · FOB / CIF"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleSubmit('draft')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
          >
            <Save className="w-3.5 h-3.5" />
            {isVi ? 'Lưu bản nháp' : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleSubmit('submitted')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white vs-btn-royal rounded-xl disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            {isVi ? 'Gửi hồ sơ chờ duyệt' : 'Submit for Review'}
          </button>
          <span className="text-[11px] text-slate-500">
            {isVi
              ? 'Trạng thái hiện tại: '
              : 'Current status: '}
            <strong className="text-[#0F294A]">
              {mode === 'supplier' ? supForm.status : buyerForm.status}
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
