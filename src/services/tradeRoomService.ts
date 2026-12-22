import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { EscrowOrder, Incoterm } from '../types';

export type TradeRoomStage =
  | 'rfq'
  | 'quotation'
  | 'negotiation'
  | 'sample'
  | 'contract'
  | 'payment_sandbox'
  | 'production'
  | 'inspection'
  | 'shipping'
  | 'delivery'
  | 'completion'
  | 'review';

export const TRADE_ROOM_STAGES: { key: TradeRoomStage; vi: string; en: string }[] = [
  { key: 'rfq', vi: '1. RFQ', en: '1. RFQ' },
  { key: 'quotation', vi: '2. Báo giá', en: '2. Quotation' },
  { key: 'negotiation', vi: '3. Đàm phán', en: '3. Negotiation' },
  { key: 'sample', vi: '4. Hàng mẫu', en: '4. Sample' },
  { key: 'contract', vi: '5. Hợp đồng', en: '5. Contract' },
  { key: 'payment_sandbox', vi: '6. Thanh toán (Sandbox)', en: '6. Payment (Sandbox)' },
  { key: 'production', vi: '7. Sản xuất', en: '7. Production' },
  { key: 'inspection', vi: '8. Kiểm định QC', en: '8. Inspection' },
  { key: 'shipping', vi: '9. Vận chuyển', en: '9. Shipping' },
  { key: 'delivery', vi: '10. Giao hàng', en: '10. Delivery' },
  { key: 'completion', vi: '11. Hoàn tất', en: '11. Completion' },
  { key: 'review', vi: '12. Đánh giá', en: '12. Review' },
];

export interface TradeRoomRecord {
  id: string;
  orderId: string;
  orderCode: string;
  buyerUid: string;
  buyerName: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  stage: TradeRoomStage;
  financialMode: 'sandbox_disabled' | 'live_provider';
  splitOrderTag: string;
  partialShipmentNote: string;
  activeQuoteVersion: string;
  disputeStatus: 'none' | 'opened_sandbox' | 'under_review' | 'resolved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TradeRoomMessage {
  id: string;
  senderUid: string;
  senderRole: 'buyer' | 'supplier' | 'admin';
  senderName?: string;
  text: string;
  createdAt?: unknown;
}

export interface TradeRoomQuoteRevision {
  id: string;
  createdByUid: string;
  version: string;
  unitPriceUsd: number;
  incoterm: Incoterm;
  leadDays: number;
  note?: string;
  createdAt?: unknown;
}

export interface TradeRoomAuditEvent {
  id: string;
  actorUid: string;
  eventType: string;
  summary: string;
  createdAt?: unknown;
}

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
}

export function deriveRoomIdForOrder(orderId: string): string {
  return `room_${safeId(orderId)}`;
}

export function deriveStageFromOrder(order: EscrowOrder | undefined): TradeRoomStage {
  if (!order) return 'negotiation';
  switch (order.status) {
    case 'pending_deposit':
      return 'payment_sandbox';
    case 'escrow_funded':
      return 'production';
    case 'in_production':
      return 'production';
    case 'shipped':
      return 'shipping';
    case 'completed':
      return 'completion';
    case 'disputed':
      return 'inspection';
    case 'refunded':
      return 'completion';
    default:
      return 'negotiation';
  }
}

export async function ensureTradeRoom(order: EscrowOrder, actorUid: string): Promise<string> {
  const roomId = deriveRoomIdForOrder(order.id);
  const roomRef = doc(db, 'trade_rooms', roomId);
  await setDoc(roomRef, {
    id: roomId,
    orderId: safeId(order.id),
    orderCode: order.orderCode.slice(0, 40),
    buyerUid: safeId(order.buyerUid),
    buyerName: order.buyerName.slice(0, 120),
    supplierId: safeId(order.supplierId),
    supplierOwnerUid: safeId(order.supplierOwnerUid),
    supplierName: order.supplierName.slice(0, 160),
    stage: deriveStageFromOrder(order),
    financialMode: 'sandbox_disabled',
    splitOrderTag: '',
    partialShipmentNote: '',
    activeQuoteVersion: 'v1.0',
    disputeStatus: order.status === 'disputed' ? 'opened_sandbox' : 'none',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await appendTradeRoomAudit(roomId, actorUid, 'room_initialized', `Room opened for order ${order.orderCode} (Sandbox mode)`);
  return roomId;
}

export async function updateTradeRoomMeta(
  roomId: string,
  patch: Partial<Pick<TradeRoomRecord, 'stage' | 'splitOrderTag' | 'partialShipmentNote' | 'activeQuoteVersion' | 'disputeStatus'>>,
  actorUid: string,
  auditSummary: string,
) {
  await updateDoc(doc(db, 'trade_rooms', roomId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
  await appendTradeRoomAudit(roomId, actorUid, 'stage_or_meta_updated', auditSummary.slice(0, 380));
}

export async function postTradeRoomMessage(
  roomId: string,
  senderUid: string,
  senderRole: 'buyer' | 'supplier' | 'admin',
  text: string,
) {
  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await setDoc(doc(db, 'trade_rooms', roomId, 'messages', msgId), {
    senderUid,
    senderRole,
    text: text.trim().slice(0, 1500),
    createdAt: serverTimestamp(),
  });
}

export async function addTradeRoomQuoteRevision(
  roomId: string,
  createdByUid: string,
  input: { version: string; unitPriceUsd: number; incoterm: Incoterm; leadDays: number; note: string },
) {
  const quoteId = `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await setDoc(doc(db, 'trade_rooms', roomId, 'quotes', quoteId), {
    createdByUid,
    version: input.version.slice(0, 20),
    unitPriceUsd: Math.max(0.01, Number(input.unitPriceUsd)),
    incoterm: input.incoterm,
    leadDays: Math.min(365, Math.max(1, Math.round(input.leadDays))),
    note: input.note.slice(0, 240),
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'trade_rooms', roomId), {
    activeQuoteVersion: input.version.slice(0, 20),
    updatedAt: serverTimestamp(),
  });
  await appendTradeRoomAudit(
    roomId,
    createdByUid,
    'quote_revised',
    `Added quote ${input.version}: $${input.unitPriceUsd} ${input.incoterm} (${input.leadDays}d)`,
  );
}

export async function appendTradeRoomAudit(
  roomId: string,
  actorUid: string,
  eventType: string,
  summary: string,
) {
  const evId = `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  await setDoc(doc(db, 'trade_rooms', roomId, 'audit_events', evId), {
    actorUid,
    eventType: eventType.slice(0, 60),
    summary: summary.slice(0, 400),
    createdAt: serverTimestamp(),
  });
}

export function subscribeTradeRoom(
  roomId: string,
  onRoom: (room: TradeRoomRecord | null) => void,
  onError: (err: Error) => void,
) {
  return onSnapshot(
    doc(db, 'trade_rooms', roomId),
    (snap) => onRoom(snap.exists() ? (snap.data() as TradeRoomRecord) : null),
    (err) => onError(err),
  );
}

export function subscribeTradeRoomMessages(
  roomId: string,
  onMessages: (msgs: TradeRoomMessage[]) => void,
  onError?: (err: Error) => void,
) {
  const q = query(collection(db, 'trade_rooms', roomId, 'messages'), orderBy('createdAt', 'asc'), limit(50));
  return onSnapshot(
    q,
    (snap) =>
      onMessages(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TradeRoomMessage, 'id'>) }))),
    (err) => onError?.(err),
  );
}

export function subscribeTradeRoomQuotes(
  roomId: string,
  onQuotes: (quotes: TradeRoomQuoteRevision[]) => void,
  onError?: (err: Error) => void,
) {
  const q = query(collection(db, 'trade_rooms', roomId, 'quotes'), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(
    q,
    (snap) =>
      onQuotes(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TradeRoomQuoteRevision, 'id'>) }))),
    (err) => onError?.(err),
  );
}

export function subscribeTradeRoomAudits(
  roomId: string,
  onAudits: (events: TradeRoomAuditEvent[]) => void,
  onError?: (err: Error) => void,
) {
  const q = query(collection(db, 'trade_rooms', roomId, 'audit_events'), orderBy('createdAt', 'desc'), limit(30));
  return onSnapshot(
    q,
    (snap) =>
      onAudits(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TradeRoomAuditEvent, 'id'>) }))),
    (err) => onError?.(err),
  );
}
