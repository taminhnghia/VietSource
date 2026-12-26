import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  Plus,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import type { CurrencyCode, LangCode, SupplierStorefront } from '../types';
import { formatMoney } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import { DataProvenanceBadge } from './DataProvenanceBadge';
import {
  acceptOrgInvite,
  computeSupplierScorecard,
  createEnterpriseOrg,
  createProcurementRequisition,
  ENTERPRISE_ORG_TYPES,
  ENTERPRISE_ROLES,
  EnterpriseOrgType,
  EnterpriseOrganization,
  EnterpriseRole,
  evaluateBudgetApprovalPolicy,
  fetchMyOrganizations,
  fetchMyRequisitions,
  fetchOrgMembers,
  inviteOrgMember,
  OrganizationMember,
  PROCUREMENT_LIFECYCLE_STAGES,
  ProcurementRequisition,
  revokeOrgMember,
  validateSplitAwards,
} from '../services/enterpriseService';
import { listEcosystemAdapters } from '../lib/ecosystemAdapters';
import { CsvImportTool } from './CsvImportTool';

interface EnterpriseCenterProps {
  suppliers: SupplierStorefront[];
  lang: LangCode;
  currency: CurrencyCode;
}

export function EnterpriseCenter({ suppliers, lang, currency }: EnterpriseCenterProps) {
  const { user, profile } = useAuth();
  const isVi = lang === 'vi';
  const [subTab, setSubTab] = useState<'org' | 'procurement' | 'scorecard' | 'import' | 'ecosystem'>('org');
  const [orgs, setOrgs] = useState<EnterpriseOrganization[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<string>('demo_org_01');
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [reqs, setReqs] = useState<ProcurementRequisition[]>([]);
  const [activityLog, setActivityLog] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Org creation state
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState<EnterpriseOrgType>('buyer_enterprise');
  const [orgCountry, setOrgCountry] = useState('Vietnam');
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<EnterpriseRole>('procurement_lead');

  // Requisition state
  const [reqTitle, setReqTitle] = useState('');
  const [reqDept, setReqDept] = useState('Global Sourcing');
  const [reqBudget, setReqBudget] = useState('25000');
  const [reqLines, setReqLines] = useState('3');
  const [splitEnabled, setSplitEnabled] = useState(true);
  const [splitA, setSplitA] = useState('60');
  const [splitB, setSplitB] = useState('40');

  useEffect(() => {
    if (!user) return;
    fetchMyOrganizations(user.uid)
      .then((list) => {
        if (list.length > 0) {
          setOrgs(list);
          setActiveOrgId(list[0].id);
        }
        setErrorMsg(null);
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load organizations.');
      });
    fetchMyRequisitions(user.uid)
      .then(setReqs)
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load requisitions.');
      });
  }, [user?.uid]);

  useEffect(() => {
    if (!user || !activeOrgId || activeOrgId.startsWith('demo_') || activeOrgId.startsWith('local_')) {
      setMembers([]);
      return;
    }
    fetchOrgMembers(activeOrgId)
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [activeOrgId, user?.uid]);

  const demoFallbackOrgs: EnterpriseOrganization[] = orgs.length
    ? orgs
    : [
        {
          id: 'demo_org_01',
          ownerUid: 'demo',
          name: isVi ? 'Không gian Thu mua Mẫu (Demo)' : 'Sample Procurement Workspace (Demo)',
          orgType: 'buyer_enterprise',
          country: 'Germany',
          verificationStatus: 'unverified_demo',
          departments: ['Procurement', 'Quality Assurance', 'Logistics'],
          branches: ['Hamburg HQ', 'HCMC Liaison'],
        },
      ];

  const activeOrg = demoFallbackOrgs.find((o) => o.id === activeOrgId) || demoFallbackOrgs[0];
  const scorecard = useMemo(() => computeSupplierScorecard(suppliers).slice(0, 12), [suppliers]);

  const splitCheck = validateSplitAwards([
    {
      supplierId: suppliers[0]?.id || 'sup_a',
      supplierName: suppliers[0]?.companyName || 'Supplier A',
      sharePct: Number(splitA) || 0,
    },
    {
      supplierId: suppliers[1]?.id || 'sup_b',
      supplierName: suppliers[1]?.companyName || 'Supplier B',
      sharePct: Number(splitB) || 0,
    },
  ]);

  const handleCreateOrg = async () => {
    if (orgName.trim().length < 2 || creatingOrg) return;
    setErrorMsg(null);
    setNotice(null);
    if (!user) {
      setOrgs((prev) => [
        {
          id: `local_org_${Date.now()}`,
          ownerUid: 'demo',
          name: orgName.trim(),
          orgType,
          country: orgCountry,
          verificationStatus: 'unverified_demo',
          departments: ['Procurement', 'Operations'],
          branches: ['Headquarters'],
        },
        ...prev,
      ]);
      setOrgName('');
      setNotice(isVi ? 'Đã thêm tổ chức ở chế độ Sandbox.' : 'Added organization in Sandbox mode.');
      return;
    }
    setCreatingOrg(true);
    try {
      const ownerEmail = (user.email || profile?.email || '').trim();
      if (!ownerEmail.includes('@')) {
        setErrorMsg(
          isVi
            ? 'Nhà cung cấp đăng nhập chưa cung cấp email xác thực. Vui lòng dùng tài khoản Google có email để tạo tổ chức.'
            : 'Your sign-in provider did not expose a verified email address. Please sign in with a verified Google email to create an organization.',
        );
        return;
      }
      const id = await createEnterpriseOrg({
        ownerUid: user.uid,
        ownerEmail,
        name: orgName,
        orgType,
        country: orgCountry,
        departments: ['Procurement', 'Export Sales', 'Compliance'],
        branches: ['HQ'],
      });
      const list = await fetchMyOrganizations(user.uid);
      setOrgs(list);
      setActiveOrgId(id);
      setOrgName('');
      appendLog(`Created organization ${id}`);
      setNotice(
        isVi
          ? 'Đã tạo tổ chức trên Firestore (chưa xác thực KYC).'
          : 'Organization saved to Firestore (pending KYC).',
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Create organization failed.';
      setErrorMsg(message);
    } finally {
      setCreatingOrg(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.includes('@')) return;
    setErrorMsg(null);
    setNotice(null);
    if (!user || activeOrg.id.startsWith('demo_') || activeOrg.id.startsWith('local_')) {
      setNotice(
        isVi
          ? `Đã mô phỏng lời mời ${inviteEmail} với vai trò ${inviteRole} (Sandbox).`
          : `Simulated invite for ${inviteEmail} as ${inviteRole} (Sandbox).`,
      );
      setInviteEmail('');
      return;
    }
    try {
      await inviteOrgMember(activeOrg.id, inviteEmail, inviteRole);
      setMembers(await fetchOrgMembers(activeOrg.id));
      appendLog(`Invited ${inviteEmail} (${inviteRole})`);
      setNotice(isVi ? `Đã lưu lời mời ${inviteEmail} vào tổ chức.` : `Saved invite for ${inviteEmail}.`);
      setInviteEmail('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invite failed.');
    }
  };

  const handleCreateRequisition = async () => {
    if (reqTitle.trim().length < 3) return;
    setErrorMsg(null);
    setNotice(null);
    if (splitEnabled && !splitCheck.valid) {
      setErrorMsg(
        isVi
          ? `Tỷ lệ chia đơn (Split Award) phải bằng đúng 100% (hiện tại: ${splitCheck.totalPct}%).`
          : `Split award percentages must total exactly 100% (currently ${splitCheck.totalPct}%).`,
      );
      return;
    }
    if (!user || activeOrg.id.startsWith('demo_') || activeOrg.id.startsWith('local_')) {
      setReqs((prev) => [
        {
          id: `local_prq_${Date.now()}`,
          orgId: activeOrg.id,
          requesterUid: 'demo',
          title: reqTitle.trim(),
          department: reqDept,
          budgetUsd: Number(reqBudget) || 0,
          currency: 'USD',
          status: 'pending_approval',
          linesCount: Number(reqLines) || 1,
          splitAwardEnabled: splitEnabled,
        },
        ...prev,
      ]);
      setReqTitle('');
      setNotice(isVi ? 'Đã tạo yêu cầu thu mua (Sandbox).' : 'Created requisition (Sandbox).');
      return;
    }
    try {
      await createProcurementRequisition({
        orgId: activeOrg.id,
        requesterUid: user.uid,
        title: reqTitle,
        department: reqDept,
        budgetUsd: Number(reqBudget) || 0,
        currency: 'USD',
        linesCount: Number(reqLines) || 1,
        splitAwardEnabled: splitEnabled,
        status: 'pending_approval',
      });
      setReqs(await fetchMyRequisitions(user.uid));
      setReqTitle('');
      appendLog(`Submitted requisition for ${activeOrg.name}`);
      setNotice(isVi ? 'Đã gửi yêu cầu thu mua chờ duyệt trên Firestore.' : 'Submitted requisition to Firestore for approval.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Requisition create failed.');
    }
  };

  const totalBudget = reqs.reduce((sum, r) => sum + (r.budgetUsd || 0), 0);
  const budgetPolicy = evaluateBudgetApprovalPolicy({
    budgetUsd: Number(reqBudget) || 0,
    approvalThresholdUsd: activeOrg.approvalThresholdUsd ?? 10000,
    departmentRemainingUsd: Math.max(0, (activeOrg.budgetTotalUsd ?? 250000) - totalBudget),
  });
  const ecosystemAdapters = useMemo(() => listEcosystemAdapters(), []);

  const appendLog = (entry: string) => {
    setActivityLog((prev) => [`${new Date().toISOString().slice(11, 19)} · ${entry}`, ...prev.slice(0, 7)]);
  };

  const handleAcceptInvite = async (member: OrganizationMember) => {
    if (!user) return;
    try {
      await acceptOrgInvite(activeOrg.id, member.id, user.uid);
      setMembers(await fetchOrgMembers(activeOrg.id));
      appendLog(`Accepted invite for ${member.email}`);
      setNotice(isVi ? `Đã kích hoạt thành viên ${member.email}.` : `Activated membership for ${member.email}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to accept invite.');
    }
  };

  const handleRevokeMember = async (member: OrganizationMember) => {
    if (!user) return;
    try {
      await revokeOrgMember(activeOrg.id, member.id, member.memberUid);
      setMembers(await fetchOrgMembers(activeOrg.id));
      appendLog(`Revoked member ${member.email}`);
      setNotice(isVi ? `Đã thu hồi quyền của ${member.email}.` : `Revoked membership for ${member.email}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to revoke member.');
    }
  };

  return (
    <section className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-[#0F294A] inline-flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#1D4ED8]" />
                {isVi ? 'Trung tâm Doanh nghiệp & Thu mua Toàn cầu' : 'Enterprise & Global Procurement OS'}
              </h2>
              <DataProvenanceBadge
                provenance={user && orgs.length > 0 ? 'live_verified' : 'sandbox'}
                lang={lang}
                compact
              />
            </div>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Hỗ trợ 11 loại hình tổ chức, 10 vai trò phân quyền, quy trình thu mua 17 giai đoạn, chia đơn (Split Award), nhập CSV an toàn và kết nối hệ sinh thái Sandbox.'
                : 'Supports 11 org types, 10 RBAC roles, 17-stage procurement lifecycle, split awards, safe CSV import, and sandbox ecosystem adapters.'}
            </p>
          </div>
          <select
            data-testid="enterprise-org-select"
            aria-label={isVi ? 'Chuyển không gian làm việc' : 'Switch workspace'}
            value={activeOrg.id}
            onChange={(e) => setActiveOrgId(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50"
          >
            {demoFallbackOrgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.country})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
          {(
            [
              { id: 'org', vi: 'Tổ chức & Phân quyền (10 vai trò)', en: 'Org & 10-Role RBAC' },
              { id: 'procurement', vi: 'Thu mua 17 giai đoạn & Chia đơn', en: '17-Stage Procurement' },
              { id: 'scorecard', vi: 'Bảng điểm NCC', en: 'Supplier Scorecard' },
              { id: 'import', vi: 'Nhập CSV & Hoàn tác', en: 'CSV Import' },
              { id: 'ecosystem', vi: 'Hệ sinh thái (Sandbox)', en: 'Ecosystem Adapters' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                subTab === t.id
                  ? 'bg-[#0F294A] text-white border-[#0F294A]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {isVi ? t.vi : t.en}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            role="alert"
            data-testid="enterprise-error"
            className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900"
          >
            {errorMsg}
          </div>
        )}

        {notice && (
          <div
            role="status"
            data-testid="enterprise-notice"
            className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900"
          >
            {notice}
          </div>
        )}

        {subTab === 'org' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {isVi ? 'Tạo doanh nghiệp / Chi nhánh mới' : 'Create Organization Workspace'}
              </div>
              <input
                type="text"
                data-testid="enterprise-org-name-input"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder={isVi ? 'Tên doanh nghiệp...' : 'Organization name...'}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={orgType}
                  onChange={(e) => setOrgType(e.target.value as EnterpriseOrgType)}
                  className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {ENTERPRISE_ORG_TYPES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {isVi ? t.vi : t.en}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={orgCountry}
                  onChange={(e) => setOrgCountry(e.target.value)}
                  placeholder={isVi ? 'Quốc gia' : 'Country'}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
              <button
                type="button"
                data-testid="enterprise-org-create-btn"
                disabled={creatingOrg}
                onClick={handleCreateOrg}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50"
              >
                {creatingOrg
                  ? isVi
                    ? 'Đang lưu...'
                    : 'Saving...'
                  : isVi
                    ? 'Tạo không gian tổ chức'
                    : 'Create Organization'}
              </button>
              <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600">
                <span className="font-semibold text-[#0F294A]">{isVi ? 'Phòng ban:' : 'Departments:'}</span>{' '}
                {activeOrg.departments.join(' · ')}
                <br />
                <span className="font-semibold text-[#0F294A]">{isVi ? 'Chi nhánh:' : 'Branches:'}</span>{' '}
                {activeOrg.branches.join(' · ')}
              </div>
            </div>

            <div className="lg:col-span-6 p-4 rounded-xl bg-white border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                {isVi ? 'Mời thành viên theo vai trò (RBAC)' : 'Invite Team Member (RBAC)'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  data-testid="enterprise-invite-email-input"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="member@company.com"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as EnterpriseRole)}
                  className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  {ENTERPRISE_ROLES.map((r) => (
                    <option key={r.key} value={r.key}>
                      {isVi ? r.vi : r.en}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                data-testid="enterprise-invite-submit-btn"
                onClick={handleInvite}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1E3A5F]"
              >
                {isVi ? 'Gửi lời mời' : 'Send Invite'}
              </button>
              <div className="grid grid-cols-2 gap-1.5 pt-2">
                {ENTERPRISE_ROLES.map((r) => (
                  <div key={r.key} className="text-[11px] px-2 py-1 rounded bg-slate-50 border border-slate-100 text-slate-700">
                    {isVi ? r.vi : r.en}
                  </div>
                ))}
              </div>
              {members.length > 0 && (
                <div data-testid="enterprise-member-list" className="pt-2 border-t border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-bold text-[#0F294A]">
                    {isVi ? `Thành viên tổ chức (${members.length})` : `Organization Members (${members.length})`}
                  </div>
                  {members.map((m) => (
                    <div
                      key={m.id}
                      data-testid="enterprise-member-row"
                      className="flex items-center justify-between gap-2 text-[11px] p-2 rounded bg-slate-50 border border-slate-100"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#0F294A] truncate">{m.email}</div>
                        <div className="text-slate-500">{m.role} · {m.status}</div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        {m.status === 'invited' && user?.email?.toLowerCase() === m.email.toLowerCase() && (
                          <button
                            type="button"
                            onClick={() => handleAcceptInvite(m)}
                            className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-600 text-white rounded"
                          >
                            {isVi ? 'Chấp nhận' : 'Accept'}
                          </button>
                        )}
                        {m.role !== 'owner' &&
                          m.memberUid !== activeOrg.ownerUid &&
                          m.status !== 'revoked' &&
                          activeOrg.ownerUid === user?.uid && (
                            <button
                              type="button"
                              data-testid={`enterprise-revoke-${m.email}`}
                              onClick={() => handleRevokeMember(m)}
                              className="px-2 py-0.5 text-[10px] font-semibold bg-rose-100 text-rose-800 rounded"
                            >
                              {isVi ? 'Thu hồi' : 'Revoke'}
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {activityLog.length > 0 && (
                <div className="pt-2 border-t border-slate-200 text-[10px] text-slate-500 font-mono space-y-0.5">
                  {activityLog.slice(0, 4).map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {subTab === 'procurement' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
                <ClipboardCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {isVi ? 'Lập yêu cầu thu mua (Requisition)' : 'New Purchase Requisition'}
              </div>
              <input
                type="text"
                data-testid="enterprise-req-title-input"
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder={isVi ? 'VD: Thu mua Q2 - Bao bì Kraft & Cà phê Robusta' : 'e.g. Q2 Sourcing - Kraft Bags & Robusta'}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={reqDept}
                  onChange={(e) => setReqDept(e.target.value)}
                  placeholder={isVi ? 'Phòng ban' : 'Dept'}
                  className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="number"
                  value={reqBudget}
                  onChange={(e) => setReqBudget(e.target.value)}
                  placeholder="USD"
                  className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={reqLines}
                  onChange={(e) => setReqLines(e.target.value)}
                  placeholder={isVi ? 'Số dòng' : 'Lines'}
                  className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={splitEnabled}
                  onChange={(e) => setSplitEnabled(e.target.checked)}
                />
                <GitBranch className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {isVi ? 'Cho phép chia đơn cho nhiều nhà máy (Split Award)' : 'Enable Split Award Allocation'}
              </label>

              {splitEnabled && (
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <label className="space-y-1">
                    <span className="text-slate-600">{suppliers[0]?.companyName.slice(0, 18) || 'Factory A'} (%)</span>
                    <input
                      type="number"
                      value={splitA}
                      onChange={(e) => setSplitA(e.target.value)}
                      className="w-full px-2 py-1 border border-slate-300 rounded bg-white font-mono-num"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-600">{suppliers[1]?.companyName.slice(0, 18) || 'Factory B'} (%)</span>
                    <input
                      type="number"
                      value={splitB}
                      onChange={(e) => setSplitB(e.target.value)}
                      className="w-full px-2 py-1 border border-slate-300 rounded bg-white font-mono-num"
                    />
                  </label>
                  <div className={`col-span-2 font-mono-num ${splitCheck.valid ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {isVi ? 'Tổng phân bổ:' : 'Total split:'} {splitCheck.totalPct}%{' '}
                    {splitCheck.valid ? '✓' : `(${isVi ? 'phải bằng 100%' : 'must equal 100%'})`}
                  </div>
                </div>
              )}

              <div className="p-2 rounded-lg border text-[11px] bg-white border-slate-200 text-slate-700">
                <span className="font-semibold text-[#0F294A]">
                  {isVi ? 'Chính sách duyệt:' : 'Approval policy:'}
                </span>{' '}
                {budgetPolicy.policyLabel === 'over_budget'
                  ? isVi
                    ? 'Vượt ngân sách phòng ban — yêu cầu duyệt cấp cao'
                    : 'Over department budget — executive review required'
                  : budgetPolicy.policyLabel === 'executive_approval_required'
                    ? isVi
                      ? `Vượt ngưỡng ${formatMoney(activeOrg.approvalThresholdUsd ?? 10000, currency)} — cần phê duyệt lãnh đạo`
                      : `Above ${formatMoney(activeOrg.approvalThresholdUsd ?? 10000, currency)} threshold — executive approval required`
                    : isVi
                      ? 'Trong hạn mức tự duyệt nội bộ'
                      : 'Within auto-eligible threshold'}
              </div>

              <button
                type="button"
                data-testid="enterprise-req-submit-btn"
                onClick={handleCreateRequisition}
                className="w-full py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF]"
              >
                {isVi ? 'Gửi phê duyệt (Sandbox)' : 'Submit for Approval (Sandbox)'}
              </button>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#0F294A]">
                  {isVi ? `Danh sách yêu cầu (${reqs.length})` : `Requisitions (${reqs.length})`}
                </span>
                <span className="font-mono-num text-slate-600">
                  {isVi ? 'Ngân sách:' : 'Budget:'} {formatMoney(totalBudget, currency)}
                </span>
              </div>
              {reqs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  {isVi
                    ? 'Chưa có yêu cầu thu mua nào. Tạo yêu cầu đầu tiên ở bên trái để mô phỏng luồng phê duyệt.'
                    : 'No requisitions yet. Create one on the left to simulate the approval workflow.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {reqs.map((r) => (
                    <div key={r.id} className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-[#0F294A]">{r.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {r.department} · {r.linesCount} {isVi ? 'dòng hàng' : 'lines'} ·{' '}
                          {r.splitAwardEnabled ? 'Split Award' : 'Single Award'}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num font-bold text-[#1D4ED8]">
                          {formatMoney(r.budgetUsd, currency)}
                        </div>
                        <div className="text-[10px] font-semibold text-amber-700">{r.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {subTab === 'scorecard' && (
          <div className="overflow-x-auto">
            <div className="text-[11px] text-slate-500 mb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              {isVi
                ? 'Điểm đánh giá được tính minh bạch từ tỷ lệ phản hồi (40đ), số chứng chỉ công bố (35đ) và trạng thái xác thực (25đ) trên dữ liệu danh mục hiện có.'
                : 'Scorecard computed transparently from response rate (40), declared certs (35), and verification status (25) from existing catalog data.'}
            </div>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 pr-3">{isVi ? 'Nhà cung cấp' : 'Supplier'}</th>
                  <th className="py-2 px-2">{isVi ? 'Tỉnh/TP' : 'Province'}</th>
                  <th className="py-2 px-2 text-right">{isVi ? 'Phản hồi' : 'Resp'}</th>
                  <th className="py-2 px-2 text-right">{isVi ? 'Chứng chỉ' : 'Certs'}</th>
                  <th className="py-2 px-2 text-right">{isVi ? 'Xác thực' : 'Verified'}</th>
                  <th className="py-2 pl-2 text-right">{isVi ? 'Tổng điểm' : 'Total'}</th>
                </tr>
              </thead>
              <tbody>
                {scorecard.map((row) => (
                  <tr key={row.supplierId} className="border-b border-slate-100">
                    <td className="py-2 pr-3 font-semibold text-[#0F294A]">
                      {row.companyName}
                      {row.verified && <CheckCircle2 className="w-3 h-3 text-emerald-600 inline ml-1" />}
                    </td>
                    <td className="py-2 px-2 text-slate-600">{row.province}</td>
                    <td className="py-2 px-2 text-right font-mono-num">{row.responseScore}/40</td>
                    <td className="py-2 px-2 text-right font-mono-num">{row.certScore}/35</td>
                    <td className="py-2 px-2 text-right font-mono-num">{row.verificationScore}/25</td>
                    <td className="py-2 pl-2 text-right font-mono-num font-bold text-[#1D4ED8]">
                      {row.totalScore}/100
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subTab === 'procurement' && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-[11px] font-bold text-[#0F294A]">
              {isVi ? 'Chu trình Thu mua Toàn cầu (17 giai đoạn)' : '17-Stage Global Procurement Lifecycle'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PROCUREMENT_LIFECYCLE_STAGES.map((st, idx) => (
                <span
                  key={st.key}
                  className={`px-2 py-1 rounded text-[10px] font-semibold border ${
                    idx < 3
                      ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {isVi ? st.vi : st.en}
                </span>
              ))}
            </div>
          </div>
        )}

        {subTab === 'import' && <CsvImportTool lang={lang} orgId={activeOrg.id} />}

        {subTab === 'ecosystem' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {ecosystemAdapters.map((adapter) => (
              <div key={adapter.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0F294A]">{adapter.displayName}</div>
                  <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {isVi ? adapter.scopeSummaryVi : adapter.scopeSummaryEn}
                </p>
                <div className="text-[10px] font-mono text-slate-500">
                  {adapter.contractVersion} · liveSync: false
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = adapter.simulateSync('org', activeOrg.id);
                    appendLog(`${adapter.displayName}: ${res.externalRefId}`);
                    setNotice(res.message);
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] bg-white border border-blue-200 rounded-lg hover:bg-blue-50"
                >
                  {isVi ? 'Chạy thử hợp đồng Sandbox' : 'Test Sandbox Contract'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
