import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isUsingSupabase } from '../lib/supabase';
import { sbQueryDocs, sbRpc, sbUpdateDoc, sbUpsertDoc } from '../lib/supabaseDb';
import type { SupplierStorefront } from '../types';

export type EnterpriseOrgType =
  | 'buyer_enterprise'
  | 'supplier_manufacturer'
  | 'oem_odm_factory'
  | 'cooperative'
  | 'brand_owner'
  | 'trading_company'
  | 'distributor'
  | 'exporter'
  | 'sourcing_agent'
  | 'service_provider'
  | 'platform_partner';

export type EnterpriseRole =
  | 'owner'
  | 'admin'
  | 'procurement_lead'
  | 'sales_export'
  | 'finance_sandbox'
  | 'qc_inspector'
  | 'logistics_ops'
  | 'compliance_officer'
  | 'member'
  | 'viewer';

export const ENTERPRISE_ORG_TYPES: { key: EnterpriseOrgType; vi: string; en: string }[] = [
  { key: 'buyer_enterprise', vi: 'Doanh nghiệp mua hàng', en: 'Buyer Enterprise' },
  { key: 'supplier_manufacturer', vi: 'Nhà sản xuất trực tiếp', en: 'Direct Manufacturer' },
  { key: 'oem_odm_factory', vi: 'Nhà máy OEM / ODM', en: 'OEM / ODM Factory' },
  { key: 'cooperative', vi: 'Hợp tác xã nông sản', en: 'Cooperative' },
  { key: 'brand_owner', vi: 'Chủ thương hiệu', en: 'Brand Owner' },
  { key: 'trading_company', vi: 'Công ty thương mại', en: 'Trading Company' },
  { key: 'distributor', vi: 'Nhà phân phối', en: 'Distributor' },
  { key: 'exporter', vi: 'Doanh nghiệp xuất khẩu', en: 'Exporter' },
  { key: 'sourcing_agent', vi: 'Đại diện thu mua (Sourcing Agent)', en: 'Sourcing Agent' },
  { key: 'service_provider', vi: 'Đơn vị dịch vụ XNK', en: 'Trade Service Provider' },
  { key: 'platform_partner', vi: 'Đối tác hệ sinh thái', en: 'Ecosystem Partner' },
];

export const ENTERPRISE_ROLES: { key: EnterpriseRole; vi: string; en: string }[] = [
  { key: 'owner', vi: 'Chủ sở hữu', en: 'Owner' },
  { key: 'admin', vi: 'Quản trị viên tổ chức', en: 'Org Admin' },
  { key: 'procurement_lead', vi: 'Trưởng phòng thu mua', en: 'Procurement Lead' },
  { key: 'sales_export', vi: 'Kinh doanh xuất khẩu', en: 'Export Sales' },
  { key: 'finance_sandbox', vi: 'Tài chính (Sandbox)', en: 'Finance (Sandbox)' },
  { key: 'qc_inspector', vi: 'Kiểm soát chất lượng (QC)', en: 'QC Inspector' },
  { key: 'logistics_ops', vi: 'Vận hành Logistics', en: 'Logistics Ops' },
  { key: 'compliance_officer', vi: 'Tuân thủ & Chứng chỉ', en: 'Compliance Officer' },
  { key: 'member', vi: 'Thành viên', en: 'Member' },
  { key: 'viewer', vi: 'Chỉ xem', en: 'Viewer' },
];

export type ProcurementLifecycleStage =
  | 'requisition'
  | 'budget_validation'
  | 'approval'
  | 'rfq'
  | 'shortlisting'
  | 'quote_comparison'
  | 'negotiation'
  | 'sample_approval'
  | 'award'
  | 'purchase_order'
  | 'contract'
  | 'production'
  | 'inspection'
  | 'delivery'
  | 'acceptance'
  | 'evaluation'
  | 'repeat_order';

export const PROCUREMENT_LIFECYCLE_STAGES: {
  key: ProcurementLifecycleStage;
  vi: string;
  en: string;
}[] = [
  { key: 'requisition', vi: '1. Yêu cầu mua', en: '1. Requisition' },
  { key: 'budget_validation', vi: '2. Kiểm ngân sách', en: '2. Budget Check' },
  { key: 'approval', vi: '3. Phê duyệt', en: '3. Approval' },
  { key: 'rfq', vi: '4. Phát hành RFQ', en: '4. RFQ' },
  { key: 'shortlisting', vi: '5. Chọn danh sách ngắn', en: '5. Shortlisting' },
  { key: 'quote_comparison', vi: '6. So sánh báo giá', en: '6. Quote Matrix' },
  { key: 'negotiation', vi: '7. Đàm phán', en: '7. Negotiation' },
  { key: 'sample_approval', vi: '8. Duyệt mẫu', en: '8. Sample Approval' },
  { key: 'award', vi: '9. Trao thầu', en: '9. Supplier Award' },
  { key: 'purchase_order', vi: '10. Đơn mua PO', en: '10. Purchase Order' },
  { key: 'contract', vi: '11. Hợp đồng', en: '11. Contract' },
  { key: 'production', vi: '12. Sản xuất', en: '12. Production' },
  { key: 'inspection', vi: '13. Kiểm định QC', en: '13. Inspection' },
  { key: 'delivery', vi: '14. Giao hàng', en: '14. Delivery' },
  { key: 'acceptance', vi: '15. Nghiệm thu', en: '15. Acceptance' },
  { key: 'evaluation', vi: '16. Đánh giá NCC', en: '16. Evaluation' },
  { key: 'repeat_order', vi: '17. Đặt lại', en: '17. Repeat Order' },
];

export interface EnterpriseOrganization {
  id: string;
  ownerUid: string;
  name: string;
  orgType: EnterpriseOrgType;
  country: string;
  verificationStatus: 'unverified_demo' | 'pending_review' | 'verified';
  departments: string[];
  branches: string[];
  memberUids?: string[];
  approvalThresholdUsd?: number;
  budgetTotalUsd?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrganizationMember {
  id: string;
  email: string;
  role: EnterpriseRole;
  status: 'invited' | 'active' | 'revoked';
  memberUid?: string;
  acceptedAt?: unknown;
  createdAt?: unknown;
}

export interface ProcurementRequisition {
  id: string;
  orgId: string;
  requesterUid: string;
  title: string;
  department: string;
  budgetUsd: number;
  currency: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'cancelled';
  lifecycleStage?: ProcurementLifecycleStage;
  linesCount: number;
  splitAwardEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SplitAwardAllocation {
  supplierId: string;
  supplierName: string;
  sharePct: number;
}

export interface SupplierScorecardRow {
  supplierId: string;
  companyName: string;
  province: string;
  verified: boolean;
  responseScore: number;
  certScore: number;
  verificationScore: number;
  totalScore: number;
}

const safeId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '_');

/**
 * Validates forward/repeat transitions across the 17-stage global procurement lifecycle.
 */
export function canTransitionProcurementStage(
  current: ProcurementLifecycleStage,
  target: ProcurementLifecycleStage,
): boolean {
  if (current === target) return true;
  if (current === 'evaluation' && target === 'repeat_order') return true;
  if (current === 'repeat_order' && target === 'rfq') return true;
  const fromIdx = PROCUREMENT_LIFECYCLE_STAGES.findIndex((s) => s.key === current);
  const toIdx = PROCUREMENT_LIFECYCLE_STAGES.findIndex((s) => s.key === target);
  if (fromIdx < 0 || toIdx < 0) return false;
  return toIdx === fromIdx + 1;
}

/**
 * Checks whether an authenticated user belongs to an organization as owner or active member.
 */
export function isActiveOrgMemberClient(org: EnterpriseOrganization, uid: string | undefined): boolean {
  if (!uid) return false;
  if (org.ownerUid === uid) return true;
  return Array.isArray(org.memberUids) && org.memberUids.includes(uid);
}

/**
 * Validates department budget against organization approval policy threshold.
 */
export function evaluateBudgetApprovalPolicy(params: {
  budgetUsd: number;
  approvalThresholdUsd: number;
  departmentRemainingUsd: number;
}): {
  withinDepartmentBudget: boolean;
  requiresExecutiveApproval: boolean;
  policyLabel: 'auto_eligible' | 'executive_approval_required' | 'over_budget';
} {
  const budget = Math.max(0, Number(params.budgetUsd) || 0);
  const threshold = Math.max(0, Number(params.approvalThresholdUsd) || 0);
  const remaining = Math.max(0, Number(params.departmentRemainingUsd) || 0);
  if (budget > remaining) {
    return {
      withinDepartmentBudget: false,
      requiresExecutiveApproval: true,
      policyLabel: 'over_budget',
    };
  }
  if (budget > threshold) {
    return {
      withinDepartmentBudget: true,
      requiresExecutiveApproval: true,
      policyLabel: 'executive_approval_required',
    };
  }
  return {
    withinDepartmentBudget: true,
    requiresExecutiveApproval: false,
    policyLabel: 'auto_eligible',
  };
}

/**
 * Pure validator ensuring multi-supplier split award percentages are non-negative,
 * unique per supplier, and sum exactly to 100%.
 */
export function validateSplitAwards(allocations: SplitAwardAllocation[]): {
  valid: boolean;
  totalPct: number;
  error?: string;
} {
  if (!allocations.length) return { valid: false, totalPct: 0, error: 'EMPTY_ALLOCATIONS' };
  const seen = new Set<string>();
  let totalPct = 0;
  for (const a of allocations) {
    if (seen.has(a.supplierId)) {
      return { valid: false, totalPct, error: 'DUPLICATE_SUPPLIER' };
    }
    seen.add(a.supplierId);
    if (!Number.isFinite(a.sharePct) || a.sharePct <= 0 || a.sharePct > 100) {
      return { valid: false, totalPct, error: 'INVALID_PERCENT' };
    }
    totalPct += a.sharePct;
  }
  const rounded = Math.round(totalPct * 100) / 100;
  if (Math.abs(rounded - 100) > 0.01) {
    return { valid: false, totalPct: rounded, error: 'MUST_EQUAL_100' };
  }
  return { valid: true, totalPct: rounded };
}

/**
 * Deterministic supplier scorecard derived strictly from existing storefront attributes.
 */
export function computeSupplierScorecard(suppliers: SupplierStorefront[]): SupplierScorecardRow[] {
  return suppliers
    .map((s) => {
      const responseScore = Math.min(40, Math.round((Math.min(100, Math.max(0, s.responseRatePct || 0)) / 100) * 40));
      const certCount = Array.isArray(s.certifications) ? s.certifications.length : 0;
      const certScore = Math.min(35, certCount * 7);
      const verified = s.status === 'verified';
      const verificationScore = verified ? 25 : 8;
      return {
        supplierId: s.id,
        companyName: s.companyName,
        province: s.province,
        verified,
        responseScore,
        certScore,
        verificationScore,
        totalScore: responseScore + certScore + verificationScore,
      };
    })
    .sort((a, b) => b.totalScore - a.totalScore);
}

export async function createEnterpriseOrg(params: {
  ownerUid: string;
  ownerEmail?: string;
  name: string;
  orgType: EnterpriseOrgType;
  country: string;
  departments: string[];
  branches: string[];
  approvalThresholdUsd?: number;
  budgetTotalUsd?: number;
}): Promise<string> {
  const normalizedOwnerEmail = (params.ownerEmail || '').trim().toLowerCase().slice(0, 180);
  if (normalizedOwnerEmail.length < 5 || !normalizedOwnerEmail.includes('@')) {
    throw new Error(
      'ORG_OWNER_EMAIL_REQUIRED: Your sign-in provider must expose a verified email address before creating an organization.',
    );
  }
  const id = safeId('org');
  const cleanName = params.name.trim().slice(0, 160);
  const cleanCountry = params.country.trim().slice(0, 80);
  const cleanDepts = params.departments.filter(Boolean).slice(0, 20);
  const cleanBranches = params.branches.filter(Boolean).slice(0, 20);
  const threshold = Math.max(0, Number(params.approvalThresholdUsd ?? 10000));
  const budget = Math.max(0, Number(params.budgetTotalUsd ?? 250000));

  if (isUsingSupabase()) {
    await sbRpc<string>('create_organization_with_owner', {
      p_org_id: id,
      p_name: cleanName,
      p_org_type: params.orgType,
      p_country: cleanCountry,
      p_owner_email: normalizedOwnerEmail,
      p_departments: cleanDepts,
      p_branches: cleanBranches,
      p_approval_threshold_usd: threshold,
      p_budget_total_usd: budget,
    });
    return id;
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'organizations', id), {
    id,
    ownerUid: params.ownerUid,
    name: cleanName,
    orgType: params.orgType,
    country: cleanCountry,
    verificationStatus: 'unverified_demo',
    status: 'active',
    departments: cleanDepts,
    branches: cleanBranches,
    memberUids: [params.ownerUid],
    approvalThresholdUsd: threshold,
    budgetTotalUsd: budget,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'organizations', id, 'members', params.ownerUid), {
    email: normalizedOwnerEmail,
    role: 'owner',
    status: 'active',
    memberUid: params.ownerUid,
    acceptedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  });
  await batch.commit();
  return id;
}

export async function fetchMyOrganizations(uid: string): Promise<EnterpriseOrganization[]> {
  const byId = new Map<string, EnterpriseOrganization>();
  if (isUsingSupabase()) {
    const [owned, memberOf] = await Promise.all([
      sbQueryDocs<EnterpriseOrganization>(['organizations'], {
        filters: [{ field: 'ownerUid', op: '==', value: uid }],
        limit: 15,
      }),
      sbQueryDocs<EnterpriseOrganization>(['organizations'], {
        filters: [{ field: 'memberUids', op: 'array-contains', value: uid }],
        limit: 15,
      }),
    ]);
    for (const org of owned) byId.set(org.id, org);
    for (const org of memberOf) byId.set(org.id, org);
    return Array.from(byId.values());
  }
  const ownerQ = query(collection(db, 'organizations'), where('ownerUid', '==', uid), limit(15));
  const ownerSnap = await getDocs(ownerQ);
  for (const d of ownerSnap.docs) {
    byId.set(d.id, d.data() as EnterpriseOrganization);
  }
  const memberQ = query(
    collection(db, 'organizations'),
    where('memberUids', 'array-contains', uid),
    limit(15),
  );
  const memberSnap = await getDocs(memberQ);
  for (const d of memberSnap.docs) {
    byId.set(d.id, d.data() as EnterpriseOrganization);
  }
  return Array.from(byId.values());
}

export async function fetchOrgMembers(orgId: string): Promise<OrganizationMember[]> {
  if (isUsingSupabase()) {
    return await sbQueryDocs<OrganizationMember>(['organizations', orgId, 'members'], { limit: 50 });
  }
  const q = query(collection(db, 'organizations', orgId, 'members'), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrganizationMember, 'id'>) }));
}

export async function inviteOrgMember(
  orgId: string,
  email: string,
  role: EnterpriseRole,
): Promise<string> {
  const memberId = safeId('mem');
  const payload = {
    id: memberId,
    orgId,
    email: email.trim().toLowerCase().slice(0, 180),
    role,
    status: 'invited',
  };
  if (isUsingSupabase()) {
    await sbUpsertDoc(['organizations', orgId, 'members', memberId], payload);
    return memberId;
  }
  await setDoc(doc(db, 'organizations', orgId, 'members', memberId), {
    email: payload.email,
    role,
    status: 'invited',
    createdAt: serverTimestamp(),
  });
  return memberId;
}

export async function acceptOrgInvite(
  orgId: string,
  memberId: string,
  memberUid: string,
): Promise<void> {
  if (isUsingSupabase()) {
    await sbRpc('accept_org_invite', {
      p_org_id: orgId,
      p_member_id: memberId,
    });
    return;
  }
  const { updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(db, 'organizations', orgId, 'members', memberId), {
    status: 'active',
    memberUid,
    acceptedAt: serverTimestamp(),
  });
}

export async function revokeOrgMember(
  orgId: string,
  memberId: string,
  memberUid?: string,
): Promise<void> {
  if (isUsingSupabase()) {
    await sbRpc('revoke_org_member', {
      p_org_id: orgId,
      p_member_id: memberId,
    });
    return;
  }
  const { arrayRemove, writeBatch } = await import('firebase/firestore');
  const batch = writeBatch(db);
  batch.update(doc(db, 'organizations', orgId, 'members', memberId), {
    status: 'revoked',
  });
  if (memberUid) {
    batch.update(doc(db, 'organizations', orgId), {
      memberUids: arrayRemove(memberUid),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function createProcurementRequisition(params: {
  orgId: string;
  requesterUid: string;
  title: string;
  department: string;
  budgetUsd: number;
  currency: string;
  linesCount: number;
  splitAwardEnabled: boolean;
  status: 'draft' | 'pending_approval';
  lifecycleStage?: ProcurementLifecycleStage;
}): Promise<string> {
  const id = safeId('prq');
  const payload = {
    id,
    orgId: params.orgId,
    requesterUid: params.requesterUid,
    title: params.title.trim().slice(0, 180),
    department: params.department.trim().slice(0, 80) || 'Procurement',
    budgetUsd: Math.min(50_000_000, Math.max(0, Number(params.budgetUsd) || 0)),
    currency: params.currency.slice(0, 8),
    status: params.status,
    lifecycleStage: params.lifecycleStage || 'requisition',
    linesCount: Math.min(50, Math.max(1, Math.round(params.linesCount || 1))),
    splitAwardEnabled: Boolean(params.splitAwardEnabled),
  };
  if (isUsingSupabase()) {
    await sbUpsertDoc(['procurement_requisitions', id], payload);
    return id;
  }
  await setDoc(doc(db, 'procurement_requisitions', id), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function transitionRequisitionStatus(
  reqId: string,
  status: ProcurementRequisition['status'],
  lifecycleStage?: ProcurementLifecycleStage,
): Promise<void> {
  const patch = {
    status,
    ...(lifecycleStage ? { lifecycleStage } : {}),
  };
  if (isUsingSupabase()) {
    await sbUpdateDoc(['procurement_requisitions', reqId], patch);
    return;
  }
  const { updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(db, 'procurement_requisitions', reqId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function fetchMyRequisitions(requesterUid: string): Promise<ProcurementRequisition[]> {
  if (isUsingSupabase()) {
    return await sbQueryDocs<ProcurementRequisition>(['procurement_requisitions'], {
      filters: [{ field: 'requesterUid', op: '==', value: requesterUid }],
      limit: 25,
    });
  }
  const q = query(
    collection(db, 'procurement_requisitions'),
    where('requesterUid', '==', requesterUid),
    limit(25),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ProcurementRequisition);
}

export async function fetchOrgRequisitions(orgId: string): Promise<ProcurementRequisition[]> {
  if (isUsingSupabase()) {
    return await sbQueryDocs<ProcurementRequisition>(['procurement_requisitions'], {
      filters: [{ field: 'orgId', op: '==', value: orgId }],
      limit: 50,
    });
  }
  const q = query(
    collection(db, 'procurement_requisitions'),
    where('orgId', '==', orgId),
    limit(50),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as ProcurementRequisition);
}
