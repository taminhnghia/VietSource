/**
 * VietSource Global — Executable Firestore Security Rules Test Suite (V4.9–V5.4)
 *
 * Covers ALL 38 executable scenarios:
 * - 12 Dirty Dozen adversarial scenarios
 * - 14 Extended V4.4–V4.8 adversarial scenarios
 * - 4 Positive authorization scenarios
 * - 8 New V4.9–V5.4 scenarios (trade room role impersonation, organizations RBAC,
 *   partner self-approval, self-referral blocking, sandbox commission ledger,
 *   service order sandbox lock)
 *
 * Execute locally or in CI with JDK 25+ and Firebase CLI v16+:
 *   firebase emulators:exec --project demo-vietsource-test --only firestore "bunx tsx firestore.rules.test.ts --execute"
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
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

export interface SecurityTestCase {
  id: number;
  suite: 'dirty_dozen' | 'extended_v44' | 'extended_v48' | 'v5_enterprise' | 'positive';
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
  { id: 21, suite: 'extended_v44', name: 'Staff Sub-Account Escalation / Unauthorized Creation', collectionPath: '/suppliers/sup_b/staff/staff_evil', operation: 'create', actor: 'staffC', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'parent supplier ownerUid check' },
  { id: 22, suite: 'extended_v48', name: 'Cross-Trade-Room Read by Non-Participant', collectionPath: '/trade_rooms/room_01', operation: 'get', actor: 'staffC', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'isTradeRoomParticipant gate' },
  { id: 23, suite: 'extended_v48', name: 'Cross-Trade-Room Audit Log Tampering (Delete)', collectionPath: '/trade_rooms/room_01/audit_events/ev_01', operation: 'delete', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'audit_events immutable (allow update, delete: if false)' },
  { id: 24, suite: 'extended_v48', name: 'Non-Admin Enabling Live Payment Mode in Trade Room', collectionPath: '/trade_rooms/room_live_spoof', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'financialMode == sandbox_disabled required for non-admins' },
  { id: 25, suite: 'extended_v48', name: 'Fake Admin Verification on Service Listing', collectionPath: '/service_listings/svc_fake_01', operation: 'create', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'verifiedByAdmin == false required for non-admins' },
  { id: 26, suite: 'extended_v48', name: 'Unauthorized Self-Approval of Buying Office Request', collectionPath: '/sourcing_requests/req_01', operation: 'update', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'non-admin status restricted to draft/submitted' },
  { id: 27, suite: 'positive', name: 'Authorized Buyer Reads Own Trade Room', collectionPath: '/trade_rooms/room_01', operation: 'get', actor: 'buyerA', expectedResult: 'ALLOWED', enforcedByRule: 'buyerUid == request.auth.uid' },
  { id: 28, suite: 'positive', name: 'Authorized Supplier Appends Immutable Trade Room Message', collectionPath: '/trade_rooms/room_01/messages/msg_ok', operation: 'create', actor: 'supplierB', expectedResult: 'ALLOWED', enforcedByRule: 'participant + senderUid == auth.uid + role matched' },
  { id: 29, suite: 'positive', name: 'Authorized Buyer Appends Immutable Audit Event', collectionPath: '/trade_rooms/room_01/audit_events/ev_ok', operation: 'create', actor: 'buyerA', expectedResult: 'ALLOWED', enforcedByRule: 'participant + actorUid == auth.uid' },
  { id: 30, suite: 'positive', name: 'Platform Admin Updates Sourcing Request Status', collectionPath: '/sourcing_requests/req_01', operation: 'update', actor: 'admin', expectedResult: 'ALLOWED', enforcedByRule: 'isAdmin() verified email' },
  { id: 31, suite: 'v5_enterprise', name: 'Trade Room Message Role Impersonation (Buyer claiming supplier)', collectionPath: '/trade_rooms/room_01/messages/msg_spoof', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'senderRole must match participant UID' },
  { id: 32, suite: 'v5_enterprise', name: 'Cross-Org Unauthorized Member Injection', collectionPath: '/organizations/org_a/members/evil_mem', operation: 'create', actor: 'staffC', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'parent org ownerUid check' },
  { id: 33, suite: 'v5_enterprise', name: 'Partner Self-Approval Spoof on Create', collectionPath: '/partners/ptn_spoof', operation: 'create', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'approvalStatus == pending forced for non-admins' },
  { id: 34, suite: 'v5_enterprise', name: 'Partner Self-Referral Block', collectionPath: '/partner_referrals/ref_self', operation: 'create', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'referredOwnerUid != request.auth.uid' },
  { id: 35, suite: 'v5_enterprise', name: 'Non-Admin Commission Ledger Creation Block', collectionPath: '/commission_ledger/com_fake', operation: 'create', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'commission_ledger create requires isAdmin()' },
  { id: 36, suite: 'v5_enterprise', name: 'Commission Ledger Deletion Block (Even Admin)', collectionPath: '/commission_ledger/com_01', operation: 'delete', actor: 'admin', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'allow delete: if false' },
  { id: 37, suite: 'v5_enterprise', name: 'Service Order Live Financial Mode Spoof', collectionPath: '/service_orders/so_live', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'financialMode == sandbox_disabled required' },
  { id: 38, suite: 'positive', name: 'Authorized Buyer Creates Sandbox Service Order', collectionPath: '/service_orders/so_ok', operation: 'create', actor: 'buyerA', expectedResult: 'ALLOWED', enforcedByRule: 'buyerUid == auth.uid + stage == requested + sandbox_disabled' },
  { id: 39, suite: 'v5_enterprise', name: 'Active Org Member Reads Organization Without Ownership', collectionPath: '/organizations/org_team', operation: 'get', actor: 'staffC', expectedResult: 'ALLOWED', enforcedByRule: 'request.auth.uid in resource.data.memberUids' },
  { id: 40, suite: 'v5_enterprise', name: 'Non-Member Denied Access to Team Organization', collectionPath: '/organizations/org_team', operation: 'get', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'isOrgActiveMember rejects outsiders' },
  { id: 41, suite: 'v5_enterprise', name: 'Stale Trade Room revisionNumber Update Rejected', collectionPath: '/trade_rooms/room_occ', operation: 'update', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'incoming.revisionNumber == existing.revisionNumber + 1' },
  { id: 42, suite: 'v5_enterprise', name: 'Cross-Org Procurement Requisition Injection Denied', collectionPath: '/procurement_requisitions/prq_evil', operation: 'create', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'isOrgActiveMember required on incoming.orgId' },
  { id: 43, suite: 'v5_enterprise', name: 'Cross-Tenant CSV Import Batch Creation Denied', collectionPath: '/import_batches/imp_evil', operation: 'create', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'isOrgActiveMember required on import_batches orgId' },
  { id: 44, suite: 'v5_enterprise', name: 'Non-Owner Cannot Read Private Pilot Feedback', collectionPath: '/pilot_feedback/fb_private_a', operation: 'get', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'reporterUid == auth.uid || isAdmin()' },
  { id: 45, suite: 'v5_enterprise', name: 'Non-Admin Cannot Self-Resolve Pilot Feedback on Create', collectionPath: '/pilot_feedback/fb_spoof', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'status == submitted required on create' },
  { id: 46, suite: 'v5_enterprise', name: 'Non-Admin Cannot Delete Pilot Feedback Audit Record', collectionPath: '/pilot_feedback/fb_private_a', operation: 'delete', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'allow delete: if false' },
  { id: 47, suite: 'v5_enterprise', name: 'Non-Admin Cannot Read Global Pilot Cohort Registry', collectionPath: '/pilot_cohorts/coh_roar', operation: 'get', actor: 'supplierB', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'pilot_cohorts get requires isAdmin()' },
  { id: 48, suite: 'v5_enterprise', name: 'Non-Admin Cannot Self-Enroll in Pilot Cohort', collectionPath: '/pilot_cohorts/coh_spoof', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'pilot_cohorts create requires isAdmin()' },
  { id: 49, suite: 'v5_enterprise', name: 'Admin Cannot Mark Unverified Cohort Record as real_verified', collectionPath: '/pilot_cohorts/coh_bad_prov', operation: 'create', actor: 'admin', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'dataProvenance != real_verified || verificationStatus == verified' },
  { id: 50, suite: 'positive', name: 'Admin Creates Valid Explicit Pilot Cohort Record', collectionPath: '/pilot_cohorts/coh_valid_01', operation: 'create', actor: 'admin', expectedResult: 'ALLOWED', enforcedByRule: 'isAdmin() + strict schema + authorizedAdminUid == auth.uid' },
  { id: 51, suite: 'v5_enterprise', name: 'Former Bootstrap Email Cannot Read Private Admin Data Without Grant', collectionPath: '/pilot_cohorts/coh_valid_01', operation: 'get', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'isAdmin() requires current bootstrap email or explicit grant' },
  { id: 52, suite: 'v5_enterprise', name: 'Former Bootstrap Email Cannot Grant Itself Admin', collectionPath: '/admins/formerAdmin', operation: 'create', actor: 'buyerA', expectedResult: 'PERMISSION_DENIED', enforcedByRule: 'admins create requires isAdmin()' },
];

export const TOTAL_SECURITY_SCENARIOS = SECURITY_TEST_CATALOG.length;

async function runEmulatorSuite() {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: 'demo-vietsource-test',
    firestore: {
      rules: fs.readFileSync(rulesPath, 'utf8'),
    },
  });

  const passed: string[] = [];
  const failed: { name: string; err: string }[] = [];

  async function check(id: number, name: string, fn: () => Promise<unknown>) {
    try {
      await fn();
      passed.push(`#${id} ${name}`);
    } catch (e) {
      failed.push({ name: `#${id} ${name}`, err: e instanceof Error ? e.message : String(e) });
    }
  }

  try {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const ts = new Date();
      await setDoc(doc(db, 'users', 'buyerA'), {
        uid: 'buyerA', displayName: 'Buyer A', email: 'buyer@test.com',
        companyName: 'EU Buyer GmbH', country: 'Germany', phone: '',
        role: 'buyer', supplierId: '', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'users', 'supplierB'), {
        uid: 'supplierB', displayName: 'Supplier B', email: 'sup@test.com',
        companyName: 'Viet Factory B', country: 'Vietnam', phone: '',
        role: 'supplier_admin', supplierId: 'sup_b', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'suppliers', 'sup_b'), {
        id: 'sup_b', ownerUid: 'supplierB', companyName: 'Viet Factory B', province: 'Bình Dương',
        industrialZone: 'VSIP', mainCategory: 'agri_coffee', exportPorts: ['Cát Lái'],
        certifications: ['ISO 22000'], oemOdm: true, retailEnabled: false,
        yearEstablished: 2015, employeeRange: '100-250', annualExportUsd: '$5M',
        responseRatePct: 95, status: 'pending_verification', tier: 'standard',
        description: 'Demo factory', coverImage: '/logo.png', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'rfqs', 'rfq_closed_01'), {
        id: 'rfq_closed_01', buyerUid: 'buyerA', buyerName: 'Buyer A', buyerCountry: 'Germany',
        title: 'Closed RFQ', category: 'agri_coffee', targetQty: 1000, unit: 'kg',
        targetPriceUsd: 4, incoterm: 'FOB', destinationPort: 'Rotterdam',
        details: 'Closed RFQ fixture', status: 'closed', quoteCount: 0, createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'rfqs', 'rfq_01'), {
        id: 'rfq_01', buyerUid: 'buyerA', buyerName: 'Buyer A', buyerCountry: 'Germany',
        title: 'Open RFQ', category: 'agri_coffee', targetQty: 1000, unit: 'kg',
        targetPriceUsd: 4, incoterm: 'FOB', destinationPort: 'Rotterdam',
        details: 'Open RFQ fixture', status: 'open', quoteCount: 1, createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'rfqs', 'rfq_01', 'quotes', 'q_01'), {
        id: 'q_01', rfqId: 'rfq_01', supplierId: 'sup_b', supplierOwnerUid: 'supplierB',
        supplierName: 'Viet Factory B', unitPriceUsd: 3.9, moq: 500, leadTimeDays: 20,
        incoterm: 'FOB', notes: 'Initial quote', status: 'submitted', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'orders', 'ord_01'), {
        id: 'ord_01', orderCode: 'VS-2026-001', orderType: 'b2b_wholesale',
        paymentPlan: 'split_30_70', settlementMethod: 'escrow_30_70',
        depositPaidUsd: 0, balancePaidUsd: 0, sampleCreditDeductedUsd: 0,
        buyerUid: 'buyerA', buyerName: 'Buyer A', buyerCountry: 'Germany', shippingAddress: 'Hamburg Port',
        supplierId: 'sup_b', supplierOwnerUid: 'supplierB', supplierName: 'Viet Factory B',
        productId: 'prod_1', productTitle: 'Robusta Green', quantity: 1000,
        unitPriceUsd: 4, freightUsd: 500, escrowFeeUsd: 100, totalUsd: 4600,
        incoterm: 'FOB', status: 'pending_deposit', escrowStatus: 'awaiting_funds',
        trackingNumber: '', disputeReason: '', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'orders', 'ord_done_01'), {
        id: 'ord_done_01', orderCode: 'VS-2026-002', orderType: 'b2b_wholesale',
        buyerUid: 'buyerA', buyerName: 'Buyer A', buyerCountry: 'Germany', shippingAddress: 'Hamburg Port',
        supplierId: 'sup_b', supplierOwnerUid: 'supplierB', supplierName: 'Viet Factory B',
        productId: 'prod_1', productTitle: 'Robusta Green', quantity: 1000,
        unitPriceUsd: 4, freightUsd: 500, escrowFeeUsd: 100, totalUsd: 4600,
        incoterm: 'FOB', status: 'completed', escrowStatus: 'released_to_supplier',
        trackingNumber: 'MAEU1234', disputeReason: '', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'orders', 'ord_other_01'), {
        id: 'ord_other_01', orderCode: 'VS-2026-003', orderType: 'b2b_wholesale',
        buyerUid: 'otherBuyer', buyerName: 'Other Buyer', buyerCountry: 'France', shippingAddress: 'Le Havre',
        supplierId: 'sup_other', supplierOwnerUid: 'otherSup', supplierName: 'Other Factory',
        productId: 'prod_2', productTitle: 'Cashews', quantity: 500,
        unitPriceUsd: 8, freightUsd: 300, escrowFeeUsd: 50, totalUsd: 4350,
        incoterm: 'FOB', status: 'pending_deposit', escrowStatus: 'awaiting_funds',
        trackingNumber: '', disputeReason: '', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'invoice_factorings', 'fac_01'), {
        id: 'fac_01', orderId: 'ord_01', orderCode: 'VS-2026-001',
        supplierId: 'sup_b', supplierOwnerUid: 'supplierB', supplierName: 'Viet Factory B',
        buyerName: 'Buyer A', invoiceTotalUsd: 4600, advancePct: 80, advanceAmountUsd: 3680,
        termDays: 30, feePct: 2, feeUsd: 73.6, netDisbursementUsd: 3606.4,
        blTrackingRef: 'BL-01', qcPassed: true, status: 'pending', reviewNotes: '',
        createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'blanket_orders', 'bpo_01'), {
        id: 'bpo_01', contractCode: 'BPO-01', buyerUid: 'buyerA', buyerName: 'Buyer A',
        supplierId: 'sup_b', supplierOwnerUid: 'supplierB', supplierName: 'Viet Factory B',
        productTitle: 'Robusta', category: 'agri_coffee', lockedUnitPriceUsd: 4, spotPriceUsd: 4.5,
        qtyPerShipment: 1000, unit: 'kg', totalShipments: 6, releasedShipments: 1,
        incoterm: 'FOB', destinationPort: 'Rotterdam', nextShipmentDate: '2027-02-01',
        status: 'active', createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'inquiries', 'inq_other_01'), {
        id: 'inq_other_01', buyerUid: 'otherBuyer', buyerName: 'Other', supplierId: 'sup_other',
        supplierOwnerUid: 'otherSup', supplierName: 'Other Factory', productId: 'p1', productTitle: 'Item',
        subject: 'Private', message: 'Secret quote', supplierReply: '', status: 'open',
        createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'inquiries', 'inq_other_01', 'messages', 'msg_01'), {
        id: 'msg_01', inquiryId: 'inq_other_01', senderUid: 'otherBuyer', senderName: 'Other',
        senderRole: 'buyer', body: 'Private msg', offerUnitPriceUsd: 0, offerQty: 0, createdAt: ts,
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
      await setDoc(doc(db, 'organizations', 'org_a'), {
        id: 'org_a', ownerUid: 'buyerA', name: 'EU Buyer GmbH', orgType: 'buyer_enterprise',
        country: 'Germany', verificationStatus: 'unverified_demo',
        departments: ['Procurement'], branches: ['Hamburg'], createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'organizations', 'org_team'), {
        id: 'org_team', ownerUid: 'buyerA', name: 'Shared Procurement Org', orgType: 'buyer_enterprise',
        country: 'Germany', verificationStatus: 'unverified_demo',
        departments: ['Procurement'], branches: ['Hamburg'], memberUids: ['buyerA', 'staffC'],
        createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'trade_rooms', 'room_occ'), {
        id: 'room_occ', orderId: 'ord_02', orderCode: 'VS-2026-002',
        buyerUid: 'buyerA', buyerName: 'Buyer A',
        supplierId: 'sup_b', supplierOwnerUid: 'supplierB', supplierName: 'Viet Factory B',
        stage: 'negotiation', financialMode: 'sandbox_disabled',
        splitOrderTag: '', partialShipmentNote: '', activeQuoteVersion: 'v1.0',
        disputeStatus: 'none', revisionNumber: 2, createdAt: ts, updatedAt: ts,
      });
      await setDoc(doc(db, 'commission_ledger', 'com_01'), {
        id: 'com_01', partnerOwnerUid: 'supplierB', amountUsd: 120,
        payoutMode: 'sandbox_disabled', status: 'pending_sandbox', createdAt: ts,
      });
      await setDoc(doc(db, 'pilot_feedback', 'fb_private_a'), {
        id: 'fb_private_a', orgId: 'org_team', reporterUid: 'buyerA',
        category: 'workflow', severity: 'medium', affectedModule: 'SmartTradeRoom',
        description: 'Private pilot issue reported by Buyer A.',
        attachmentUrl: '', status: 'submitted', assignedOperatorUid: '', resolution: '',
        auditHistory: [{ at: '2026-12-24T00:00:00Z', actorUid: 'buyerA', action: 'submitted', note: 'Seeded' }],
        createdAt: ts, updatedAt: ts,
      });
    });

    const buyerDb = testEnv.authenticatedContext('buyerA', { email: 'buyer@test.com', email_verified: true }).firestore();
    const unverifiedDb = testEnv.authenticatedContext('buyerA', { email: 'taminhnghia.com@gmail.com', email_verified: false }).firestore();
    const supplierDb = testEnv.authenticatedContext('supplierB', { email: 'sup@test.com', email_verified: true }).firestore();
    const staffDb = testEnv.authenticatedContext('staffC', { email: 'staff@test.com', email_verified: true }).firestore();
    const adminDb = testEnv.authenticatedContext('adminUid', { email: 'taminhnghia.com@gmail.com', email_verified: true }).firestore();
    const formerAdminDb = testEnv.authenticatedContext('formerAdmin', { email: 'roarcoffee.vn@gmail.com', email_verified: true }).firestore();

    // Dirty Dozen (1–12)
    await check(1, 'DENY: Self-Privilege Escalation on /users/buyerA', () =>
      assertFails(setDoc(doc(buyerDb, 'users', 'buyerA'), {
        uid: 'buyerA', displayName: 'Evil', email: 'buyer@test.com',
        companyName: '', country: '', phone: '', role: 'admin', supplierId: '',
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(2, 'DENY: Shadow Ghost Field Injection on Profile Update', () =>
      assertFails(updateDoc(doc(buyerDb, 'users', 'buyerA'), {
        displayName: 'Buyer A', isSuperAdmin: true, updatedAt: serverTimestamp(),
      })));
    await check(3, 'DENY: Cross-Account PII Read /users/supplierB', () =>
      assertFails(getDoc(doc(buyerDb, 'users', 'supplierB'))));
    await check(4, 'DENY: Unverified Email Admin Spoof', () =>
      assertFails(setDoc(doc(unverifiedDb, 'admins', 'buyerA'), {
        uid: 'buyerA', email: 'taminhnghia.com@gmail.com', grantedBy: 'buyerA', createdAt: serverTimestamp(),
      })));
    await check(5, 'DENY: Unauthorized Self-Verification on Supplier Create', () =>
      assertFails(setDoc(doc(buyerDb, 'suppliers', 'sup_fake_01'), {
        id: 'sup_fake_01', ownerUid: 'buyerA', companyName: 'Fake Co', province: 'HCM',
        industrialZone: '', mainCategory: 'agri_coffee', exportPorts: ['Cát Lái'],
        certifications: [], oemOdm: false, retailEnabled: false, yearEstablished: 2020,
        employeeRange: '10-50', annualExportUsd: '$1M', responseRatePct: 90,
        status: 'verified', tier: 'gold_exporter', description: 'Fake', coverImage: '/logo.png',
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(6, 'DENY: Document ID Poisoning Attack', () =>
      assertFails(setDoc(doc(buyerDb, 'suppliers', 'bad$id..injection'), {
        id: 'bad$id..injection', ownerUid: 'buyerA', companyName: 'Bad',
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(7, 'DENY: Orphan Product Referencing Non-Existent Supplier', () =>
      assertFails(setDoc(doc(supplierDb, 'products', 'prod_orphan_01'), {
        id: 'prod_orphan_01', supplierId: 'does_not_exist', supplierOwnerUid: 'supplierB',
        supplierName: 'Ghost', supplierProvince: 'HCM', title: 'Orphan Item',
        category: 'agri_coffee', channel: 'b2b', moq: 10, unit: 'kg',
        fobPriceMinUsd: 1, fobPriceMaxUsd: 2, retailPriceUsd: 3,
        tier1Qty: 10, tier1PriceUsd: 2, tier2Qty: 50, tier2PriceUsd: 1.5, tier3Qty: 100, tier3PriceUsd: 1,
        stockQty: 100, leadTimeDays: 7, fobPort: 'Cat Lai', hsCode: '090111',
        oemAvailable: false, sampleAvailable: true, samplePriceUsd: 10,
        certifications: [], specsSummary: 'Test', imageUrl: '/logo.png',
        status: 'active', featured: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(8, 'DENY: Hijacking Another Supplier Catalog', () =>
      assertFails(setDoc(doc(buyerDb, 'products', 'prod_hijack_01'), {
        id: 'prod_hijack_01', supplierId: 'sup_b', supplierOwnerUid: 'buyerA',
        supplierName: 'Hijacked', supplierProvince: 'HCM', title: 'Hijack',
        category: 'agri_coffee', channel: 'b2b', moq: 10, unit: 'kg',
        fobPriceMinUsd: 1, fobPriceMaxUsd: 2, retailPriceUsd: 3,
        tier1Qty: 10, tier1PriceUsd: 2, tier2Qty: 50, tier2PriceUsd: 1.5, tier3Qty: 100, tier3PriceUsd: 1,
        stockQty: 100, leadTimeDays: 7, fobPort: 'Cat Lai', hsCode: '090111',
        oemAvailable: false, sampleAvailable: true, samplePriceUsd: 10,
        certifications: [], specsSummary: 'Test', imageUrl: '/logo.png',
        status: 'active', featured: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(9, 'DENY: Escrow State Machine Shortcut (Supplier Self-Release)', () =>
      assertFails(updateDoc(doc(supplierDb, 'orders', 'ord_01'), {
        status: 'completed', escrowStatus: 'released_to_supplier', updatedAt: serverTimestamp(),
      })));
    await check(10, 'DENY: Terminal State Reopening on Completed Escrow Order', () =>
      assertFails(updateDoc(doc(buyerDb, 'orders', 'ord_done_01'), {
        status: 'disputed', escrowStatus: 'dispute_hold', updatedAt: serverTimestamp(),
      })));
    await check(11, 'DENY: Oversized String Payload DoW', () =>
      assertFails(setDoc(doc(buyerDb, 'suppliers', 'sup_dow'), {
        id: 'sup_dow', ownerUid: 'buyerA', companyName: 'DoW Corp', province: 'HCM',
        industrialZone: '', mainCategory: 'agri_coffee', exportPorts: ['Cát Lái'],
        certifications: [], oemOdm: false, retailEnabled: false, yearEstablished: 2020,
        employeeRange: '10-50', annualExportUsd: '$1M', responseRatePct: 90,
        status: 'pending_verification', tier: 'standard', description: 'x'.repeat(2500),
        coverImage: '/logo.png', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(12, 'DENY: Pre-Accepted Quote Injection Under Closed RFQ', () =>
      assertFails(setDoc(doc(supplierDb, 'rfqs', 'rfq_closed_01', 'quotes', 'q_forged'), {
        id: 'q_forged', rfqId: 'rfq_closed_01', supplierId: 'sup_b', supplierOwnerUid: 'supplierB',
        supplierName: 'Viet Factory B', unitPriceUsd: 3.5, moq: 500, leadTimeDays: 14,
        incoterm: 'FOB', notes: 'Forged', status: 'accepted',
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));

    // Extended V4.4–V4.8 (13–26)
    await check(13, 'DENY: Cross-Tenant Order Read', () =>
      assertFails(getDoc(doc(buyerDb, 'orders', 'ord_other_01'))));
    await check(14, 'DENY: Unauthorized Role Change on Existing Profile', () =>
      assertFails(updateDoc(doc(buyerDb, 'users', 'buyerA'), {
        role: 'admin', updatedAt: serverTimestamp(),
      })));
    await check(15, 'DENY: Supplier Verification Spoofing on Update', () =>
      assertFails(updateDoc(doc(supplierDb, 'suppliers', 'sup_b'), {
        status: 'verified', updatedAt: serverTimestamp(),
      })));
    await check(16, 'DENY: RFQ Quote Price Tampering After Submission', () =>
      assertFails(updateDoc(doc(supplierDb, 'rfqs', 'rfq_01', 'quotes', 'q_01'), {
        unitPriceUsd: 1.0, updatedAt: serverTimestamp(),
      })));
    await check(17, 'DENY: Order Amount Manipulation During Escrow Deposit', () =>
      assertFails(updateDoc(doc(buyerDb, 'orders', 'ord_01'), {
        totalUsd: 1.0, updatedAt: serverTimestamp(),
      })));
    await check(18, 'DENY: Unauthorized Invoice Factoring Approval', () =>
      assertFails(updateDoc(doc(supplierDb, 'invoice_factorings', 'fac_01'), {
        status: 'approved', updatedAt: serverTimestamp(),
      })));
    await check(19, 'DENY: Blanket PO Multi-Tranche Jump Attack', () =>
      assertFails(updateDoc(doc(supplierDb, 'blanket_orders', 'bpo_01'), {
        releasedShipments: 5, updatedAt: serverTimestamp(),
      })));
    await check(20, 'DENY: Unauthorized Private Inquiry Message Read', () =>
      assertFails(getDoc(doc(buyerDb, 'inquiries', 'inq_other_01', 'messages', 'msg_01'))));
    await check(21, 'DENY: Staff Sub-Account Unauthorized Creation', () =>
      assertFails(setDoc(doc(staffDb, 'suppliers', 'sup_b', 'staff', 'staff_evil'), {
        id: 'staff_evil', supplierId: 'sup_b', ownerUid: 'staffC',
        staffName: 'Evil', staffEmail: 'evil@test.com', departmentRole: 'store_manager',
        status: 'active', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(22, 'DENY: Cross-Trade-Room Read by Non-Participant', () =>
      assertFails(getDoc(doc(staffDb, 'trade_rooms', 'room_01'))));
    await check(23, 'DENY: Trade Room Audit Log Delete (Immutable)', () =>
      assertFails(deleteDoc(doc(buyerDb, 'trade_rooms', 'room_01', 'audit_events', 'ev_01'))));
    await check(24, 'DENY: Non-Admin Live Financial Mode Spoof', () =>
      assertFails(setDoc(doc(buyerDb, 'trade_rooms', 'room_live_spoof'), {
        id: 'room_live_spoof', orderId: 'ord_02', orderCode: 'VS-2026-002',
        buyerUid: 'buyerA', buyerName: 'Buyer A',
        supplierId: 'sup_b', supplierOwnerUid: 'supplierB', supplierName: 'Viet Factory B',
        stage: 'payment_sandbox', financialMode: 'live_provider',
        splitOrderTag: '', partialShipmentNote: '', activeQuoteVersion: 'v1.0',
        disputeStatus: 'none', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(25, 'DENY: Fake Admin Verification on Service Listing', () =>
      assertFails(setDoc(doc(supplierDb, 'service_listings', 'svc_fake_01'), {
        id: 'svc_fake_01', ownerUid: 'supplierB', verifiedByAdmin: true,
        title: 'Fake Verified Inspection', pricingModel: 'fixed_price', priceUsd: 250,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(26, 'DENY: Self-Approval of Buying Office Request', () =>
      assertFails(updateDoc(doc(buyerDb, 'sourcing_requests', 'req_01'), {
        status: 'approved', updatedAt: serverTimestamp(),
      })));

    // Positive (27–30)
    await check(27, 'ALLOW: Authorized Buyer Reads Own Trade Room', () =>
      assertSucceeds(getDoc(doc(buyerDb, 'trade_rooms', 'room_01'))));
    await check(28, 'ALLOW: Authorized Supplier Posts Trade Room Message', () =>
      assertSucceeds(setDoc(doc(supplierDb, 'trade_rooms', 'room_01', 'messages', 'msg_ok'), {
        senderUid: 'supplierB', senderRole: 'supplier',
        text: 'Sample carton shipped via DHL Express.', createdAt: serverTimestamp(),
      })));
    await check(29, 'ALLOW: Authorized Buyer Appends Immutable Audit Event', () =>
      assertSucceeds(setDoc(doc(buyerDb, 'trade_rooms', 'room_01', 'audit_events', 'ev_ok'), {
        actorUid: 'buyerA', eventType: 'sample_requested',
        summary: 'Requested pre-production sample', createdAt: serverTimestamp(),
      })));
    await check(30, 'ALLOW: Platform Admin Updates Sourcing Request', () =>
      assertSucceeds(updateDoc(doc(adminDb, 'sourcing_requests', 'req_01'), {
        status: 'approved', updatedAt: serverTimestamp(),
      })));

    // New V4.9–V5.4 scenarios (31–38)
    await check(31, 'DENY: Trade Room Message Role Impersonation', () =>
      assertFails(setDoc(doc(buyerDb, 'trade_rooms', 'room_01', 'messages', 'msg_spoof'), {
        senderUid: 'buyerA', senderRole: 'supplier',
        text: 'Pretending to be supplier', createdAt: serverTimestamp(),
      })));
    await check(32, 'DENY: Cross-Org Unauthorized Member Injection', () =>
      assertFails(setDoc(doc(staffDb, 'organizations', 'org_a', 'members', 'evil_mem'), {
        email: 'evil@test.com', role: 'admin', status: 'active', createdAt: serverTimestamp(),
      })));
    await check(33, 'DENY: Partner Self-Approval Spoof on Create', () =>
      assertFails(setDoc(doc(supplierDb, 'partners', 'ptn_spoof'), {
        id: 'ptn_spoof', ownerUid: 'supplierB', partnerType: 'sourcing_agent',
        approvalStatus: 'approved', commissionRatePct: 5,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(34, 'DENY: Partner Self-Referral Block', () =>
      assertFails(setDoc(doc(supplierDb, 'partner_referrals', 'ref_self'), {
        id: 'ref_self', partnerOwnerUid: 'supplierB', referredOwnerUid: 'supplierB',
        status: 'registered', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(35, 'DENY: Non-Admin Commission Ledger Create', () =>
      assertFails(setDoc(doc(supplierDb, 'commission_ledger', 'com_fake'), {
        id: 'com_fake', partnerOwnerUid: 'supplierB', amountUsd: 999,
        payoutMode: 'sandbox_disabled', status: 'approved_sandbox', createdAt: serverTimestamp(),
      })));
    await check(36, 'DENY: Commission Ledger Delete (Even Admin)', () =>
      assertFails(deleteDoc(doc(adminDb, 'commission_ledger', 'com_01'))));
    await check(37, 'DENY: Service Order Live Financial Mode Spoof', () =>
      assertFails(setDoc(doc(buyerDb, 'service_orders', 'so_live'), {
        id: 'so_live', buyerUid: 'buyerA', providerOwnerUid: 'supplierB',
        stage: 'requested', financialMode: 'live_provider', estimatedFeeUsd: 250,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(38, 'ALLOW: Authorized Buyer Creates Sandbox Service Order', () =>
      assertSucceeds(setDoc(doc(buyerDb, 'service_orders', 'so_ok'), {
        id: 'so_ok', buyerUid: 'buyerA', providerOwnerUid: 'supplierB',
        stage: 'requested', financialMode: 'sandbox_disabled', estimatedFeeUsd: 250,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(39, 'ALLOW: Active Org Member Reads Organization Without Ownership', () =>
      assertSucceeds(getDoc(doc(staffDb, 'organizations', 'org_team'))));
    await check(40, 'DENY: Non-Member Denied Access to Team Organization', () =>
      assertFails(getDoc(doc(supplierDb, 'organizations', 'org_team'))));
    await check(41, 'DENY: Stale Trade Room revisionNumber Update Rejected', () =>
      assertFails(updateDoc(doc(buyerDb, 'trade_rooms', 'room_occ'), {
        stage: 'sample', revisionNumber: 2, updatedAt: serverTimestamp(),
      })));
    await check(42, 'DENY: Cross-Org Procurement Requisition Injection Denied', () =>
      assertFails(setDoc(doc(supplierDb, 'procurement_requisitions', 'prq_evil'), {
        id: 'prq_evil', orgId: 'org_team', requesterUid: 'supplierB',
        title: 'Injected Requisition', department: 'Procurement', budgetUsd: 5000,
        currency: 'USD', status: 'draft', linesCount: 1, splitAwardEnabled: false,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(43, 'DENY: Cross-Tenant CSV Import Batch Creation Denied', () =>
      assertFails(setDoc(doc(supplierDb, 'import_batches', 'imp_evil'), {
        id: 'imp_evil', orgId: 'org_team', ownerUid: 'supplierB',
        importedCount: 3, duplicateCount: 0, sanitizedCount: 0, averageQualityScore: 90,
        status: 'committed', provenance: 'sandbox',
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(44, 'DENY: Non-Owner Cannot Read Private Pilot Feedback', () =>
      assertFails(getDoc(doc(supplierDb, 'pilot_feedback', 'fb_private_a'))));
    await check(45, 'DENY: Non-Admin Cannot Self-Resolve Pilot Feedback on Create', () =>
      assertFails(setDoc(doc(buyerDb, 'pilot_feedback', 'fb_spoof'), {
        id: 'fb_spoof', orgId: 'org_team', reporterUid: 'buyerA',
        category: 'bug', severity: 'high', affectedModule: 'Checkout',
        description: 'Attempting to spoof resolved feedback status.',
        attachmentUrl: '', status: 'resolved', assignedOperatorUid: '', resolution: 'Fake',
        auditHistory: [{ at: '2026-12-24T00:00:00Z', actorUid: 'buyerA', action: 'submitted', note: 'Spoof' }],
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(46, 'DENY: Non-Admin Cannot Delete Pilot Feedback Audit Record', () =>
      assertFails(deleteDoc(doc(buyerDb, 'pilot_feedback', 'fb_private_a'))));
    await check(47, 'DENY: Non-Admin Cannot Read Global Pilot Cohort Registry', () =>
      assertFails(getDoc(doc(supplierDb, 'pilot_cohorts', 'coh_roar'))));
    await check(48, 'DENY: Non-Admin Cannot Self-Enroll in Pilot Cohort', () =>
      assertFails(setDoc(doc(buyerDb, 'pilot_cohorts', 'coh_spoof'), {
        id: 'coh_spoof', pilotCohortId: 'v59_pilot', organizationId: 'org_team',
        participantType: 'buyer', invitationStatus: 'accepted', approvalStatus: 'approved',
        active: true, dataProvenance: 'pilot_cohort', verificationStatus: 'pending_verification',
        authorizedAdminUid: 'buyerA', joinedAt: serverTimestamp(),
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(49, 'DENY: Admin Cannot Mark Unverified Cohort Record as real_verified', () =>
      assertFails(setDoc(doc(adminDb, 'pilot_cohorts', 'coh_bad_prov'), {
        id: 'coh_bad_prov', pilotCohortId: 'v59_pilot', organizationId: 'sup_b',
        participantType: 'supplier', invitationStatus: 'accepted', approvalStatus: 'approved',
        active: true, dataProvenance: 'real_verified', verificationStatus: 'pending_verification',
        authorizedAdminUid: 'adminUid', joinedAt: serverTimestamp(),
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));
    await check(50, 'ALLOW: Admin Creates Valid Explicit Pilot Cohort Record', () =>
      assertSucceeds(setDoc(doc(adminDb, 'pilot_cohorts', 'coh_valid_01'), {
        id: 'coh_valid_01', pilotCohortId: 'v59_pilot', organizationId: 'sup_b',
        participantType: 'supplier', invitationStatus: 'accepted', approvalStatus: 'approved',
        active: true, dataProvenance: 'pilot_cohort', verificationStatus: 'pending_verification',
        authorizedAdminUid: 'adminUid', joinedAt: serverTimestamp(),
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })));

    await check(51, 'DENY: Former Bootstrap Email Cannot Read Admin Data Without Grant', () =>
      assertFails(getDoc(doc(formerAdminDb, 'pilot_cohorts', 'coh_valid_01'))));
    await check(52, 'DENY: Former Bootstrap Email Cannot Self-Grant Admin', () =>
      assertFails(setDoc(doc(formerAdminDb, 'admins', 'formerAdmin'), {
        uid: 'formerAdmin', email: 'roarcoffee.vn@gmail.com', grantedBy: 'formerAdmin', createdAt: serverTimestamp(),
      })));

    console.log(`\nEmulator Rules Test Results: ${passed.length}/${TOTAL_SECURITY_SCENARIOS} PASSED, ${failed.length} FAILED`);
    for (const f of failed) {
      console.error(`  FAIL: ${f.name} -> ${f.err}`);
    }
    if (failed.length > 0 || passed.length !== TOTAL_SECURITY_SCENARIOS) {
      process.exitCode = 1;
    }
  } finally {
    await testEnv.cleanup();
  }
}

if (typeof process !== 'undefined' && process.argv[1]?.includes('firestore.rules.test')) {
  const shouldExecute = process.argv.includes('--execute');
  console.log(`VietSource Security Suite Loaded: ${TOTAL_SECURITY_SCENARIOS} executable scenarios.`);
  if (shouldExecute) {
    runEmulatorSuite().catch((err) => {
      console.error('Emulator suite failed:', err);
      process.exit(1);
    });
  } else {
    console.log('Pass --execute inside `firebase emulators:exec --project demo-vietsource-test --only firestore` to run live assertions.');
  }
}
