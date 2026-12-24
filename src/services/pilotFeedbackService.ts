/**
 * VietSource Global — Persisted Pilot Feedback & Accurate Pilot Metric Aggregation Service
 *
 * Uses Firestore `getCountFromServer` for accurate aggregate KPIs (never hardcoding 0
 * when a count is unavailable or unauthorized), and persists pilot feedback records
 * into `/pilot_feedback/{feedbackId}` with strict lifecycle & tenant isolation.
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
import {
  canTransitionFeedbackStatus,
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

  // service_listings is publicly readable in firestore.rules
  let serviceProviders: PilotMetricValue = {
    count: null,
    source: 'unavailable',
    note: 'Firestore service_listings aggregate unavailable',
  };
  try {
    const snap = await getCountFromServer(collection(db, 'service_listings'));
    serviceProviders = {
      count: snap.data().count,
      source: 'firestore_aggregate',
      note: 'service_listings live server count',
    };
  } catch {
    serviceProviders = {
      count: null,
      source: 'unavailable',
      note: 'Permission denied or offline querying service_listings',
    };
  }

  // partners requires authenticated owner or admin in firestore.rules
  let sourcingPartners: PilotMetricValue = {
    count: null,
    source: 'unavailable',
    note: 'Requires admin role for global partner count',
  };
  if (options.isAdmin) {
    try {
      const snap = await getCountFromServer(collection(db, 'partners'));
      sourcingPartners = {
        count: snap.data().count,
        source: 'firestore_aggregate',
        note: 'partners live server count (admin)',
      };
    } catch {
      sourcingPartners = {
        count: null,
        source: 'unavailable',
        note: 'Unable to aggregate partners collection',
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
      const snap = await getCountFromServer(collection(db, 'rfqs'));
      rfqsTotal = {
        count: snap.data().count,
        source: 'firestore_aggregate',
        note: 'rfqs live server count',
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

export async function listPilotFeedbackEntries(options: {
  uid: string;
  isAdmin: boolean;
  maxResults?: number;
}): Promise<PilotFeedbackEntry[]> {
  const cap = Math.min(Math.max(options.maxResults || 30, 1), 100);
  const colRef = collection(db, 'pilot_feedback');
  const q = options.isAdmin
    ? query(colRef, orderBy('createdAt', 'desc'), limit(cap))
    : query(colRef, where('reporterUid', '==', options.uid), orderBy('createdAt', 'desc'), limit(cap));

  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: String(data.id || d.id),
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
    };
  });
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

  await setDoc(doc(db, 'pilot_feedback', entry.id), payload);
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

  await updateDoc(doc(db, 'pilot_feedback', entry.id), {
    status: nextStatus,
    assignedOperatorUid: assigned,
    resolution: resText,
    auditHistory: nextAudit,
    updatedAt: serverTimestamp(),
  });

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
