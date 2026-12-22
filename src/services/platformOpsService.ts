import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export type SourcingRequestKind = 'supplier_onboarding' | 'buyer_profile' | 'buying_office';
export type ServicePricingModel = 'fixed_price' | 'rfq' | 'recurring' | 'bundle';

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

const safeId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '_');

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
  await setDoc(doc(db, 'sourcing_requests', id), {
    id,
    ownerUid: params.ownerUid,
    requestKind: params.requestKind,
    status: params.status,
    title: params.title.slice(0, 160),
    completionScore: Math.min(100, Math.max(0, Math.round(params.completionScore))),
    payload: params.payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function fetchMySourcingRequests(
  ownerUid: string,
  requestKind?: SourcingRequestKind,
): Promise<SourcingRequestRecord[]> {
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
  await setDoc(doc(db, 'service_listings', id), {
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function fetchPublicServiceListings(): Promise<TradeServiceListing[]> {
  try {
    const q = query(collection(db, 'service_listings'), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TradeServiceListing);
  } catch {
    return [];
  }
}
