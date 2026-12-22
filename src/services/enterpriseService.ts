import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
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

export interface EnterpriseOrganization {
  id: string;
  ownerUid: string;
  name: string;
  orgType: EnterpriseOrgType;
  country: string;
  verificationStatus: 'unverified_demo' | 'pending_review' | 'verified';
  departments: string[];
  branches: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrganizationMember {
  id: string;
  email: string;
  role: EnterpriseRole;
  status: 'invited' | 'active' | 'revoked';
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
  name: string;
  orgType: EnterpriseOrgType;
  country: string;
  departments: string[];
  branches: string[];
}): Promise<string> {
  const id = safeId('org');
  await setDoc(doc(db, 'organizations', id), {
    id,
    ownerUid: params.ownerUid,
    name: params.name.trim().slice(0, 160),
    orgType: params.orgType,
    country: params.country.trim().slice(0, 80),
    verificationStatus: 'unverified_demo',
    departments: params.departments.filter(Boolean).slice(0, 20),
    branches: params.branches.filter(Boolean).slice(0, 20),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function fetchMyOrganizations(ownerUid: string): Promise<EnterpriseOrganization[]> {
  try {
    const q = query(collection(db, 'organizations'), where('ownerUid', '==', ownerUid), limit(15));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EnterpriseOrganization);
  } catch {
    return [];
  }
}

export async function inviteOrgMember(
  orgId: string,
  email: string,
  role: EnterpriseRole,
): Promise<string> {
  const memberId = safeId('mem');
  await setDoc(doc(db, 'organizations', orgId, 'members', memberId), {
    email: email.trim().toLowerCase().slice(0, 180),
    role,
    status: 'invited',
    createdAt: serverTimestamp(),
  });
  return memberId;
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
}): Promise<string> {
  const id = safeId('prq');
  await setDoc(doc(db, 'procurement_requisitions', id), {
    id,
    orgId: params.orgId,
    requesterUid: params.requesterUid,
    title: params.title.trim().slice(0, 180),
    department: params.department.trim().slice(0, 80) || 'Procurement',
    budgetUsd: Math.min(50_000_000, Math.max(0, Number(params.budgetUsd) || 0)),
    currency: params.currency.slice(0, 8),
    status: params.status,
    linesCount: Math.min(50, Math.max(1, Math.round(params.linesCount || 1))),
    splitAwardEnabled: Boolean(params.splitAwardEnabled),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function fetchMyRequisitions(requesterUid: string): Promise<ProcurementRequisition[]> {
  try {
    const q = query(
      collection(db, 'procurement_requisitions'),
      where('requesterUid', '==', requesterUid),
      limit(25),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProcurementRequisition);
  } catch {
    return [];
  }
}
