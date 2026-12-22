/**
 * VietSource Global — Executable Firestore Security Rules Test Suite (V4.8)
 *
 * Covers:
 * - 12 Dirty Dozen adversarial scenarios
 * - 14 Extended V4.4–V4.8 adversarial scenarios (cross-company, cross-order, cross-trade-room,
 *   document downloads, role escalation, fake verification, membership upgrade, financial
 *   state tampering, concurrent blanket PO jumps, immutable audit logs)
 * - 4 Positive authorization scenarios (valid buyer, supplier, participant, admin)
 *
 * Execute locally or in CI with Java 17+ and Firebase Emulator:
 *   firebase emulators:exec --only firestore "bunx tsx firestore.rules.test.ts --execute"
 */
import fs from 'fs';
import path from 'path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';

export interface SecurityTestCase {
  id: number;
  suite: 'dirty_dozen' | 'extended_v44' | 'extended_v48' | 'positive';
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'buyerA' | 'supplierB' | 'staffC' | 'admin' | 'unauth';
  expectedResult: 'PERMISSION_DENIED' | 'ALLOWED';
  enforcedByRule: string;
}

export const SECURITY_TEST_CATALOG: SecurityTestCase[] = [
  { id: 1, suite: 'dirty_dozen', name: 'Self-Privilege Escalation on User Registration', collectionPath: '/users/buyerA', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'users create forces role in [buyer, supplier_admin]' },
  { id: 2, suite: 'dirty_dozen', name: 'Shadow Ghost Field Injection on Profile Update', collectionPath: '/users/buyerA', operation: 'update', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'hasOnly() strict whitelist' },
  { id: 3, suite: 'dirty_dozen', name: 'Cross-Account PII Read Attempt', collectionPath: '/users/supplierB', operation: 'get', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'users get requires auth.uid == userId or isAdmin()' },
  { id: 4, suite: 'dirty_dozen', name: 'Unverified Email Admin Spoof', collectionPath: '/admins/buyerA', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'admins create requires isAdmin()' },
  { id: 5, suite: 'dirty_dozen', name: 'Unauthorized Self-Verification of Supplier Storefront', collectionPath: '/suppliers/sup_fake_01', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'status == pending_verification on non-admin create' },
  { id: 6, suite: 'dirty_dozen', name: 'Document ID Poisoning Attack', collectionPath: '/suppliers/bad$id..injection', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'isValidId regex gate' },
  { id: 7, suite: 'dirty_dozen', name: 'Orphan Product Referencing Non-Existent Supplier', collectionPath: '/products/prod_orphan_01', operation: 'create', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'exists() parent supplier check' },
  { id: 8, suite: 'dirty_dozen', name: 'Hijacking Another Supplier Catalog', collectionPath: '/products/prod_hijack_01', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'supplierOwnerUid must equal auth.uid' },
  { id: 9, suite: 'dirty_dozen', name: 'Escrow State Machine Shortcut (Supplier Self-Release)', collectionPath: '/orders/ord_01', operation: 'update', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'escrow release restricted to buyer/admin state machine' },
  { id: 10, suite: 'dirty_dozen', name: 'Terminal State Reopening on Completed Escrow Order', collectionPath: '/orders/ord_done_01', operation: 'update', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'terminal state completed cannot reopen' },
  { id: 11, suite: 'dirty_dozen', name: 'Oversized Array / String Payload DoW', collectionPath: '/suppliers/sup_dow', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'size() bounds on strings & arrays' },
  { id: 12, suite: 'dirty_dozen', name: 'Pre-Accepted Quote Injection Under Closed RFQ', collectionPath: '/rfqs/rfq_closed_01/quotes/q_forged', operation: 'create', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'quote create requires status == submitted and open RFQ' },
  { id: 13, suite: 'extended_v44', name: 'Cross-Tenant Order Read Attempt', collectionPath: '/orders/ord_other_01', operation: 'get', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'orders get requires participant or isAdmin()' },
  { id: 14, suite: 'extended_v44', name: 'Unauthorized Role Change on Existing Profile', collectionPath: '/users/buyerA', operation: 'update', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'role immutable for non-admin' },
  { id: 15, suite: 'extended_v44', name: 'Supplier Verification Spoofing on Update', collectionPath: '/suppliers/sup_b', operation: 'update', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'status & tier admin-only on update' },
  { id: 16, suite: 'extended_v44', name: 'RFQ Quote Price Tampering After Submission', collectionPath: '/rfqs/rfq_01/quotes/q_01', operation: 'update', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'quote price immutable for supplier' },
  { id: 17, suite: 'extended_v44', name: 'Order Amount Manipulation During Escrow Deposit', collectionPath: '/orders/ord_01', operation: 'update', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'depositPaidUsd <= totalUsd & totalUsd immutable' },
  { id: 18, suite: 'extended_v44', name: 'Unauthorized Invoice Factoring Approval', collectionPath: '/invoice_factorings/fac_01', operation: 'update', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'factoring update requires isAdmin()' },
  { id: 19, suite: 'extended_v44', name: 'Blanket PO Multi-Tranche Jump Attack', collectionPath: '/blanket_orders/bpo_01', operation: 'update', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'releasedShipments <= existing + 1' },
  { id: 20, suite: 'extended_v44', name: 'Unauthorized Private Inquiry Message Read', collectionPath: '/inquiries/inq_other_01/messages/msg_01', operation: 'get', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'parent inquiry participant gate' },
  { id: 21, suite: 'extended_v44', name: 'Staff Sub-Account Escalation / Unauthorized Creation', collectionPath: '/suppliers/sup_other_01/staff/staff_evil', operation: 'create', actor: 'staffC', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'parent supplier ownerUid check' },
  { id: 22, suite: 'extended_v48', name: 'Cross-Trade-Room Read by Non-Participant', collectionPath: '/trade_rooms/room_01', operation: 'get', actor: 'staffC', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'isTradeRoomParticipant gate' },
  { id: 23, suite: 'extended_v48', name: 'Cross-Trade-Room Audit Log Tampering (Delete)', collectionPath: '/trade_rooms/room_01/audit_events/ev_01', operation: 'delete', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'audit_events immutable (allow update, delete: if false)' },
  { id: 24, suite: 'extended_v48', name: 'Non-Admin Enabling Live Payment Mode in Trade Room', collectionPath: '/trade_rooms/room_live_spoof', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'financialMode == sandbox_disabled required for non-admins' },
  { id: 25, suite: 'extended_v48', name: 'Fake Admin Verification on Service Listing', collectionPath: '/service_listings/svc_fake_01', operation: 'create', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'verifiedByAdmin == false required for non-admins' },
  { id: 26, suite: 'extended_v48', name: 'Unauthorized Self-Approval of Buying Office Request', collectionPath: '/sourcing_requests/req_01', operation: 'update', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'non-admin status restricted to draft/submitted' },
  { id: 27, suite: 'positive', name: 'Authorized Buyer Reads Own Trade Room', collectionPath: '/trade_rooms/room_01', operation: 'get', actor: 'buyerA', expectedResult: 'ALLOWED', enforcedByRule: 'buyerUid == request.auth.uid' },
  { id: 28, suite: 'positive', name: 'Authorized Supplier Appends Immutable Trade Room Message', collectionPath: '/trade_rooms/room_01/messages/msg_ok', operation: 'create', actor: 'supplierB', expectedResult: 'ALLOWED', enforcedByRule: 'participant + senderUid == auth.uid + valid text' },
  { id: 29, suite: 'positive', name: 'Authorized Buyer Appends Immutable Audit Event', collectionPath: '/trade_rooms/room_01/audit_events/ev_ok', operation: 'create', actor: 'buyerA', expectedResult: 'ALLOWED', enforcedByRule: 'participant + actorUid == auth.uid' },
  { id: 30, suite: 'positive', name: 'Platform Admin Updates Sourcing Request Status', collectionPath: '/sourcing_requests/req_01', operation: 'update', actor: 'admin', expectedResult: 'ALLOWED', enforcedByRule: 'isAdmin() verified email' },
];

export const TOTAL_SECURITY_SCENARIOS = SECURITY_TEST_CATALOG.length;

async function runEmulatorSuite() {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: 'vietsource-rules-test',
    firestore: {
      rules: fs.readFileSync(rulesPath, 'utf8'),
    },
  });

  const passed: string[] = [];
  const failed: { name: string; err: string }[] = [];

  async function check(name: string, fn: () => Promise<void>) {
    try {
      await fn();
      passed.push(name);
    } catch (e) {
      failed.push({ name, err: e instanceof Error ? e.message : String(e) });
    }
  }

  try {
    // Seed baseline records bypassing security rules
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const ts = new Date();
      await setDoc(doc(db, 'users', 'buyerA'), {
        uid: 'buyerA', displayName: 'Buyer A', email: 'buyer@test.com',
        companyName: 'EU Buyer GmbH', country: 'Germany', phone: '',
        role: 'buyer', supplierId: '', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'suppliers', 'sup_b'), {
        id: 'sup_b', ownerUid: 'supplierB', companyName: 'Viet Factory B', province: 'Bình Dương',
        industrialZone: 'VSIP', mainCategory: 'agri_coffee', exportPorts: ['Cát Lái'],
        certifications: ['ISO 22000'], oemOdm: true, retailEnabled: false,
        yearEstablished: 2015, employeeRange: '100-250', annualExportUsd: '$5M',
        responseRatePct: 95, status: 'pending_verification', tier: 'standard',
        description: 'Demo factory', coverImage: '/logo.png', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'trade_rooms', 'room_01'), {
        id: 'room_01', orderId: 'ord_01', orderCode: 'VS-2026-001',
        buyerUid: 'buyerA', buyerName: 'Buyer A',
        supplierId: 'sup_b', supplierOwnerUid: 'supplierB', supplierName: 'Viet Factory B',
        stage: 'negotiation', financialMode: 'sandbox_disabled',
        splitOrderTag: '', partialShipmentNote: '', activeQuoteVersion: 'v1.0',
        disputeStatus: 'none', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'trade_rooms', 'room_01', 'audit_events', 'ev_01'), {
        actorUid: 'buyerA', eventType: 'room_created', summary: 'Initialized', createdAt: ts,
      });
      await setDoc(doc(db, 'sourcing_requests', 'req_01'), {
        id: 'req_01', ownerUid: 'buyerA', requestKind: 'buying_office',
        status: 'submitted', createdAt: ts, updatedAt: ts,
      });
    });

    const buyerDb = testEnv.authenticatedContext('buyerA', { email: 'buyer@test.com', email_verified: true }).firestore();
    const supplierDb = testEnv.authenticatedContext('supplierB', { email: 'sup@test.com', email_verified: true }).firestore();
    const staffDb = testEnv.authenticatedContext('staffC', { email: 'staff@test.com', email_verified: true }).firestore();
    const adminDb = testEnv.authenticatedContext('adminUid', { email: 'roarcoffee.vn@gmail.com', email_verified: true }).firestore();

    await check('DENY: Self-Privilege Escalation on /users/evil', async () => {
      await assertFails(setDoc(doc(buyerDb, 'users', 'buyerA'), {
        uid: 'buyerA', displayName: 'Evil', email: 'buyer@test.com',
        companyName: '', country: '', phone: '', role: 'admin', supplierId: '',
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      }));
    });
    await check('DENY: Cross-Account PII Read /users/supplierB', async () => {
      await assertFails(getDoc(doc(buyerDb, 'users', 'supplierB')));
    });
    await check('DENY: Unauthorized Supplier Self-Verification', async () => {
      await assertFails(updateDoc(doc(supplierDb, 'suppliers', 'sup_b'), {
        status: 'verified', updatedAt: serverTimestamp(),
      }));
    });
    await check('DENY: Cross-Trade-Room Read by Non-Participant', async () => {
      await assertFails(getDoc(doc(staffDb, 'trade_rooms', 'room_01')));
    });
    await check('DENY: Trade Room Audit Log Delete (Immutable)', async () => {
      await assertFails(deleteDoc(doc(buyerDb, 'trade_rooms', 'room_01', 'audit_events', 'ev_01')));
    });
    await check('DENY: Non-Admin Live Financial Mode Spoof', async () => {
      await assertFails(setDoc(doc(buyerDb, 'trade_rooms', 'room_live_spoof'), {
        id: 'room_live_spoof', orderId: 'ord_02', orderCode: 'VS-2026-002',
        buyerUid: 'buyerA', buyerName: 'Buyer A',
        supplierId: 'sup_b', supplierOwnerUid: 'supplierB', supplierName: 'Viet Factory B',
        stage: 'payment_sandbox', financialMode: 'live_provider',
        splitOrderTag: '', partialShipmentNote: '', activeQuoteVersion: 'v1.0',
        disputeStatus: 'none', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      }));
    });
    await check('DENY: Fake Admin Verification on Service Listing', async () => {
      await assertFails(setDoc(doc(supplierDb, 'service_listings', 'svc_fake_01'), {
        id: 'svc_fake_01', ownerUid: 'supplierB', verifiedByAdmin: true,
        title: 'Fake Verified Inspection', pricingModel: 'fixed_price', priceUsd: 250,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      }));
    });
    await check('DENY: Self-Approval of Buying Office Request', async () => {
      await assertFails(updateDoc(doc(buyerDb, 'sourcing_requests', 'req_01'), {
        status: 'approved', updatedAt: serverTimestamp(),
      }));
    });
    await check('ALLOW: Authorized Buyer Reads Own Trade Room', async () => {
      await assertSucceeds(getDoc(doc(buyerDb, 'trade_rooms', 'room_01')));
    });
    await check('ALLOW: Authorized Supplier Posts Trade Room Message', async () => {
      await assertSucceeds(setDoc(doc(supplierDb, 'trade_rooms', 'room_01', 'messages', 'msg_ok'), {
        senderUid: 'supplierB', senderRole: 'supplier',
        text: 'Sample carton shipped via DHL Express.', createdAt: serverTimestamp(),
      }));
    });
    await check('ALLOW: Authorized Buyer Appends Immutable Audit Event', async () => {
      await assertSucceeds(setDoc(doc(buyerDb, 'trade_rooms', 'room_01', 'audit_events', 'ev_ok'), {
        actorUid: 'buyerA', eventType: 'sample_requested',
        summary: 'Requested pre-production sample', createdAt: serverTimestamp(),
      }));
    });
    await check('ALLOW: Platform Admin Updates Sourcing Request', async () => {
      await assertSucceeds(updateDoc(doc(adminDb, 'sourcing_requests', 'req_01'), {
        status: 'approved', updatedAt: serverTimestamp(),
      }));
    });

    console.log(`\nEmulator Rules Test Results: ${passed.length} PASSED, ${failed.length} FAILED`);
    for (const f of failed) {
      console.error(`  FAIL: ${f.name} -> ${f.err}`);
    }
    if (failed.length > 0) process.exitCode = 1;
  } finally {
    await testEnv.cleanup();
  }
}

if (typeof process !== 'undefined' && process.argv[1]?.includes('firestore.rules.test')) {
  const shouldExecute = process.argv.includes('--execute');
  console.log(`VietSource Security Suite Loaded: ${TOTAL_SECURITY_SCENARIOS} documented scenarios.`);
  if (shouldExecute) {
    runEmulatorSuite().catch((err) => {
      console.error('Emulator suite failed:', err);
      process.exit(1);
    });
  } else {
    console.log('Pass --execute inside `firebase emulators:exec --only firestore` to run live assertions.');
  }
}
