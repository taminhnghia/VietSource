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
import { isUsingSupabase } from '../lib/supabase';
import { sbQueryDocs, sbUpsertDoc } from '../lib/supabaseDb';

export type PartnerType =
  | 'sourcing_agent'
  | 'trade_broker'
  | 'sales_rep'
  | 'referral_partner'
  | 'regional_distributor'
  | 'industry_association'
  | 'buying_office'
  | 'export_consultant'
  | 'logistics_partner';

export const PARTNER_TYPES: { key: PartnerType; vi: string; en: string; defaultRatePct: number }[] = [
  { key: 'sourcing_agent', vi: 'Đại lý tìm nguồn', en: 'Sourcing Agent', defaultRatePct: 3 },
  { key: 'trade_broker', vi: 'Môi giới thương mại', en: 'Trade Broker', defaultRatePct: 2.5 },
  { key: 'sales_rep', vi: 'Đại diện kinh doanh', en: 'Sales Representative', defaultRatePct: 4 },
  { key: 'referral_partner', vi: 'Đối tác giới thiệu', en: 'Referral Partner', defaultRatePct: 2 },
  { key: 'regional_distributor', vi: 'Nhà phân phối khu vực', en: 'Regional Distributor', defaultRatePct: 5 },
  { key: 'industry_association', vi: 'Hiệp hội ngành hàng', en: 'Industry Association', defaultRatePct: 1.5 },
  { key: 'buying_office', vi: 'Văn phòng thu mua', en: 'Buying Office', defaultRatePct: 3 },
  { key: 'export_consultant', vi: 'Tư vấn xuất khẩu', en: 'Export Consultant', defaultRatePct: 2.5 },
  { key: 'logistics_partner', vi: 'Đối tác Logistics', en: 'Logistics Partner', defaultRatePct: 2 },
];

export interface PartnerProfile {
  id: string;
  ownerUid: string;
  partnerType: PartnerType;
  displayName: string;
  marketRegion: string;
  approvalStatus: 'pending' | 'approved' | 'suspended';
  commissionRatePct: number;
  referralCode: string;
  nexoOneSyncReady: boolean;
  createdAt?: unknown;
}

export interface PartnerReferral {
  id: string;
  partnerOwnerUid: string;
  referredOwnerUid: string;
  companyName: string;
  contactEmail: string;
  dealEstimateUsd: number;
  status: 'registered' | 'qualified' | 'won_sandbox' | 'disputed';
  dedupeKey: string;
  createdAt?: unknown;
}

export interface CommissionLedgerEntry {
  id: string;
  partnerOwnerUid: string;
  referralId: string;
  dealValueUsd: number;
  ratePct: number;
  amountUsd: number;
  payoutMode: 'sandbox_disabled';
  status: 'pending_sandbox' | 'approved_sandbox' | 'reversed' | 'disputed';
  note: string;
}

const safeId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '_');

export function buildReferralDedupeKey(companyName: string, contactEmail: string): string {
  const emailPart = contactEmail.trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '');
  const compPart = companyName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `${compPart}::${emailPart}`;
}

/**
 * Pure guard enforcing anti-self-referral and duplicate-lead detection before writing.
 */
export function validatePartnerReferral(params: {
  partnerOwnerUid: string;
  referredOwnerUid: string;
  companyName: string;
  contactEmail: string;
  existingDedupeKeys: string[];
}): { valid: boolean; reason?: 'SELF_REFERRAL' | 'DUPLICATE_LEAD' | 'INVALID_EMAIL' | 'INVALID_COMPANY'; dedupeKey: string } {
  const dedupeKey = buildReferralDedupeKey(params.companyName, params.contactEmail);
  if (params.companyName.trim().length < 2) {
    return { valid: false, reason: 'INVALID_COMPANY', dedupeKey };
  }
  if (!params.contactEmail.includes('@') || params.contactEmail.trim().length < 5) {
    return { valid: false, reason: 'INVALID_EMAIL', dedupeKey };
  }
  if (params.partnerOwnerUid === params.referredOwnerUid) {
    return { valid: false, reason: 'SELF_REFERRAL', dedupeKey };
  }
  if (params.existingDedupeKeys.includes(dedupeKey)) {
    return { valid: false, reason: 'DUPLICATE_LEAD', dedupeKey };
  }
  return { valid: true, dedupeKey };
}

/**
 * Calculates sandbox commission estimate capped strictly between 0% and 25%.
 */
export function calculateSandboxCommission(dealValueUsd: number, ratePct: number): number {
  const safeDeal = Math.max(0, Number.isFinite(dealValueUsd) ? dealValueUsd : 0);
  const safeRate = Math.min(25, Math.max(0, Number.isFinite(ratePct) ? ratePct : 0));
  return Math.round(safeDeal * (safeRate / 100) * 100) / 100;
}

export async function registerPartnerProfile(params: {
  ownerUid: string;
  partnerType: PartnerType;
  displayName: string;
  marketRegion: string;
  commissionRatePct: number;
}): Promise<string> {
  const id = safeId('ptn');
  const referralCode = `VS-${id.slice(-6).toUpperCase()}`;
  const payload = {
    id,
    ownerUid: params.ownerUid,
    partnerType: params.partnerType,
    displayName: params.displayName.trim().slice(0, 120),
    marketRegion: params.marketRegion.trim().slice(0, 80),
    approvalStatus: 'pending', // Rule-enforced: cannot self-approve
    commissionRatePct: Math.min(25, Math.max(0, params.commissionRatePct)),
    referralCode,
    nexoOneSyncReady: true,
  };
  if (isUsingSupabase()) {
    await sbUpsertDoc(['partners', id], payload);
    return id;
  }
  await setDoc(doc(db, 'partners', id), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function registerPartnerLead(params: {
  partnerOwnerUid: string;
  referredOwnerUid: string;
  companyName: string;
  contactEmail: string;
  dealEstimateUsd: number;
  dedupeKey: string;
}): Promise<string> {
  const id = safeId('ref');
  const payload = {
    id,
    partnerOwnerUid: params.partnerOwnerUid,
    referredOwnerUid: params.referredOwnerUid,
    companyName: params.companyName.trim().slice(0, 140),
    contactEmail: params.contactEmail.trim().toLowerCase().slice(0, 180),
    dealEstimateUsd: Math.max(0, Number(params.dealEstimateUsd) || 0),
    dedupeKey: params.dedupeKey,
    status: 'registered',
  };
  if (isUsingSupabase()) {
    await sbUpsertDoc(['partner_referrals', id], payload);
    return id;
  }
  await setDoc(doc(db, 'partner_referrals', id), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function fetchMyPartnerReferrals(partnerOwnerUid: string): Promise<PartnerReferral[]> {
  try {
    if (isUsingSupabase()) {
      return await sbQueryDocs<PartnerReferral>(['partner_referrals'], {
        filters: [{ field: 'partnerOwnerUid', op: '==', value: partnerOwnerUid }],
        limit: 25,
      });
    }
    const q = query(
      collection(db, 'partner_referrals'),
      where('partnerOwnerUid', '==', partnerOwnerUid),
      limit(25),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PartnerReferral);
  } catch {
    return [];
  }
}
