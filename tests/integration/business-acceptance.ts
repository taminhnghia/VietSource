/**
 * VietSource Global — Authenticated Business Acceptance & Persistence Suite (Emulator + CI)
 *
 * Runs against isolated Firebase Auth + Firestore emulators via:
 *   firebase emulators:exec --project demo-vietsource-test --only auth,firestore "bunx tsx tests/integration/business-acceptance.ts"
 *
 * Verifies real persisted records, cross-tenant isolation, lifecycle transitions,
 * Smart Trade Room concurrency/idempotency, pilot cohorts, and pilot feedback moderation.
 */
import fs from 'fs';
import path from 'path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

async function runBusinessAcceptanceSuite() {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: 'demo-vietsource-test',
    firestore: {
      rules: fs.readFileSync(rulesPath, 'utf8'),
    },
  });

  const results: { step: number; name: string; ok: boolean; err?: string }[] = [];
  const step = async (num: number, name: string, fn: () => Promise<unknown>) => {
    try {
      await fn();
      results.push({ step: num, name, ok: true });
      console.log(`  PASS [${num}] ${name}`);
    } catch (e) {
      const err = e instanceof Error ? e.message : String(e);
      results.push({ step: num, name, ok: false, err });
      console.error(`  FAIL [${num}] ${name}: ${err}`);
    }
  };

  try {
    const buyerDb = testEnv.authenticatedContext('buyerOrg1', { email: 'buyer1@pilot.test', email_verified: true }).firestore();
    const staffDb = testEnv.authenticatedContext('staffOrg1', { email: 'staff1@pilot.test', email_verified: true }).firestore();
    const supplierDb = testEnv.authenticatedContext('supOrg1', { email: 'sup1@pilot.test', email_verified: true }).firestore();
    const adminDb = testEnv.authenticatedContext('adminOps', { email: 'taminhnghia.com@gmail.com', email_verified: true }).firestore();
    const formerAdminDb = testEnv.authenticatedContext('formerAdminOps', { email: 'roarcoffee.vn@gmail.com', email_verified: true }).firestore();

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const ts = serverTimestamp();
      await setDoc(doc(db, 'organizations', 'org_pilot_1'), {
        id: 'org_pilot_1', ownerUid: 'buyerOrg1', name: 'Pilot Buyer Org',
        orgType: 'enterprise_buyer', memberUids: ['buyerOrg1'],
        approvalThresholdUsd: 5000, budgetTotalUsd: 50000,
        status: 'active', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'organizations', 'org_pilot_1', 'members', 'mem_staff1'), {
        id: 'mem_staff1', orgId: 'org_pilot_1', ownerUid: 'buyerOrg1',
        email: 'staff1@pilot.test', role: 'procurement_lead', status: 'invited',
        createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'suppliers', 'sup_pilot_1'), {
        id: 'sup_pilot_1', ownerUid: 'supOrg1', companyName: 'Pilot Coffee Co',
        province: 'Lam Dong', industrialZone: '', mainCategory: 'agri_coffee',
        exportPorts: ['Cat Lai'], certifications: [], oemOdm: false, retailEnabled: false,
        yearEstablished: 2020, employeeRange: '10-50', annualExportUsd: '$500K',
        responseRatePct: 95, status: 'pending_verification', tier: 'standard',
        description: 'Authorized pilot record', coverImage: '/icon.svg',
        createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'trade_rooms', 'room_biz_1'), {
        id: 'room_biz_1', orderId: 'ord_biz_1', orderCode: 'VS-BIZ-001',
        buyerUid: 'buyerOrg1', buyerName: 'Pilot Buyer',
        supplierId: 'sup_pilot_1', supplierOwnerUid: 'supOrg1', supplierName: 'Pilot Coffee Co',
        stage: 'rfq', financialMode: 'sandbox_disabled',
        splitOrderTag: '', partialShipmentNote: '', activeQuoteVersion: 'v1.0',
        disputeStatus: 'none', revisionNumber: 1,
        createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'pilot_feedback', 'fb_biz_1'), {
        id: 'fb_biz_1', orgId: 'org_pilot_1', reporterUid: 'buyerOrg1',
        category: 'workflow', severity: 'medium', affectedModule: 'SmartTradeRoom',
        description: 'Initial pilot acceptance feedback check.',
        attachmentUrl: '', status: 'submitted', assignedOperatorUid: '', resolution: '',
        auditHistory: [{ at: '2026-12-24T00:00:00Z', actorUid: 'buyerOrg1', action: 'submitted', note: 'Seed' }],
        createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'rfqs', 'rfq_biz_1'), {
        id: 'rfq_biz_1', buyerUid: 'buyerOrg1', buyerName: 'Pilot Buyer',
        title: 'Robusta 20T FOB', category: 'agri_coffee', quantity: 20, unit: 'tons',
        targetPriceUsd: 4200, incoterm: 'FOB', destinationCountry: 'DE',
        status: 'open', quotesCount: 0, createdAt: ts, updatedAt: ts,
      });
    });

    await step(1, 'Buyer org persists and is readable by owner', () =>
      assertSucceeds(getDoc(doc(buyerDb, 'organizations', 'org_pilot_1'))));
    await step(2, 'Cross-tenant supplier cannot read buyer org', () =>
      assertFails(getDoc(doc(supplierDb, 'organizations', 'org_pilot_1'))));
    await step(3, 'Supplier onboarding record isolated before verification', () =>
      assertFails(getDoc(doc(buyerDb, 'suppliers', 'sup_pilot_1'))));
    await step(4, 'Admin approves supplier onboarding record', () =>
      assertSucceeds(updateDoc(doc(adminDb, 'suppliers', 'sup_pilot_1'), {
        status: 'verified', updatedAt: serverTimestamp(),
      })));
    await step(5, 'Verified supplier is now publicly readable', () =>
      assertSucceeds(getDoc(doc(buyerDb, 'suppliers', 'sup_pilot_1'))));
    await step(6, 'Owner creates procurement requisition inside active org', () =>
      assertSucceeds(setDoc(doc(buyerDb, 'procurement_requisitions', 'prq_biz_1'), {
        id: 'prq_biz_1', orgId: 'org_pilot_1', requesterUid: 'buyerOrg1',
        title: 'Q1 Coffee Restock', department: 'Sourcing', budgetUsd: 12000,
        currency: 'USD', status: 'draft', linesCount: 1, splitAwardEnabled: false,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await step(7, 'Cross-tenant supplier blocked from injecting requisition', () =>
      assertFails(setDoc(doc(supplierDb, 'procurement_requisitions', 'prq_evil_1'), {
        id: 'prq_evil_1', orgId: 'org_pilot_1', requesterUid: 'supOrg1',
        title: 'Evil', department: 'X', budgetUsd: 100, currency: 'USD',
        status: 'draft', linesCount: 1, splitAwardEnabled: false,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await step(8, 'Smart Trade Room transactional revisionNumber increment succeeds', () =>
      assertSucceeds(
        runTransaction(buyerDb, async (tx) => {
          const ref = doc(buyerDb, 'trade_rooms', 'room_biz_1');
          const snap = await tx.get(ref);
          const rev = Number(snap.data()?.revisionNumber || 0);
          tx.update(ref, { stage: 'negotiation', revisionNumber: rev + 1, updatedAt: serverTimestamp() });
        }),
      ));
    await step(9, 'Stale Smart Trade Room revisionNumber update rejected', () =>
      assertFails(updateDoc(doc(buyerDb, 'trade_rooms', 'room_biz_1'), {
        stage: 'sample', revisionNumber: 1, updatedAt: serverTimestamp(),
      })));
    await step(10, 'Service order enforces sandbox_disabled financial lock', () =>
      assertSucceeds(setDoc(doc(buyerDb, 'service_orders', 'so_biz_1'), {
        id: 'so_biz_1', buyerUid: 'buyerOrg1', providerOwnerUid: 'supOrg1',
        stage: 'requested', financialMode: 'sandbox_disabled', estimatedFeeUsd: 180,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await step(11, 'Partner self-referral blocked', () =>
      assertFails(setDoc(doc(supplierDb, 'partner_referrals', 'ref_self_biz'), {
        id: 'ref_self_biz', partnerOwnerUid: 'supOrg1', referredOwnerUid: 'supOrg1',
        status: 'registered', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await step(12, 'Admin registers explicit persisted pilot cohort record', () =>
      assertSucceeds(setDoc(doc(adminDb, 'pilot_cohorts', 'coh_biz_1'), {
        id: 'coh_biz_1', pilotCohortId: 'v59_controlled', organizationId: 'sup_pilot_1',
        participantType: 'supplier', invitationStatus: 'accepted', approvalStatus: 'approved',
        active: true, dataProvenance: 'pilot_cohort', verificationStatus: 'verified',
        authorizedAdminUid: 'adminOps', joinedAt: serverTimestamp(),
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await step(13, 'Non-admin cannot read another user pilot feedback', () =>
      assertFails(getDoc(doc(staffDb, 'pilot_feedback', 'fb_biz_1'))));
    await step(14, 'Admin transitions pilot feedback submitted -> reviewed with audit event', () =>
      assertSucceeds(updateDoc(doc(adminDb, 'pilot_feedback', 'fb_biz_1'), {
        status: 'reviewed',
        assignedOperatorUid: 'adminOps',
        resolution: 'Triaged during V5.9 business acceptance run.',
        auditHistory: [
          { at: '2026-12-24T00:00:00Z', actorUid: 'buyerOrg1', action: 'submitted', note: 'Seed' },
          { at: '2026-12-24T01:00:00Z', actorUid: 'adminOps', action: 'status:reviewed', note: 'Triaged' },
        ],
        updatedAt: serverTimestamp(),
      })));
    await step(15, 'Non-admin supplier cannot mutate pilot feedback lifecycle', () =>
      assertFails(updateDoc(doc(supplierDb, 'pilot_feedback', 'fb_biz_1'), {
        status: 'closed', updatedAt: serverTimestamp(),
      })));
    await step(16, 'Invited member self-accepts organization invitation (invited -> active)', () =>
      assertSucceeds(updateDoc(doc(staffDb, 'organizations', 'org_pilot_1', 'members', 'mem_staff1'), {
        status: 'active',
        memberUid: 'staffOrg1',
        acceptedAt: serverTimestamp(),
      })));
    await step(17, 'Authorized supplier records immutable Smart Trade Room quote version', () =>
      assertSucceeds(setDoc(doc(supplierDb, 'trade_rooms', 'room_biz_1', 'quotes', 'q_biz_v1'), {
        createdByUid: 'supOrg1',
        version: 'v1.0',
        unitPriceUsd: 4150,
        leadDays: 21,
        incoterm: 'FOB',
        payloadFingerprint: 'fp_v1_robusta_4150_fob',
        createdAt: serverTimestamp(),
      })));
    await step(18, 'Cross-tenant outsider cannot inject quote revision into trade room', () =>
      assertFails(setDoc(doc(staffDb, 'trade_rooms', 'room_biz_1', 'quotes', 'q_evil'), {
        createdByUid: 'staffOrg1',
        version: 'v2.0',
        unitPriceUsd: 1,
        leadDays: 1,
        incoterm: 'FOB',
        payloadFingerprint: 'fp_evil_injection',
        createdAt: serverTimestamp(),
      })));
    await step(19, 'Org owner creates CSV import audit batch and performs authorized rollback', async () => {
      await assertSucceeds(setDoc(doc(buyerDb, 'import_batches', 'imp_biz_1'), {
        id: 'imp_biz_1',
        orgId: 'org_pilot_1',
        ownerUid: 'buyerOrg1',
        importedCount: 5,
        duplicateCount: 1,
        sanitizedCount: 0,
        averageQualityScore: 94,
        status: 'committed',
        provenance: 'sandbox',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }));
      await assertSucceeds(updateDoc(doc(buyerDb, 'import_batches', 'imp_biz_1'), {
        status: 'rolled_back',
        updatedAt: serverTimestamp(),
      }));
    });
    await step(20, 'Cross-tenant supplier blocked from rolling back foreign CSV import batch', () =>
      assertFails(updateDoc(doc(supplierDb, 'import_batches', 'imp_biz_1'), {
        status: 'rolled_back',
        updatedAt: serverTimestamp(),
      })));
    await step(21, 'Owner lists organizations via ownerUid equality query', async () => {
      const snap = await assertSucceeds(
        getDocs(query(collection(buyerDb, 'organizations'), where('ownerUid', '==', 'buyerOrg1'))),
      );
      if (!snap.docs.some((d) => d.id === 'org_pilot_1')) {
        throw new Error('Expected org_pilot_1 in ownerUid list query');
      }
    });
    await step(22, 'Owner lists organizations via memberUids array-contains query', async () => {
      const snap = await assertSucceeds(
        getDocs(
          query(collection(buyerDb, 'organizations'), where('memberUids', 'array-contains', 'buyerOrg1')),
        ),
      );
      if (!snap.docs.some((d) => d.id === 'org_pilot_1')) {
        throw new Error('Expected org_pilot_1 in memberUids array-contains list query');
      }
    });
    await step(23, 'Cross-tenant supplier denied organizations ownerUid list query', () =>
      assertFails(
        getDocs(query(collection(supplierDb, 'organizations'), where('ownerUid', '==', 'buyerOrg1'))),
      ));
    await step(24, 'Atomic writeBatch creates organization + owner membership via getAfter()', async () => {
      const batch = writeBatch(buyerDb);
      batch.set(doc(buyerDb, 'organizations', 'org_atomic_1'), {
        id: 'org_atomic_1',
        ownerUid: 'buyerOrg1',
        name: 'Atomic Batch Export Org',
        orgType: 'buyer_enterprise',
        country: 'Vietnam',
        verificationStatus: 'unverified_demo',
        status: 'active',
        departments: ['Procurement'],
        branches: ['HQ'],
        memberUids: ['buyerOrg1'],
        approvalThresholdUsd: 10000,
        budgetTotalUsd: 100000,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(buyerDb, 'organizations', 'org_atomic_1', 'members', 'buyerOrg1'), {
        email: 'buyer1@pilot.test',
        role: 'owner',
        status: 'active',
        memberUid: 'buyerOrg1',
        acceptedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
      await assertSucceeds(batch.commit());
    });
    await step(25, 'Owner blocked from self-escalating org verificationStatus or reassigning ownerUid', async () => {
      await assertFails(
        updateDoc(doc(buyerDb, 'organizations', 'org_atomic_1'), {
          verificationStatus: 'verified',
          updatedAt: serverTimestamp(),
        }),
      );
      await assertFails(
        updateDoc(doc(buyerDb, 'organizations', 'org_atomic_1'), {
          ownerUid: 'supOrg1',
          updatedAt: serverTimestamp(),
        }),
      );
    });
    await step(26, 'Revoked member cannot read org or member record via email fallback or list query', async () => {
      await assertSucceeds(
        updateDoc(doc(buyerDb, 'organizations', 'org_pilot_1', 'members', 'mem_staff1'), {
          status: 'revoked',
        }),
      );
      await assertFails(getDoc(doc(staffDb, 'organizations', 'org_pilot_1')));
      await assertFails(getDoc(doc(staffDb, 'organizations', 'org_pilot_1', 'members', 'mem_staff1')));
      const snap = await assertSucceeds(
        getDocs(query(collection(staffDb, 'organizations'), where('memberUids', 'array-contains', 'staffOrg1'))),
      );
      if (!snap.empty) {
        throw new Error(`Revoked member must see 0 organizations, got ${snap.size}`);
      }
    });
    await step(27, 'Non-owner cannot escalate own or peer role inside org members', () =>
      assertFails(
        updateDoc(doc(supplierDb, 'organizations', 'org_atomic_1', 'members', 'buyerOrg1'), {
          role: 'viewer',
        }),
      ));
    await step(28, 'Former bootstrap email without explicit /admins grant is denied admin reads and verification writes', async () => {
      await assertFails(getDoc(doc(formerAdminDb, 'pilot_cohorts', 'coh_biz_1')));
      await assertFails(
        updateDoc(doc(formerAdminDb, 'suppliers', 'sup_pilot_1'), {
          status: 'verified',
        }),
      );
    });

    const passed = results.filter((r) => r.ok).length;
    const failed = results.filter((r) => !r.ok);
    console.log(`\nBusiness Acceptance Results: ${passed}/${results.length} PASSED, ${failed.length} FAILED`);
    if (failed.length > 0) process.exitCode = 1;
  } finally {
    await testEnv.cleanup();
  }
}

runBusinessAcceptanceSuite().catch((err) => {
  console.error('Business acceptance suite failed:', err);
  process.exit(1);
});
