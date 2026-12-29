/**
 * VietSource Global — Persisted Pilot Feedback, Explicit Cohort Registry & Accurate KPI Service
 *
 * Governance guarantees:
 * - Service Providers count DISTINCT provider organizations (not listing rows).
 * - Sourcing Partners count DISTINCT approved partner records (not pending/rejected rows).
 * - Pilot membership uses explicit persisted `/pilot_cohorts/{id}` records (never ID prefixes).
 * - Unavailable or unauthorized metrics return `actual: null` with `source: 'unavailable'`.
 */
import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isUsingSupabase } from '../lib/supabase';
import { sbCountRows, sbQueryDocs, sbUpdateDoc, sbUpsertDoc } from '../lib/supabaseDb';
import {
  canTransitionFeedbackStatus,
  countDistinctApprovedPartners,
  countDistinctServiceProviderOrgs,
  type PilotCohortRecord,
  type PilotFeedbackAuditEvent,
  type PilotFeedbackEntry,
  type PilotFeedbackStatus,
  type PilotMetricValue,
} from '../lib/pilotGovernance';

function tsToIso(val: unknown): string {
  if (val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

const DISTINCT_SCAN_CAP = 200;

export async function fetchPersistedPilotCollectionCounts(options: {
  isAdmin: boolean;
  isSignedIn: boolean;
}): Promise<{
  serviceProviders: PilotMetricValue;
  sourcingPartners: PilotMetricValue;
  rfqsTotal: PilotMetricValue;
  fetchedAtIso: string;
}> {
  const fetchedAtIso = new Date().toISOString();

  // Distinct service-provider organizations from publicly readable service_listings
  let serviceProviders: PilotMetricValue = {
    count: null,
    source: 'unavailable',
    note: 'Firestore service_listings unavailable',
  };
  try {
    const rows = isUsingSupabase()
      ? await sbQueryDocs<Record<string, unknown>>(['service_listings'], { limit: DISTINCT_SCAN_CAP })
      : (await getDocs(query(collection(db, 'service_listings'), limit(DISTINCT_SCAN_CAP)))).docs.map(
          (d) => d.data() as Record<string, unknown>,
        );
    const normalized = rows.map((data) => ({
      ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
      providerName: typeof data.providerName === 'string' ? data.providerName : '',
    }));
    const distinctOrgs = countDistinctServiceProviderOrgs(normalized);
    const cappedNote =
      rows.length >= DISTINCT_SCAN_CAP
        ? `distinct orgs (first ${DISTINCT_SCAN_CAP} listings)`
        : `distinct orgs across ${rows.length} listing(s)`;
    serviceProviders = {
      count: distinctOrgs,
      source: 'firestore_live',
      note: cappedNote,
    };
  } catch {
    serviceProviders = {
      count: null,
      source: 'unavailable',
      note: 'Permission denied or offline querying service_listings',
    };
  }

  // Distinct APPROVED sourcing partners (admin-only global query)
  let sourcingPartners: PilotMetricValue = {
    count: null,
    source: 'unavailable',
    note: 'Requires admin role for approved partner count',
  };
  if (options.isAdmin) {
    try {
      const rows: Record<string, unknown>[] = isUsingSupabase()
        ? await sbQueryDocs<Record<string, unknown>>(['partners'], {
            filters: [{ field: 'approvalStatus', op: '==', value: 'approved' }],
            limit: DISTINCT_SCAN_CAP,
          })
        : (
            await getDocs(
              query(
                collection(db, 'partners'),
                where('approvalStatus', '==', 'approved'),
                limit(DISTINCT_SCAN_CAP),
              ),
            )
          ).docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
      const normalized = rows.map((data) => ({
        id: String(data.id || ''),
        ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : '',
        approvalStatus: typeof data.approvalStatus === 'string' ? data.approvalStatus : '',
      }));
      const distinctApproved = countDistinctApprovedPartners(normalized);
      sourcingPartners = {
        count: distinctApproved,
        source: 'firestore_live',
        note:
          rows.length >= DISTINCT_SCAN_CAP
            ? `distinct approved partners (capped ${DISTINCT_SCAN_CAP})`
            : 'distinct approved sourcing partners (admin)',
      };
    } catch {
      sourcingPartners = {
        count: null,
        source: 'unavailable',
        note: 'Unable to query approved partners',
      };
    }
  }

  let rfqsTotal: PilotMetricValue = {
    count: null,
    source: 'unavailable',
    note: 'Sign in to aggregate RFQs',
  };
  if (options.isSignedIn) {
    try {
      const total = isUsingSupabase()
        ? await sbCountRows(['rfqs'])
        : (await getCountFromServer(collection(db, 'rfqs'))).data().count;
      rfqsTotal = {
        count: total,
        source: 'firestore_aggregate',
        note: isUsingSupabase() ? 'rfqs live postgres count' : 'rfqs live server count',
      };
    } catch {
      rfqsTotal = {
        count: null,
        source: 'unavailable',
        note: 'Unable to aggregate rfqs collection',
      };
    }
  }

  return { serviceProviders, sourcingPartners, rfqsTotal, fetchedAtIso };
}

export async function listPilotCohortRecords(options: {
  isAdmin: boolean;
  maxResults?: number;
}): Promise<{ records: PilotCohortRecord[]; available: boolean; note: string }> {
  if (!options.isAdmin) {
    return {
      records: [],
      available: false,
      note: 'Admin authorization required to view global pilot cohort registry.',
    };
  }
  try {
    const cap = Math.min(Math.max(options.maxResults || 100, 1), 200);
    const rawRows: Record<string, unknown>[] = isUsingSupabase()
      ? await sbQueryDocs<Record<string, unknown>>(['pilot_cohorts'], {
          orderBy: [{ field: 'joinedAt', direction: 'desc' }],
          limit: cap,
        })
      : (
          await getDocs(
            query(collection(db, 'pilot_cohorts'), orderBy('joinedAt', 'desc'), limit(cap)),
          )
        ).docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
    const records: PilotCohortRecord[] = rawRows.map((data) => ({
      id: String(data.id || ''),
      pilotCohortId: String(data.pilotCohortId || ''),
      organizationId: String(data.organizationId || ''),
      participantType: (data.participantType as PilotCohortRecord['participantType']) || 'supplier',
      invitationStatus: (data.invitationStatus as PilotCohortRecord['invitationStatus']) || 'invited',
      approvalStatus: (data.approvalStatus as PilotCohortRecord['approvalStatus']) || 'pending',
      joinedAtIso: tsToIso(data.joinedAt),
      active: Boolean(data.active),
      dataProvenance: (data.dataProvenance as PilotCohortRecord['dataProvenance']) || 'pilot_cohort',
      verificationStatus:
        (data.verificationStatus as PilotCohortRecord['verificationStatus']) || 'pending_verification',
      authorizedAdminUid: String(data.authorizedAdminUid || ''),
      persisted: true,
    }));
    return {
      records,
      available: true,
      note: `${records.length} explicit persisted cohort record(s) loaded.`,
    };
  } catch {
    return {
      records: [],
      available: false,
      note: 'Pilot cohort registry unavailable (offline or missing index/permissions).',
    };
  }
}

export async function createPilotCohortRecord(
  record: PilotCohortRecord,
  adminUid: string,
): Promise<PilotCohortRecord> {
  const payload = {
    id: record.id,
    pilotCohortId: record.pilotCohortId,
    organizationId: record.organizationId,
    participantType: record.participantType,
    invitationStatus: record.invitationStatus,
    approvalStatus: record.approvalStatus,
    active: record.active,
    dataProvenance: record.dataProvenance,
    verificationStatus: record.verificationStatus,
    authorizedAdminUid: adminUid,
  };
  if (isUsingSupabase()) {
    await sbUpsertDoc(['pilot_cohorts', record.id], {
      ...payload,
      joinedAt: new Date().toISOString(),
    });
  } else {
    await setDoc(doc(db, 'pilot_cohorts', record.id), {
      ...payload,
      joinedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  return {
    ...record,
    authorizedAdminUid: adminUid,
    persisted: true,
  };
}

export async function listPilotFeedbackEntries(options: {
  uid: string;
  isAdmin: boolean;
  maxResults?: number;
}): Promise<PilotFeedbackEntry[]> {
  const cap = Math.min(Math.max(options.maxResults || 30, 1), 100);
  const rawRows: Record<string, unknown>[] = isUsingSupabase()
    ? await sbQueryDocs<Record<string, unknown>>(['pilot_feedback'], {
        filters: options.isAdmin
          ? []
          : [{ field: 'reporterUid', op: '==', value: options.uid }],
        orderBy: [{ field: 'createdAt', direction: 'desc' }],
        limit: cap,
      })
    : (
        await getDocs(
          options.isAdmin
            ? query(collection(db, 'pilot_feedback'), orderBy('createdAt', 'desc'), limit(cap))
            : query(
                collection(db, 'pilot_feedback'),
                where('reporterUid', '==', options.uid),
                orderBy('createdAt', 'desc'),
                limit(cap),
              ),
        )
      ).docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));

  return rawRows.map((data) => ({
    id: String(data.id || ''),
    orgId: String(data.orgId || 'personal'),
    reporterUid: String(data.reporterUid || ''),
    category: (data.category as PilotFeedbackEntry['category']) || 'workflow',
    severity: (data.severity as PilotFeedbackEntry['severity']) || 'medium',
    module: String(data.affectedModule || data.module || ''),
    summary: String(data.description || data.summary || ''),
    attachmentUrl: typeof data.attachmentUrl === 'string' ? data.attachmentUrl : '',
    status: (data.status as PilotFeedbackStatus) || 'submitted',
    assignedOperatorUid: typeof data.assignedOperatorUid === 'string' ? data.assignedOperatorUid : '',
    resolution: typeof data.resolution === 'string' ? data.resolution : '',
    auditHistory: Array.isArray(data.auditHistory)
      ? (data.auditHistory as PilotFeedbackAuditEvent[])
      : [],
    createdAtIso: tsToIso(data.createdAt),
    updatedAtIso: tsToIso(data.updatedAt),
    persisted: true,
  }));
}

export async function createPilotFeedbackEntry(
  entry: PilotFeedbackEntry,
  authenticatedUid: string,
): Promise<PilotFeedbackEntry> {
  const payload = {
    id: entry.id,
    orgId: entry.orgId,
    reporterUid: authenticatedUid,
    category: entry.category,
    severity: entry.severity,
    affectedModule: entry.module.slice(0, 80),
    description: entry.summary.slice(0, 1000),
    attachmentUrl: (entry.attachmentUrl || '').slice(0, 500),
    status: 'submitted' as const,
    assignedOperatorUid: '',
    resolution: '',
    auditHistory: [
      {
        at: new Date().toISOString(),
        actorUid: authenticatedUid,
        action: 'submitted',
        note: `Created (${entry.category}/${entry.severity})`,
      },
    ],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isUsingSupabase()) {
    await sbUpsertDoc(['pilot_feedback', entry.id], {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } else {
    await setDoc(doc(db, 'pilot_feedback', entry.id), payload);
  }
  return {
    ...entry,
    reporterUid: authenticatedUid,
    status: 'submitted',
    persisted: true,
    auditHistory: payload.auditHistory,
  };
}

export async function transitionPilotFeedbackStatus(params: {
  entry: PilotFeedbackEntry;
  nextStatus: PilotFeedbackStatus;
  actorUid: string;
  assignedOperatorUid?: string;
  resolution?: string;
}): Promise<PilotFeedbackEntry> {
  const { entry, nextStatus, actorUid } = params;
  if (!canTransitionFeedbackStatus(entry.status, nextStatus)) {
    throw new Error(`Invalid feedback status transition: ${entry.status} -> ${nextStatus}`);
  }

  const nextAudit: PilotFeedbackAuditEvent[] = [
    ...entry.auditHistory.slice(-19),
    {
      at: new Date().toISOString(),
      actorUid,
      action: `status:${nextStatus}`,
      note: (params.resolution || `Transitioned ${entry.status} -> ${nextStatus}`).slice(0, 200),
    },
  ];

  const assigned = (params.assignedOperatorUid ?? entry.assignedOperatorUid ?? '').slice(0, 64);
  const resText = (params.resolution ?? entry.resolution ?? '').slice(0, 800);

  if (isUsingSupabase()) {
    await sbUpdateDoc(['pilot_feedback', entry.id], {
      status: nextStatus,
      assignedOperatorUid: assigned,
      resolution: resText,
      auditHistory: nextAudit,
    });
  } else {
    await updateDoc(doc(db, 'pilot_feedback', entry.id), {
      status: nextStatus,
      assignedOperatorUid: assigned,
      resolution: resText,
      auditHistory: nextAudit,
      updatedAt: serverTimestamp(),
    });
  }

  return {
    ...entry,
    status: nextStatus,
    assignedOperatorUid: assigned,
    resolution: resText,
    auditHistory: nextAudit,
    updatedAtIso: new Date().toISOString(),
    persisted: true,
  };
}
