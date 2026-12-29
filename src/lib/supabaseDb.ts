/**
 * VietSource Global — Real Supabase PostgreSQL Data Layer (SMP15)
 *
 * Maps VietSource domain operations directly to PostgreSQL tables, RLS policies,
 * atomic RPC functions, and Supabase Realtime postgres_changes subscriptions.
 * Keeps full relational columns in sync with structured jsonb payload so zero
 * business fields or security constraints are lost.
 */
import { ACTIVE_APP_ENV, getSupabaseClient } from './supabase';

export type WhereOp = '==' | '!=' | '>' | '>=' | '<' | '<=' | 'array-contains' | 'in';

export interface DbFilter {
  field: string;
  op: WhereOp;
  value: unknown;
}

export interface DbOrder {
  field: string;
  direction?: 'asc' | 'desc';
}

export interface DbQueryOptions {
  filters?: DbFilter[];
  orderBy?: DbOrder[];
  limit?: number;
  cursorIso?: string;
}

const COLLECTION_TABLE_MAP: Readonly<Record<string, string>> = {
  users: 'users',
  admins: 'admins',
  suppliers: 'suppliers',
  products: 'products',
  rfqs: 'rfqs',
  orders: 'orders',
  qc_inspections: 'qc_inspections',
  inquiries: 'inquiries',
  factory_tours: 'factory_tours',
  group_buys: 'group_buys',
  dropship_listings: 'dropship_listings',
  credit_lines: 'credit_lines',
  supplier_watchlist: 'supplier_watchlist',
  rfq_matches: 'rfq_matches',
  reverse_auctions: 'reverse_auctions',
  lcl_pools: 'lcl_pools',
  product_passports: 'product_passports',
  bonded_inventory: 'bonded_inventory',
  invoice_factorings: 'invoice_factorings',
  blanket_orders: 'blanket_orders',
  compliance_certs: 'compliance_certs',
  trade_rooms: 'trade_rooms',
  service_listings: 'service_listings',
  sourcing_requests: 'sourcing_requests',
  organizations: 'organizations',
  procurement_requisitions: 'procurement_requisitions',
  service_orders: 'service_orders',
  partners: 'partners',
  partner_referrals: 'partner_referrals',
  commission_ledger: 'commission_ledger',
  import_batches: 'import_batches',
  pilot_feedback: 'pilot_feedback',
  pilot_cohorts: 'pilot_cohorts',
};

const SUBCOLLECTION_TABLE_MAP: Readonly<Record<string, { table: string; parentColumn: string }>> = {
  'suppliers/staff': { table: 'supplier_staff', parentColumn: 'supplier_id' },
  'rfqs/quotes': { table: 'rfq_quotes', parentColumn: 'rfq_id' },
  'inquiries/messages': { table: 'inquiry_messages', parentColumn: 'inquiry_id' },
  'reverse_auctions/bids': { table: 'reverse_auction_bids', parentColumn: 'auction_id' },
  'lcl_pools/bookings': { table: 'lcl_bookings', parentColumn: 'pool_id' },
  'trade_rooms/messages': { table: 'trade_room_messages', parentColumn: 'room_id' },
  'trade_rooms/quotes': { table: 'trade_room_quotes', parentColumn: 'room_id' },
  'trade_rooms/audit_events': { table: 'trade_room_audit_events', parentColumn: 'room_id' },
  'organizations/members': { table: 'organization_members', parentColumn: 'org_id' },
};

const RELATIONAL_FIELD_COLUMNS: Readonly<Record<string, string>> = {
  id: 'id',
  uid: 'uid',
  email: 'email',
  displayName: 'display_name',
  companyName: 'company_name',
  country: 'country',
  phone: 'phone',
  role: 'role',
  supplierId: 'supplier_id',
  ownerUid: 'owner_uid',
  supplierOwnerUid: 'supplier_owner_uid',
  buyerUid: 'buyer_uid',
  creatorUid: 'creator_uid',
  resellerUid: 'reseller_uid',
  senderUid: 'sender_uid',
  issuerUid: 'issuer_uid',
  createdByUid: 'created_by_uid',
  actorUid: 'actor_uid',
  requesterUid: 'requester_uid',
  reporterUid: 'reporter_uid',
  partnerOwnerUid: 'partner_owner_uid',
  referredOwnerUid: 'referred_owner_uid',
  providerOwnerUid: 'provider_owner_uid',
  authorizedAdminUid: 'authorized_admin_uid',
  memberUid: 'member_uid',
  memberUids: 'member_uids',
  orgId: 'org_id',
  orderId: 'order_id',
  orderCode: 'order_code',
  rfqId: 'rfq_id',
  inquiryId: 'inquiry_id',
  auctionId: 'auction_id',
  poolId: 'pool_id',
  roomId: 'room_id',
  mainCategory: 'main_category',
  category: 'category',
  channel: 'channel',
  province: 'province',
  title: 'title',
  name: 'name',
  status: 'status',
  tier: 'tier',
  escrowStatus: 'escrow_status',
  approvalStatus: 'approval_status',
  financialMode: 'financial_mode',
  payoutMode: 'payout_mode',
  requestKind: 'request_kind',
  departmentRole: 'department_role',
  staffEmail: 'staff_email',
  stage: 'stage',
  revisionNumber: 'revision_number',
  idempotencyKey: 'idempotency_key',
  payloadFingerprint: 'payload_fingerprint',
  verifiedByAdmin: 'verified_by_admin',
  dedupeKey: 'dedupe_key',
  eventType: 'event_type',
  membershipDurationMonths: 'membership_duration_months',
  membershipExpiresAt: 'membership_expires_at',
  grantedBy: 'granted_by',
  joinedAt: 'joined_at',
  acceptedAt: 'accepted_at',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
};

const TABLE_COLUMNS: Readonly<Record<string, readonly string[]>> = {
  users: ['id', 'uid', 'email', 'display_name', 'company_name', 'country', 'phone', 'role', 'supplier_id', 'app_env'],
  admins: ['id', 'uid', 'email', 'granted_by'],
  suppliers: ['id', 'owner_uid', 'company_name', 'province', 'main_category', 'status', 'tier', 'membership_duration_months', 'membership_expires_at', 'app_env'],
  supplier_staff: ['id', 'supplier_id', 'owner_uid', 'staff_email', 'department_role', 'status', 'app_env'],
  products: ['id', 'supplier_id', 'supplier_owner_uid', 'title', 'category', 'channel', 'status', 'app_env'],
  rfqs: ['id', 'buyer_uid', 'title', 'category', 'status', 'app_env'],
  rfq_quotes: ['id', 'rfq_id', 'supplier_id', 'supplier_owner_uid', 'status', 'app_env'],
  orders: ['id', 'order_code', 'buyer_uid', 'supplier_id', 'supplier_owner_uid', 'status', 'escrow_status', 'app_env'],
  qc_inspections: ['id', 'order_id', 'buyer_uid', 'supplier_id', 'supplier_owner_uid', 'status', 'app_env'],
  inquiries: ['id', 'buyer_uid', 'supplier_id', 'supplier_owner_uid', 'status', 'app_env'],
  inquiry_messages: ['id', 'inquiry_id', 'sender_uid', 'app_env'],
  factory_tours: ['id', 'buyer_uid', 'supplier_id', 'supplier_owner_uid', 'status', 'app_env'],
  group_buys: ['id', 'creator_uid', 'status', 'app_env'],
  dropship_listings: ['id', 'reseller_uid', 'app_env'],
  credit_lines: ['id', 'buyer_uid', 'status', 'app_env'],
  supplier_watchlist: ['id', 'buyer_uid', 'supplier_id', 'app_env'],
  rfq_matches: ['id', 'rfq_id', 'buyer_uid', 'supplier_owner_uid', 'status', 'app_env'],
  reverse_auctions: ['id', 'buyer_uid', 'status', 'app_env'],
  reverse_auction_bids: ['id', 'auction_id', 'supplier_owner_uid', 'app_env'],
  lcl_pools: ['id', 'creator_uid', 'status', 'app_env'],
  lcl_bookings: ['id', 'pool_id', 'buyer_uid', 'app_env'],
  product_passports: ['id', 'issuer_uid', 'supplier_id', 'app_env'],
  bonded_inventory: ['id', 'supplier_owner_uid', 'supplier_id', 'status', 'app_env'],
  invoice_factorings: ['id', 'order_id', 'supplier_owner_uid', 'status', 'app_env'],
  blanket_orders: ['id', 'buyer_uid', 'supplier_owner_uid', 'status', 'app_env'],
  compliance_certs: ['id', 'supplier_owner_uid', 'supplier_id', 'status', 'app_env'],
  trade_rooms: ['id', 'order_id', 'buyer_uid', 'supplier_owner_uid', 'stage', 'financial_mode', 'revision_number', 'app_env'],
  trade_room_messages: ['id', 'room_id', 'sender_uid', 'idempotency_key', 'app_env'],
  trade_room_quotes: ['id', 'room_id', 'created_by_uid', 'payload_fingerprint', 'app_env'],
  trade_room_audit_events: ['id', 'room_id', 'actor_uid', 'event_type', 'app_env'],
  service_listings: ['id', 'owner_uid', 'verified_by_admin', 'app_env'],
  sourcing_requests: ['id', 'owner_uid', 'request_kind', 'status', 'app_env'],
  organizations: ['id', 'owner_uid', 'name', 'status', 'member_uids', 'app_env'],
  organization_members: ['id', 'org_id', 'member_uid', 'email', 'role', 'status', 'app_env'],
  procurement_requisitions: ['id', 'org_id', 'requester_uid', 'status', 'app_env'],
  service_orders: ['id', 'buyer_uid', 'provider_owner_uid', 'stage', 'financial_mode', 'app_env'],
  partners: ['id', 'owner_uid', 'approval_status', 'app_env'],
  partner_referrals: ['id', 'partner_owner_uid', 'referred_owner_uid', 'dedupe_key', 'app_env'],
  commission_ledger: ['id', 'partner_owner_uid', 'payout_mode', 'status', 'app_env'],
  import_batches: ['id', 'org_id', 'owner_uid', 'status', 'app_env'],
  pilot_feedback: ['id', 'reporter_uid', 'org_id', 'status', 'app_env'],
  pilot_cohorts: ['id', 'authorized_admin_uid', 'app_env'],
};

const ENV_SCOPED_TABLES = new Set(
  Object.entries(TABLE_COLUMNS)
    .filter(([, cols]) => cols.includes('app_env'))
    .map(([tbl]) => tbl),
);

export function resolveTableTarget(pathSegments: string[]): {
  table: string;
  docId?: string;
  parentColumn?: string;
  parentId?: string;
} {
  if (pathSegments.length === 1 || pathSegments.length === 2) {
    const table = COLLECTION_TABLE_MAP[pathSegments[0]];
    if (!table) throw new Error(`Unsupported Supabase collection: ${pathSegments[0]}`);
    return { table, docId: pathSegments[1] };
  }
  if (pathSegments.length === 3 || pathSegments.length === 4) {
    const subKey = `${pathSegments[0]}/${pathSegments[2]}`;
    const sub = SUBCOLLECTION_TABLE_MAP[subKey];
    if (!sub) throw new Error(`Unsupported Supabase subcollection: ${subKey}`);
    return {
      table: sub.table,
      parentColumn: sub.parentColumn,
      parentId: pathSegments[1],
      docId: pathSegments[3],
    };
  }
  throw new Error(`Unsupported Supabase path depth: ${pathSegments.join('/')}`);
}

function serializePlainPayload(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue;
    // Strip Firestore serverTimestamp() sentinel objects if accidentally passed
    if (v && typeof v === 'object' && '_methodName' in (v as Record<string, unknown>)) {
      out[k] = new Date().toISOString();
    } else {
      out[k] = v;
    }
  }
  return out;
}

function buildRowForTable(
  table: string,
  docId: string,
  payload: Record<string, unknown>,
  extraParent?: { column: string; value: string },
): Record<string, unknown> {
  const cleanPayload = serializePlainPayload(payload);
  const allowedCols = new Set(TABLE_COLUMNS[table] || ['id']);
  const row: Record<string, unknown> = {
    id: docId,
    data: { ...cleanPayload, id: docId },
  };
  if (allowedCols.has('app_env')) {
    row.app_env = ACTIVE_APP_ENV;
  }
  if (extraParent && allowedCols.has(extraParent.column)) {
    row[extraParent.column] = extraParent.value;
  }
  for (const [camel, val] of Object.entries(cleanPayload)) {
    const col = RELATIONAL_FIELD_COLUMNS[camel];
    if (col && allowedCols.has(col) && col !== 'created_at' && col !== 'updated_at') {
      row[col] = val;
    }
  }
  return row;
}

function rowToDoc<T>(row: Record<string, unknown>): T {
  const data = (row.data && typeof row.data === 'object'
    ? row.data
    : {}) as Record<string, unknown>;
  return {
    ...data,
    id: String(row.id || data.id || ''),
    ...(row.created_at ? { createdAt: String(row.created_at) } : {}),
    ...(row.updated_at ? { updatedAt: String(row.updated_at) } : {}),
    ...(row.joined_at ? { joinedAt: String(row.joined_at) } : {}),
    ...(row.accepted_at ? { acceptedAt: String(row.accepted_at) } : {}),
  } as T;
}

function requireClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('SUPABASE_NOT_CONFIGURED: Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return client;
}

export async function sbGetDoc<T = Record<string, unknown>>(
  pathSegments: string[],
): Promise<T | null> {
  const client = requireClient();
  const { table, docId } = resolveTableTarget(pathSegments);
  if (!docId) throw new Error('sbGetDoc requires a document ID');
  const { data, error } = await client.from(table).select('*').eq('id', docId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return rowToDoc<T>(data as Record<string, unknown>);
}

export async function sbUpsertDoc(
  pathSegments: string[],
  payload: Record<string, unknown>,
): Promise<void> {
  const client = requireClient();
  const { table, docId, parentColumn, parentId } = resolveTableTarget(pathSegments);
  const id = docId || String(payload.id || '');
  if (!id) throw new Error(`sbUpsertDoc missing ID for table ${table}`);
  const row = buildRowForTable(
    table,
    id,
    payload,
    parentColumn && parentId ? { column: parentColumn, value: parentId } : undefined,
  );
  const { error } = await client.from(table).upsert(row, { onConflict: 'id' });
  if (error) throw error;
}

export async function sbUpdateDoc(
  pathSegments: string[],
  patch: Record<string, unknown>,
): Promise<void> {
  const client = requireClient();
  const { table, docId } = resolveTableTarget(pathSegments);
  if (!docId) throw new Error('sbUpdateDoc requires a document ID');

  const existing = await client.from(table).select('data').eq('id', docId).maybeSingle();
  if (existing.error) throw existing.error;
  const mergedData = {
    ...((existing.data?.data as Record<string, unknown>) || {}),
    ...serializePlainPayload(patch),
    id: docId,
  };
  const allowedCols = new Set(TABLE_COLUMNS[table] || ['id']);
  const updateRow: Record<string, unknown> = { data: mergedData };
  for (const [camel, val] of Object.entries(serializePlainPayload(patch))) {
    const col = RELATIONAL_FIELD_COLUMNS[camel];
    if (col && allowedCols.has(col) && col !== 'id' && col !== 'created_at' && col !== 'updated_at') {
      updateRow[col] = val;
    }
  }
  const { error } = await client.from(table).update(updateRow).eq('id', docId);
  if (error) throw error;
}

export async function sbDeleteDoc(pathSegments: string[]): Promise<void> {
  const client = requireClient();
  const { table, docId } = resolveTableTarget(pathSegments);
  if (!docId) throw new Error('sbDeleteDoc requires a document ID');
  const { error } = await client.from(table).delete().eq('id', docId);
  if (error) throw error;
}

export async function sbQueryDocs<T = Record<string, unknown>>(
  pathSegments: string[],
  options: DbQueryOptions = {},
): Promise<T[]> {
  const client = requireClient();
  const { table, parentColumn, parentId } = resolveTableTarget(pathSegments);
  let q = client.from(table).select('*');
  if (ENV_SCOPED_TABLES.has(table)) {
    q = q.eq('app_env', ACTIVE_APP_ENV);
  }
  if (parentColumn && parentId) {
    q = q.eq(parentColumn, parentId);
  }
  for (const f of options.filters || []) {
    const col = RELATIONAL_FIELD_COLUMNS[f.field];
    const target = col && (TABLE_COLUMNS[table] || []).includes(col) ? col : `data->>${f.field}`;
    switch (f.op) {
      case '==':
        q = q.eq(target, f.value);
        break;
      case '!=':
        q = q.neq(target, f.value);
        break;
      case '>':
        q = q.gt(target, f.value);
        break;
      case '>=':
        q = q.gte(target, f.value);
        break;
      case '<':
        q = q.lt(target, f.value);
        break;
      case '<=':
        q = q.lte(target, f.value);
        break;
      case 'array-contains':
        q = q.contains(target, [f.value]);
        break;
      case 'in':
        q = q.in(target, Array.isArray(f.value) ? f.value : [f.value]);
        break;
    }
  }
  for (const ord of options.orderBy || []) {
    const col = RELATIONAL_FIELD_COLUMNS[ord.field] || 'created_at';
    q = q.order(col, { ascending: ord.direction === 'asc' });
  }
  if (options.cursorIso) {
    q = q.lt('created_at', options.cursorIso);
  }
  if (options.limit) {
    q = q.limit(options.limit);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data || []).map((row) => rowToDoc<T>(row as Record<string, unknown>));
}

export async function sbCountRows(pathSegments: string[]): Promise<number> {
  const client = requireClient();
  const { table, parentColumn, parentId } = resolveTableTarget(pathSegments);
  let q = client.from(table).select('id', { count: 'exact', head: true });
  if (ENV_SCOPED_TABLES.has(table)) {
    q = q.eq('app_env', ACTIVE_APP_ENV);
  }
  if (parentColumn && parentId) {
    q = q.eq(parentColumn, parentId);
  }
  const { count, error } = await q;
  if (error) throw error;
  return count ?? 0;
}

export function sbSubscribeQuery<T = Record<string, unknown>>(
  pathSegments: string[],
  options: DbQueryOptions,
  onData: (rows: T[]) => void,
  onError?: (err: unknown) => void,
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    onData([]);
    return () => {};
  }
  let cancelled = false;
  const { table } = resolveTableTarget(pathSegments);

  const load = async () => {
    try {
      const rows = await sbQueryDocs<T>(pathSegments, options);
      if (!cancelled) onData(rows);
    } catch (err) {
      if (!cancelled && onError) onError(err);
    }
  };
  void load();

  const channelName = `vs_${table}_${Math.random().toString(36).slice(2, 8)}`;
  const channel = client
    .channel(channelName)
    .on('postgres_changes', { event: '*', schema: 'public', table }, () => {
      void load();
    })
    .subscribe();

  return () => {
    cancelled = true;
    void client.removeChannel(channel);
  };
}

export function sbSubscribeDoc<T = Record<string, unknown>>(
  pathSegments: string[],
  onData: (row: T | null) => void,
  onError?: (err: unknown) => void,
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    onData(null);
    return () => {};
  }
  let cancelled = false;
  const { table, docId } = resolveTableTarget(pathSegments);

  const load = async () => {
    try {
      const doc = await sbGetDoc<T>(pathSegments);
      if (!cancelled) onData(doc);
    } catch (err) {
      if (!cancelled && onError) onError(err);
    }
  };
  void load();

  const channelName = `vs_doc_${table}_${docId || 'x'}_${Math.random().toString(36).slice(2, 6)}`;
  const channel = client
    .channel(channelName)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table, ...(docId ? { filter: `id=eq.${docId}` } : {}) },
      () => {
        void load();
      },
    )
    .subscribe();

  return () => {
    cancelled = true;
    void client.removeChannel(channel);
  };
}

export async function sbRpc<T = unknown>(
  fnName: string,
  params: Record<string, unknown>,
): Promise<T> {
  const client = requireClient();
  const { data, error } = await client.rpc(fnName, params);
  if (error) throw error;
  return data as T;
}
