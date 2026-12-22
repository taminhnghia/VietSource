import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Handshake,
  Link2,
  Lock,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import type { CurrencyCode, LangCode } from '../types';
import { formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import { DataProvenanceBadge } from './DataProvenanceBadge';
import {
  calculateSandboxCommission,
  CommissionLedgerEntry,
  fetchMyPartnerReferrals,
  PARTNER_TYPES,
  PartnerReferral,
  PartnerType,
  registerPartnerLead,
  registerPartnerProfile,
  validatePartnerReferral,
} from '../services/partnerService';

interface PartnerCenterHubProps {
  lang: LangCode;
  currency: CurrencyCode;
}

export function PartnerCenterHub({ lang, currency }: PartnerCenterHubProps) {
  const { user } = useAuth();
  const isVi = lang === 'vi';
  const [partnerType, setPartnerType] = useState<PartnerType>('sourcing_agent');
  const [displayName, setDisplayName] = useState('');
  const [region, setRegion] = useState('EU / Germany');
  const [notice, setNotice] = useState<string | null>(null);

  const [leadCompany, setLeadCompany] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadTargetUid, setLeadTargetUid] = useState('external_buyer_001');
  const [leadValue, setLeadValue] = useState('45000');

  const [referrals, setReferrals] = useState<PartnerReferral[]>([]);
  const [ledger, setLedger] = useState<CommissionLedgerEntry[]>([
    {
      id: 'demo_com_01',
      partnerOwnerUid: 'demo',
      referralId: 'demo_ref_01',
      dealValueUsd: 38000,
      ratePct: 3,
      amountUsd: 1140,
      payoutMode: 'sandbox_disabled',
      status: 'pending_sandbox',
      note: isVi ? 'Mẫu mô phỏng Sandbox (Không chi trả tiền thật)' : 'Sandbox sample entry (No real payout)',
    },
  ]);

  useEffect(() => {
    if (!user) return;
    fetchMyPartnerReferrals(user.uid).then(setReferrals);
  }, [user?.uid]);

  const activeTypeMeta = PARTNER_TYPES.find((p) => p.key === partnerType) || PARTNER_TYPES[0];
  const simulatedCommission = calculateSandboxCommission(
    Number(leadValue) || 0,
    activeTypeMeta.defaultRatePct,
  );

  const handleRegisterPartner = async () => {
    if (displayName.trim().length < 2) return;
    if (!user) {
      setNotice(
        isVi
          ? 'Đã tạo hồ sơ đối tác ở chế độ Sandbox (chờ phê duyệt, không tự duyệt).'
          : 'Registered partner profile in Sandbox mode (pending admin approval).',
      );
      setDisplayName('');
      return;
    }
    try {
      await registerPartnerProfile({
        ownerUid: user.uid,
        partnerType,
        displayName,
        marketRegion: region,
        commissionRatePct: activeTypeMeta.defaultRatePct,
      });
      setNotice(
        isVi
          ? 'Đã gửi hồ sơ đối tác lên Firestore ở trạng thái pending (chờ Quản trị viên duyệt).'
          : 'Partner profile submitted to Firestore in pending state (admin approval required).',
      );
      setDisplayName('');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  const handleRegisterLead = async () => {
    const actorUid = user?.uid || 'demo_partner';
    const check = validatePartnerReferral({
      partnerOwnerUid: actorUid,
      referredOwnerUid: leadTargetUid.trim(),
      companyName: leadCompany,
      contactEmail: leadEmail,
      existingDedupeKeys: referrals.map((r) => r.dedupeKey),
    });

    if (!check.valid) {
      const msgMap = {
        SELF_REFERRAL: isVi
          ? 'Bị chặn: Không cho phép tự giới thiệu chính tài khoản của bạn (Anti-Self-Referral).'
          : 'Blocked: Self-referral is prohibited.',
        DUPLICATE_LEAD: isVi
          ? 'Bị chặn: Khách hàng tiềm năng này đã tồn tại trong hệ thống (Duplicate Guard).'
          : 'Blocked: Duplicate lead detected.',
        INVALID_EMAIL: isVi ? 'Email liên hệ chưa hợp lệ.' : 'Invalid contact email.',
        INVALID_COMPANY: isVi ? 'Tên công ty quá ngắn.' : 'Company name is too short.',
      };
      setNotice(msgMap[check.reason || 'INVALID_COMPANY']);
      return;
    }

    const dealVal = Number(leadValue) || 0;
    const estCommission = calculateSandboxCommission(dealVal, activeTypeMeta.defaultRatePct);

    if (!user) {
      const localRef: PartnerReferral = {
        id: `local_ref_${Date.now()}`,
        partnerOwnerUid: actorUid,
        referredOwnerUid: leadTargetUid.trim(),
        companyName: leadCompany.trim(),
        contactEmail: leadEmail.trim().toLowerCase(),
        dealEstimateUsd: dealVal,
        status: 'registered',
        dedupeKey: check.dedupeKey,
      };
      setReferrals((prev) => [localRef, ...prev]);
      setLedger((prev) => [
        {
          id: `local_com_${Date.now()}`,
          partnerOwnerUid: actorUid,
          referralId: localRef.id,
          dealValueUsd: dealVal,
          ratePct: activeTypeMeta.defaultRatePct,
          amountUsd: estCommission,
          payoutMode: 'sandbox_disabled',
          status: 'pending_sandbox',
          note: `${leadCompany.trim()} · Sandbox`,
        },
        ...prev,
      ]);
      setLeadCompany('');
      setLeadEmail('');
      setNotice(
        isVi
          ? `Đã ghi nhận lead & tính hoa hồng mô phỏng ${formatMoney(estCommission, currency)} (Sandbox).`
          : `Lead registered & simulated commission ${formatMoney(estCommission, currency)} logged (Sandbox).`,
      );
      return;
    }

    try {
      const refId = await registerPartnerLead({
        partnerOwnerUid: user.uid,
        referredOwnerUid: leadTargetUid.trim(),
        companyName: leadCompany,
        contactEmail: leadEmail,
        dealEstimateUsd: dealVal,
        dedupeKey: check.dedupeKey,
      });
      setReferrals(await fetchMyPartnerReferrals(user.uid));
      setLedger((prev) => [
        {
          id: `preview_com_${refId}`,
          partnerOwnerUid: user.uid,
          referralId: refId,
          dealValueUsd: dealVal,
          ratePct: activeTypeMeta.defaultRatePct,
          amountUsd: estCommission,
          payoutMode: 'sandbox_disabled',
          status: 'pending_sandbox',
          note: isVi ? 'Ước tính Sandbox (Chờ Admin ghi sổ)' : 'Sandbox estimate (Admin ledger only)',
        },
        ...prev,
      ]);
      setLeadCompany('');
      setLeadEmail('');
      setNotice(isVi ? 'Đã đăng ký lead thành công trên Firestore.' : 'Lead registered on Firestore.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Lead registration failed.');
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-[#0F294A] inline-flex items-center gap-2">
              <Handshake className="w-5 h-5 text-[#1D4ED8]" />
              {isVi ? 'Mạng lưới Đối tác & Đại lý (Partner & Agent OS)' : 'Partner & Agent Network OS'}
            </h2>
            <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
          </div>
          <p className="text-xs text-slate-600">
            {isVi
              ? '9 loại hình đối tác, chặn tự giới thiệu, phát hiện trùng lead và sổ cái hoa hồng bất biến (chỉ Sandbox — khóa chi trả tiền thật). Sẵn sàng đồng bộ NEXO One.'
              : '9 partner types, self-referral blocking, duplicate lead detection, and append-only Sandbox commission ledger (real payouts locked). NEXO One ready.'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
          <Lock className="w-3 h-3" />
          {isVi ? 'Chi trả hoa hồng: Khóa Sandbox' : 'Payouts: Sandbox Locked'}
        </span>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-[#1D4ED8]" />
            {isVi ? 'Đăng ký Đối tác (9 loại hình)' : 'Partner Registration (9 types)'}
          </div>
          <select
            value={partnerType}
            onChange={(e) => setPartnerType(e.target.value as PartnerType)}
            className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {PARTNER_TYPES.map((pt) => (
              <option key={pt.key} value={pt.key}>
                {isVi ? pt.vi : pt.en} ({pt.defaultRatePct}% Sandbox)
              </option>
            ))}
          </select>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={isVi ? 'Tên đối tác / Đại lý...' : 'Partner / Agency name...'}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder={isVi ? 'Thị trường phụ trách' : 'Target region'}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />
          <button
            type="button"
            onClick={handleRegisterPartner}
            className="w-full py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1E3A5F]"
          >
            {isVi ? 'Gửi đăng ký chờ duyệt' : 'Submit for Approval'}
          </button>
          <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
            <Link2 className="w-3.5 h-3.5 text-[#0284C7]" />
            {isVi ? 'Mã đối chiếu tích hợp NEXO One: Sẵn sàng (Mock)' : 'NEXO One Integration Mapping: Ready (Mock)'}
          </div>
        </div>

        <div className="lg:col-span-4 p-4 rounded-xl bg-white border border-slate-200 space-y-3">
          <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            {isVi ? 'Đăng ký Lead (Chống trùng & Tự giới thiệu)' : 'Lead Registration (Anti-Duplicate & Self-Ref)'}
          </div>
          <input
            type="text"
            value={leadCompany}
            onChange={(e) => setLeadCompany(e.target.value)}
            placeholder={isVi ? 'Tên công ty khách hàng...' : 'Client company name...'}
            className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
          />
          <input
            type="email"
            value={leadEmail}
            onChange={(e) => setLeadEmail(e.target.value)}
            placeholder="buyer@client.com"
            className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={leadTargetUid}
              onChange={(e) => setLeadTargetUid(e.target.value)}
              placeholder="Client UID"
              className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-mono-num"
            />
            <input
              type="number"
              value={leadValue}
              onChange={(e) => setLeadValue(e.target.value)}
              placeholder="Deal USD"
              className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg font-mono-num"
            />
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] flex justify-between">
            <span className="text-slate-600">{isVi ? 'Hoa hồng mô phỏng:' : 'Simulated commission:'}</span>
            <span className="font-mono-num font-bold text-[#1D4ED8]">
              {formatMoney(simulatedCommission, currency)} ({activeTypeMeta.defaultRatePct}%)
            </span>
          </div>
          <button
            type="button"
            onClick={handleRegisterLead}
            className="w-full py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF]"
          >
            {isVi ? 'Đăng ký Lead' : 'Register Lead'}
          </button>
        </div>

        <div className="lg:col-span-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
            {isVi ? 'Sổ cái hoa hồng Sandbox (Bất biến)' : 'Sandbox Commission Ledger'}
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {ledger.map((item) => (
              <div key={item.id} className="p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] space-y-0.5">
                <div className="flex justify-between font-mono-num">
                  <span className="font-bold text-[#0F294A]">
                    {formatMoney(item.amountUsd, currency)}
                  </span>
                  <span className="text-amber-700 font-semibold">{item.status}</span>
                </div>
                <div className="text-slate-600">
                  {formatMoney(item.dealValueUsd, currency)} × {item.ratePct}% · {item.note}
                </div>
              </div>
            ))}
          </div>
          <div className="text-[10px] text-amber-800 inline-flex items-start gap-1">
            <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
            {isVi
              ? 'Không cho phép xóa sổ cái; hoàn tác/tranh chấp chỉ do Quản trị viên thực hiện.'
              : 'Ledger entries cannot be deleted; reversals/disputes are admin-only.'}
          </div>
        </div>
      </div>
    </section>
  );
}
