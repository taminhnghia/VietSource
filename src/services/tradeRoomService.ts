import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  type QueryDocumentSnapshot,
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
  revisionNumber?: number;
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
  localStatus?: 'sent' | 'pending' | 'failed';
  idempotencyKey?: string;
}

export interface TradeRoomQuoteRevision {
  id: string;
  createdByUid: string;
  version: string;
  unitPriceUsd: number;
  incoterm: Incoterm;
  leadDays: number;
  note?: string;
  payloadFingerprint?: string;
  createdAt?: unknown;
}

export interface TradeRoomAuditEvent {
  id: string;
  actorUid: string;
  eventType: string;
  summary: string;
  createdAt?: unknown;
}

export interface TradeRoomMessagePage {
  messages: TradeRoomMessage[];
  oldestCursor: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

export const TRADE_ROOM_PAGE_SIZE = 50;

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
}

export function deriveRoomIdForOrder(orderId: string): string {
  return `room_${safeId(orderId)}`;
}

export function makeIdempotencyKey(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`;
  return `${safeId(prefix)}_${Date.now()}_${rand}`.slice(0, 96);
}

/**
 * Computes a deterministic canonical fingerprint for a quote revision payload so
 * retries with the same idempotencyKey + payload replay safely, while retries
 * with the same idempotencyKey + DIFFERENT payload are rejected explicitly.
 */
export function computeQuotePayloadFingerprint(input: {
  version: string;
  unitPriceUsd: number;
  incoterm: Incoterm;
  leadDays: number;
  note: string;
}): string {
  const canonical = JSON.stringify({
    v: input.version.trim().slice(0, 20),
    p: Math.round(Number(input.unitPriceUsd) * 100),
    i: input.incoterm,
    d: Math.min(365, Math.max(1, Math.round(Number(input.leadDays) || 1))),
    n: input.note.trim().slice(0, 240),
  });
  let h1 = 2166136261;
  let h2 = 5381;
  for (let i = 0; i < canonical.length; i++) {
    const ch = canonical.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 = ((h2 << 5) + h2 + ch) >>> 0;
  }
  return `qfp_${h1.toString(16).padStart(8, '0')}_${h2.toString(16).padStart(8, '0')}`;
}

export class TradeRoomConflictError extends Error {
  constructor(
    public readonly code: 'CONCURRENCY_CONFLICT' | 'IDEMPOTENCY_PAYLOAD_CONFLICT' | 'ROOM_NOT_FOUND',
    message: string,
  ) {
    super(message);
    this.name = 'TradeRoomConflictError';
  }
}

/**
 * Pure idempotency evaluator shared between Firestore transactions and unit tests.
 */
export function evaluateIdempotentWrite(
  existingFingerprint: string | undefined,
  incomingFingerprint: string,
): 'create' | 'replay' | 'conflict' {
  if (!existingFingerprint) return 'create';
  return existingFingerprint === incomingFingerprint ? 'replay' : 'conflict';
}

export function deriveStageFromOrder(order: EscrowOrder | undefined): TradeRoomStage {
  if (!order) return 'negotiation';
  switch (order.status) {
    case 'pending_deposit':
      return 'payment_sandbox';
    case 'escrow_funded':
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

export function getStageIndex(stage: TradeRoomStage): number {
  return TRADE_ROOM_STAGES.findIndex((s) => s.key === stage);
}

/**
 * Prevents jumping arbitrarily across locked terminal states or skipping more than 2 stages
 * forward in non-admin workflows. Admins may intervene on any valid stage.
 */
export function canTransitionTradeRoomStage(
  current: TradeRoomStage,
  target: TradeRoomStage,
  role: 'buyer' | 'supplier' | 'admin',
): boolean {
  if (current === target) return true;
  if (role === 'admin') return true;
  const fromIdx = getStageIndex(current);
  const toIdx = getStageIndex(target);
  if (fromIdx < 0 || toIdx < 0) return false;
  // Terminal review cannot be moved backward by non-admins
  if (current === 'review' && toIdx < fromIdx) return false;
  // Allow moving forward up to 2 stages or stepping back 1 stage before completion
  if (current === 'completion' && target !== 'review') return false;
  return toIdx >= fromIdx - 1 && toIdx <= fromIdx + 2;
}

/**
 * Derives the authoritative participant role for messaging/audits strictly from order ownership,
 * never trusting a client-side role toggle preview.
 */
export function resolveTradeRoomRole(
  order: EscrowOrder | undefined,
  uid: string | undefined,
  isAdminUser: boolean,
): 'buyer' | 'supplier' | 'admin' | null {
  if (!order || !uid) return null;
  if (order.buyerUid === uid) return 'buyer';
  if (order.supplierOwnerUid === uid) return 'supplier';
  if (isAdminUser) return 'admin';
  return null;
}

/**
 * Idempotent create-if-absent using a Firestore transaction.
 * Reopening an existing Trade Room NEVER resets stage, activeQuoteVersion,
 * disputeStatus, splitOrderTag, partialShipmentNote, participants, or createdAt.
 */
export async function ensureTradeRoom(
  order: EscrowOrder,
  actorUid: string,
): Promise<{ roomId: string; created: boolean }> {
  const roomId = deriveRoomIdForOrder(order.id);
  const roomRef = doc(db, 'trade_rooms', roomId);
  const auditRef = doc(db, 'trade_rooms', roomId, 'audit_events', `ev_init_${safeId(order.id)}`);

  const created = await runTransaction(db, async (tx) => {
    const snap = await tx.get(roomRef);
    if (snap.exists()) {
      return false;
    }

    tx.set(roomRef, {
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
      revisionNumber: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    tx.set(auditRef, {
      actorUid: safeId(actorUid),
      eventType: 'room_initialized',
      summary: `Room created for order ${order.orderCode.slice(0, 40)} (Sandbox mode)`,
      createdAt: serverTimestamp(),
    });
    return true;
  });

  return { roomId, created };
}

/**
 * Transactional update of room metadata/stage + revisionNumber optimistic concurrency check
 * + immutable audit event in a single Firestore transaction.
 */
export async function updateTradeRoomMeta(
  roomId: string,
  patch: Partial<
    Pick<
      TradeRoomRecord,
      'stage' | 'splitOrderTag' | 'partialShipmentNote' | 'activeQuoteVersion' | 'disputeStatus'
    >
  >,
  actorUid: string,
  auditSummary: string,
  options?: { eventType?: string; idempotencyKey?: string; expectedRevisionNumber?: number },
): Promise<{ revisionNumber: number }> {
  const safeRoomId = safeId(roomId);
  const roomRef = doc(db, 'trade_rooms', safeRoomId);
  const evId = options?.idempotencyKey
    ? safeId(options.idempotencyKey)
    : makeIdempotencyKey('ev_meta');
  const auditRef = doc(db, 'trade_rooms', safeRoomId, 'audit_events', evId);

  return await runTransaction(db, async (tx) => {
    const roomSnap = await tx.get(roomRef);
    if (!roomSnap.exists()) {
      throw new TradeRoomConflictError('ROOM_NOT_FOUND', 'Trade room does not exist.');
    }
    const roomData = roomSnap.data() as TradeRoomRecord;
    const currentRev = Number(roomData.revisionNumber ?? 0);
    if (
      options?.expectedRevisionNumber !== undefined &&
      options.expectedRevisionNumber !== currentRev
    ) {
      throw new TradeRoomConflictError(
        'CONCURRENCY_CONFLICT',
        `Trade room changed concurrently (expected rev ${options.expectedRevisionNumber}, current rev ${currentRev}). Please refresh and retry.`,
      );
    }
    const nextRev = currentRev + 1;
    tx.update(roomRef, {
      ...patch,
      revisionNumber: nextRev,
      updatedAt: serverTimestamp(),
    });
    tx.set(auditRef, {
      actorUid: safeId(actorUid),
      eventType: (options?.eventType || 'stage_or_meta_updated').slice(0, 60),
      summary: auditSummary.trim().slice(0, 380),
      createdAt: serverTimestamp(),
    });
    return { revisionNumber: nextRev };
  });
}

/**
 * Posts an immutable message using a deterministic idempotency key so retries never duplicate.
 */
export async function postTradeRoomMessage(
  roomId: string,
  senderUid: string,
  senderRole: 'buyer' | 'supplier' | 'admin',
  text: string,
  idempotencyKey?: string,
): Promise<string> {
  const clean = text.trim().slice(0, 1500);
  if (!clean) throw new Error('Message text cannot be empty.');
  const msgId = idempotencyKey ? safeId(idempotencyKey) : makeIdempotencyKey('msg');
  await setDoc(doc(db, 'trade_rooms', safeId(roomId), 'messages', msgId), {
    senderUid: safeId(senderUid),
    senderRole,
    text: clean,
    createdAt: serverTimestamp(),
  });
  return msgId;
}

/**
 * Transactionally inserts an immutable quote revision with:
 * 1) Genuine idempotency replay (same key + same payload returns original result with no duplicate).
 * 2) Conflicting payload rejection (same key + different payload throws IDEMPOTENCY_PAYLOAD_CONFLICT).
 * 3) Optimistic concurrency check on revisionNumber (throws CONCURRENCY_CONFLICT if stale).
 */
export async function addTradeRoomQuoteRevision(
  roomId: string,
  createdByUid: string,
  input: {
    version: string;
    unitPriceUsd: number;
    incoterm: Incoterm;
    leadDays: number;
    note: string;
    idempotencyKey?: string;
    expectedRevisionNumber?: number;
  },
): Promise<{ quoteId: string; idempotentReplay: boolean; revisionNumber: number }> {
  const safeRoomId = safeId(roomId);
  const price = Number(input.unitPriceUsd);
  if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) {
    throw new Error('Quote unit price must be between $0.01 and $1,000,000.');
  }
  const leadDays = Math.min(365, Math.max(1, Math.round(Number(input.leadDays) || 1)));
  const version = input.version.trim().slice(0, 20);
  const note = input.note.trim().slice(0, 240);
  const quoteId = input.idempotencyKey ? safeId(input.idempotencyKey) : makeIdempotencyKey('q');
  const auditId = `ev_${quoteId}`.slice(0, 96);
  const payloadFingerprint = computeQuotePayloadFingerprint({
    version,
    unitPriceUsd: price,
    incoterm: input.incoterm,
    leadDays,
    note,
  });

  const roomRef = doc(db, 'trade_rooms', safeRoomId);
  const quoteRef = doc(db, 'trade_rooms', safeRoomId, 'quotes', quoteId);
  const auditRef = doc(db, 'trade_rooms', safeRoomId, 'audit_events', auditId);

  return await runTransaction(db, async (tx) => {
    const [roomSnap, existingQuoteSnap] = await Promise.all([
      tx.get(roomRef),
      tx.get(quoteRef),
    ]);
    if (!roomSnap.exists()) {
      throw new TradeRoomConflictError('ROOM_NOT_FOUND', 'Trade room does not exist.');
    }
    const roomData = roomSnap.data() as TradeRoomRecord;
    const currentRev = Number(roomData.revisionNumber ?? 0);

    if (existingQuoteSnap.exists()) {
      const existingData = existingQuoteSnap.data() as TradeRoomQuoteRevision;
      const decision = evaluateIdempotentWrite(existingData.payloadFingerprint, payloadFingerprint);
      if (decision === 'replay') {
        return { quoteId, idempotentReplay: true, revisionNumber: currentRev };
      }
      throw new TradeRoomConflictError(
        'IDEMPOTENCY_PAYLOAD_CONFLICT',
        'Idempotency key was already used with a different quote payload.',
      );
    }

    if (
      input.expectedRevisionNumber !== undefined &&
      input.expectedRevisionNumber !== currentRev
    ) {
      throw new TradeRoomConflictError(
        'CONCURRENCY_CONFLICT',
        `Quote revision conflict (expected rev ${input.expectedRevisionNumber}, current rev ${currentRev}). Please refresh and resubmit.`,
      );
    }

    const nextRev = currentRev + 1;
    tx.set(quoteRef, {
      createdByUid: safeId(createdByUid),
      version,
      unitPriceUsd: price,
      incoterm: input.incoterm,
      leadDays,
      note,
      payloadFingerprint,
      createdAt: serverTimestamp(),
    });
    tx.update(roomRef, {
      activeQuoteVersion: version,
      revisionNumber: nextRev,
      updatedAt: serverTimestamp(),
    });
    tx.set(auditRef, {
      actorUid: safeId(createdByUid),
      eventType: 'quote_revised',
      summary: `Added quote ${version}: $${price.toFixed(2)} ${input.incoterm} (${leadDays}d) [rev ${nextRev}]`.slice(0, 380),
      createdAt: serverTimestamp(),
    });
    return { quoteId, idempotentReplay: false, revisionNumber: nextRev };
  });
}

export async function appendTradeRoomAudit(
  roomId: string,
  actorUid: string,
  eventType: string,
  summary: string,
  idempotencyKey?: string,
) {
  const evId = idempotencyKey ? safeId(idempotencyKey) : makeIdempotencyKey('ev');
  await setDoc(doc(db, 'trade_rooms', safeId(roomId), 'audit_events', evId), {
    actorUid: safeId(actorUid),
    eventType: eventType.slice(0, 60),
    summary: summary.trim().slice(0, 400),
    createdAt: serverTimestamp(),
  });
}

export function subscribeTradeRoom(
  roomId: string,
  onRoom: (room: TradeRoomRecord | null) => void,
  onError: (err: Error) => void,
) {
  return onSnapshot(
    doc(db, 'trade_rooms', safeId(roomId)),
    (snap) => onRoom(snap.exists() ? (snap.data() as TradeRoomRecord) : null),
    (err) => onError(err),
  );
}

/**
 * Queries the LATEST 50 messages descending, then reverses them for natural chronological
 * chat rendering while returning the oldest snapshot cursor for pagination.
 */
export function subscribeTradeRoomMessages(
  roomId: string,
  onPage: (page: TradeRoomMessagePage) => void,
  onError?: (err: Error) => void,
) {
  const q = query(
    collection(db, 'trade_rooms', safeId(roomId), 'messages'),
    orderBy('createdAt', 'desc'),
    limit(TRADE_ROOM_PAGE_SIZE),
  );
  return onSnapshot(
    q,
    (snap) => {
      const oldestCursor = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
      const items = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<TradeRoomMessage, 'id'>) }))
        .reverse();
      onPage({
        messages: items,
        oldestCursor,
        hasMore: snap.docs.length === TRADE_ROOM_PAGE_SIZE,
      });
    },
    (err) => onError?.(err),
  );
}

/**
 * Cursor-based pagination to load older messages strictly before `oldestCursor`.
 */
export async function loadOlderTradeRoomMessages(
  roomId: string,
  oldestCursor: QueryDocumentSnapshot,
): Promise<TradeRoomMessagePage> {
  const q = query(
    collection(db, 'trade_rooms', safeId(roomId), 'messages'),
    orderBy('createdAt', 'desc'),
    startAfter(oldestCursor),
    limit(TRADE_ROOM_PAGE_SIZE),
  );
  const snap = await getDocs(q);
  const nextCursor = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
  return {
    messages: snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TradeRoomMessage, 'id'>) }))
      .reverse(),
    oldestCursor: nextCursor,
    hasMore: snap.docs.length === TRADE_ROOM_PAGE_SIZE,
  };
}

export function subscribeTradeRoomQuotes(
  roomId: string,
  onQuotes: (quotes: TradeRoomQuoteRevision[]) => void,
  onError?: (err: Error) => void,
) {
  const q = query(
    collection(db, 'trade_rooms', safeId(roomId), 'quotes'),
    orderBy('createdAt', 'desc'),
    limit(20),
  );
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
  const q = query(
    collection(db, 'trade_rooms', safeId(roomId), 'audit_events'),
    orderBy('createdAt', 'desc'),
    limit(30),
  );
  return onSnapshot(
    q,
    (snap) =>
      onAudits(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TradeRoomAuditEvent, 'id'>) }))),
    (err) => onError?.(err),
  );
}
