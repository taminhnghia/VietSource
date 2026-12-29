import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isUsingSupabase } from '../lib/supabase';
import { sbQueryDocs, sbUpdateDoc, sbUpsertDoc } from '../lib/supabaseDb';

export type SourcingRequestKind = 'supplier_onboarding' | 'buyer_profile' | 'buying_office';
export type ServicePricingModel =
  | 'fixed_price'
  | 'rfq'
  | 'recurring'
  | 'bundle'
  | 'hourly'
  | 'retainer'
  | 'milestone'
  | 'commission';

export type ServiceOrderStage =
  | 'requested'
  | 'qualified'
  | 'quoted'
  | 'accepted'
  | 'scheduled'
  | 'in_progress'
  | 'deliverable_submitted'
  | 'completed'
  | 'cancelled';

export const SERVICE_ORDER_STAGES: { key: ServiceOrderStage; vi: string; en: string }[] = [
  { key: 'requested', vi: '1. Yêu cầu', en: '1. Requested' },
  { key: 'qualified', vi: '2. Sàng lọc', en: '2. Qualified' },
  { key: 'quoted', vi: '3. Báo giá', en: '3. Quoted' },
  { key: 'accepted', vi: '4. Chấp nhận', en: '4. Accepted' },
  { key: 'scheduled', vi: '5. Lên lịch', en: '5. Scheduled' },
  { key: 'in_progress', vi: '6. Triển khai', en: '6. In Progress' },
  { key: 'deliverable_submitted', vi: '7. Nộp báo cáo', en: '7. Deliverable' },
  { key: 'completed', vi: '8. Hoàn tất', en: '8. Completed' },
  { key: 'cancelled', vi: '9. Đã hủy', en: '9. Cancelled' },
];

export interface SourcingRequestRecord {
  id: string;
  ownerUid: string;
  requestKind: SourcingRequestKind;
  status: 'draft' | 'submitted' | 'in_review' | 'approved' | 'rejected';
  title: string;
  payload: Record<string, unknown>;
  completionScore?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface TradeServiceListing {
  id: string;
  ownerUid: string;
  providerName: string;
  categoryKey: string;
  title: string;
  pricingModel: ServicePricingModel;
  priceUsd: number;
  leadDays: number;
  summary: string;
  verifiedByAdmin: boolean;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServiceOrderRecord {
  id: string;
  serviceId: string;
  serviceTitle: string;
  attachedOrderCode: string;
  buyerUid: string;
  providerOwnerUid: string;
  providerName: string;
  stage: ServiceOrderStage;
  scheduledDate: string;
  estimatedFeeUsd: number;
  financialMode: 'sandbox_disabled';
  deliverableNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

const safeId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '_');

const SERVICE_STAGE_ORDER: ServiceOrderStage[] = [
  'requested',
  'qualified',
  'quoted',
  'accepted',
  'scheduled',
  'in_progress',
  'deliverable_submitted',
  'completed',
];

/**
 * Validates forward/cancel transitions for the 9-stage Trade Services execution workflow.
 */
export function canTransitionServiceStage(
  current: ServiceOrderStage,
  target: ServiceOrderStage,
): boolean {
  if (current === target) return true;
  if (current === 'completed' || current === 'cancelled') return false;
  if (target === 'cancelled') return true;
  const fromIdx = SERVICE_STAGE_ORDER.indexOf(current);
  const toIdx = SERVICE_STAGE_ORDER.indexOf(target);
  if (fromIdx < 0 || toIdx < 0) return false;
  return toIdx === fromIdx + 1;
}

export async function saveSourcingRequest(params: {
  id?: string;
  ownerUid: string;
  requestKind: SourcingRequestKind;
  status: 'draft' | 'submitted';
  title: string;
  completionScore: number;
  payload: Record<string, unknown>;
}): Promise<string> {
  const id = params.id || safeId(params.requestKind);
  const record = {
    id,
    ownerUid: params.ownerUid,
    requestKind: params.requestKind,
    status: params.status,
    title: params.title.slice(0, 160),
    completionScore: Math.min(100, Math.max(0, Math.round(params.completionScore))),
    payload: params.payload,
  };
  if (isUsingSupabase()) {
    await sbUpsertDoc(['sourcing_requests', id], record);
    return id;
  }
  await setDoc(doc(db, 'sourcing_requests', id), {
    ...record,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function fetchMySourcingRequests(
  ownerUid: string,
  requestKind?: SourcingRequestKind,
): Promise<SourcingRequestRecord[]> {
  if (isUsingSupabase()) {
    const filters = [{ field: 'ownerUid', op: '==' as const, value: ownerUid }];
    if (requestKind) filters.push({ field: 'requestKind', op: '==' as const, value: requestKind });
    return await sbQueryDocs<SourcingRequestRecord>(['sourcing_requests'], { filters, limit: 25 });
  }
  const constraints = [where('ownerUid', '==', ownerUid)];
  if (requestKind) constraints.push(where('requestKind', '==', requestKind));
  const q = query(collection(db, 'sourcing_requests'), ...constraints, limit(25));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as SourcingRequestRecord);
}

export async function createServiceListing(params: {
  ownerUid: string;
  providerName: string;
  categoryKey: string;
  title: string;
  pricingModel: ServicePricingModel;
  priceUsd: number;
  leadDays: number;
  summary: string;
}): Promise<string> {
  const id = safeId('svc');
  const payload = {
    id,
    ownerUid: params.ownerUid,
    providerName: params.providerName.slice(0, 120),
    categoryKey: params.categoryKey.slice(0, 60),
    title: params.title.slice(0, 160),
    pricingModel: params.pricingModel,
    priceUsd: Math.max(0, Number(params.priceUsd) || 0),
    leadDays: Math.min(365, Math.max(1, Math.round(params.leadDays || 5))),
    summary: params.summary.slice(0, 400),
    verifiedByAdmin: false, // Always false on non-admin create (rule-enforced)
  };
  if (isUsingSupabase()) {
    await sbUpsertDoc(['service_listings', id], payload);
    return id;
  }
  await setDoc(doc(db, 'service_listings', id), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function fetchPublicServiceListings(): Promise<TradeServiceListing[]> {
  try {
    if (isUsingSupabase()) {
      return await sbQueryDocs<TradeServiceListing>(['service_listings'], {
        orderBy: [{ field: 'createdAt', direction: 'desc' }],
        limit: 40,
      });
    }
    const q = query(collection(db, 'service_listings'), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TradeServiceListing);
  } catch {
    return [];
  }
}

export async function createServiceOrder(params: {
  serviceId: string;
  serviceTitle: string;
  attachedOrderCode: string;
  buyerUid: string;
  providerOwnerUid: string;
  providerName: string;
  scheduledDate: string;
  estimatedFeeUsd: number;
}): Promise<string> {
  const id = safeId('so');
  const payload = {
    id,
    serviceId: params.serviceId.slice(0, 100),
    serviceTitle: params.serviceTitle.slice(0, 160),
    attachedOrderCode: params.attachedOrderCode.slice(0, 60),
    buyerUid: params.buyerUid,
    providerOwnerUid: params.providerOwnerUid,
    providerName: params.providerName.slice(0, 120),
    stage: 'requested',
    scheduledDate: params.scheduledDate.slice(0, 30),
    estimatedFeeUsd: Math.max(0, Number(params.estimatedFeeUsd) || 0),
    financialMode: 'sandbox_disabled',
    deliverableNote: '',
  };
  if (isUsingSupabase()) {
    await sbUpsertDoc(['service_orders', id], payload);
    return id;
  }
  await setDoc(doc(db, 'service_orders', id), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function advanceServiceOrderStage(
  serviceOrderId: string,
  nextStage: ServiceOrderStage,
  deliverableNote?: string,
): Promise<void> {
  const patch = {
    stage: nextStage,
    ...(deliverableNote !== undefined ? { deliverableNote: deliverableNote.slice(0, 400) } : {}),
  };
  if (isUsingSupabase()) {
    await sbUpdateDoc(['service_orders', serviceOrderId], patch);
    return;
  }
  await updateDoc(doc(db, 'service_orders', serviceOrderId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function fetchMyServiceOrders(uid: string): Promise<ServiceOrderRecord[]> {
  try {
    if (isUsingSupabase()) {
      return await sbQueryDocs<ServiceOrderRecord>(['service_orders'], {
        filters: [{ field: 'buyerUid', op: '==', value: uid }],
        limit: 25,
      });
    }
    const q = query(collection(db, 'service_orders'), where('buyerUid', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ServiceOrderRecord);
  } catch {
    return [];
  }
}
