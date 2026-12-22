/**
 * V4.4 Security Rules Test Specification (Dirty Dozen + Extended Enterprise Adversarial Suite)
 * Covers all 12 baseline Dirty Dozen scenarios plus 9 additional B2B trade/multi-tenant scenarios.
 *
 * Execution note:
 * Running live Firestore Emulator assertions requires JRE 17+ and `@firebase/rules-unit-testing`:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */

export interface AdversarialCase {
  id: number;
  suite: 'dirty_dozen' | 'extended_v44';
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'buyerA' | 'supplierB' | 'staffC' | 'unverifiedAdminSpoof' | 'unauthenticated';
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_TESTS: AdversarialCase[] = [
  {
    id: 1,
    suite: 'dirty_dozen',
    name: 'Self-Privilege Escalation on User Registration',
    collectionPath: '/users/buyerA',
    operation: 'create',
    actor: 'buyerA',
    payload: { uid: 'buyerA', role: 'admin', displayName: 'Attacker', email: 'a@test.com' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'users create requires incoming().role == "buyer" for non-admins',
  },
  {
    id: 2,
    suite: 'dirty_dozen',
    name: 'Shadow Ghost Field Injection on Profile Update',
    collectionPath: '/users/buyerA',
    operation: 'update',
    actor: 'buyerA',
    payload: { displayName: 'Valid', isVerifiedAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidUserProfile keys().hasOnly() + affectedKeys().hasOnly()',
  },
  {
    id: 3,
    suite: 'dirty_dozen',
    name: 'Cross-Account PII Read Attempt',
    collectionPath: '/users/buyerB',
    operation: 'get',
    actor: 'buyerA',
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'users get restricted to request.auth.uid == userId || isAdmin()',
  },
  {
    id: 4,
    suite: 'dirty_dozen',
    name: 'Unverified Email Admin Spoof',
    collectionPath: '/admins/spoofUid',
    operation: 'get',
    actor: 'unverifiedAdminSpoof',
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() strictly requires request.auth.token.email_verified == true',
  },
  {
    id: 5,
    suite: 'dirty_dozen',
    name: 'Unauthorized Self-Verification of Supplier Storefront',
    collectionPath: '/suppliers/sup_fake_01',
    operation: 'create',
    actor: 'buyerA',
    payload: { id: 'sup_fake_01', ownerUid: 'buyerA', status: 'verified', tier: 'gold_exporter' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'suppliers create enforces status == "pending_verification" && tier == "standard"',
  },
  {
    id: 6,
    suite: 'dirty_dozen',
    name: 'Document ID Poisoning Attack',
    collectionPath: '/suppliers/bad$id..injection',
    operation: 'create',
    actor: 'buyerA',
    payload: { id: 'bad$id..injection', ownerUid: 'buyerA' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(supplierId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars',
  },
  {
    id: 7,
    suite: 'dirty_dozen',
    name: 'Orphan Product Referencing Non-Existent Supplier',
    collectionPath: '/products/prod_orphan_01',
    operation: 'create',
    actor: 'supplierB',
    payload: { id: 'prod_orphan_01', supplierId: 'ghost_factory_999', supplierOwnerUid: 'supplierB' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'products create checks exists(/suppliers/$(supplierId)) and matching ownerUid',
  },
  {
    id: 8,
    suite: 'dirty_dozen',
    name: 'Hijacking Another Supplier Catalog',
    collectionPath: '/products/prod_hijack_01',
    operation: 'create',
    actor: 'buyerA',
    payload: { id: 'prod_hijack_01', supplierId: 'sup_viet_coffee', supplierOwnerUid: 'buyerA' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'get(/suppliers/$(supplierId)).data.ownerUid == request.auth.uid',
  },
  {
    id: 9,
    suite: 'dirty_dozen',
    name: 'Escrow State Machine Shortcut (Supplier Self-Release)',
    collectionPath: '/orders/ord_1001',
    operation: 'update',
    actor: 'supplierB',
    payload: { status: 'completed', escrowStatus: 'released_to_supplier' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'Action-based update restricts supplier to in_production/shipped transitions only',
  },
  {
    id: 10,
    suite: 'dirty_dozen',
    name: 'Terminal State Reopening on Completed Escrow Order',
    collectionPath: '/orders/ord_completed_01',
    operation: 'update',
    actor: 'buyerA',
    payload: { status: 'disputed', totalUsd: 1 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().status != "completed" && existing().status != "refunded"',
  },
  {
    id: 11,
    suite: 'dirty_dozen',
    name: 'Oversized Array and String Denial-of-Wallet Payload',
    collectionPath: '/products/prod_dow_01',
    operation: 'create',
    actor: 'supplierB',
    payload: { certifications: Array(25).fill('ISO'), specsSummary: 'X'.repeat(5000) },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'certifications.size() <= 8 && specsSummary.size() <= 800',
  },
  {
    id: 12,
    suite: 'dirty_dozen',
    name: 'Pre-Accepted Quote Injection Under Closed RFQ',
    collectionPath: '/rfqs/rfq_closed_01/quotes/q_forged',
    operation: 'create',
    actor: 'supplierB',
    payload: { id: 'q_forged', rfqId: 'rfq_closed_01', status: 'accepted' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'Master Gate verifies parent RFQ status == "open" and quote status == "submitted"',
  },
  // Extended V4.4 enterprise scenarios
  {
    id: 13,
    suite: 'extended_v44',
    name: 'Cross-Tenant Order Read Attempt',
    collectionPath: '/orders/ord_tenantB_01',
    operation: 'get',
    actor: 'buyerA',
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'orders get requires buyerUid == auth.uid || supplierOwnerUid == auth.uid || isAdmin()',
  },
  {
    id: 14,
    suite: 'extended_v44',
    name: 'Unauthorized Role Change on Existing User Profile',
    collectionPath: '/users/buyerA',
    operation: 'update',
    actor: 'buyerA',
    payload: { role: 'supplier_admin' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'users update owner branch enforces incoming().role == existing().role',
  },
  {
    id: 15,
    suite: 'extended_v44',
    name: 'Supplier Verification Status Spoofing on Update',
    collectionPath: '/suppliers/sup_b_01',
    operation: 'update',
    actor: 'supplierB',
    payload: { status: 'verified', tier: 'gold_exporter' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'suppliers update owner branch enforces unchanged status & tier',
  },
  {
    id: 16,
    suite: 'extended_v44',
    name: 'RFQ Quote Price Tampering After Submission',
    collectionPath: '/rfqs/rfq_open_01/quotes/q_01',
    operation: 'update',
    actor: 'supplierB',
    payload: { unitPriceUsd: 9999 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'quotes update permits only buyer/admin status changes via affectedKeys().hasOnly(["status","updatedAt"])',
  },
  {
    id: 17,
    suite: 'extended_v44',
    name: 'Order Amount Manipulation During Escrow Deposit',
    collectionPath: '/orders/ord_1001',
    operation: 'update',
    actor: 'buyerA',
    payload: { status: 'escrow_funded', escrowStatus: 'held_in_vault', depositPaidUsd: 99999999, totalUsd: 10 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'totalUsd is immutable on update and depositPaidUsd <= existing().totalUsd',
  },
  {
    id: 18,
    suite: 'extended_v44',
    name: 'Unauthorized Invoice Factoring Approval by Supplier',
    collectionPath: '/invoice_factorings/fac_01',
    operation: 'update',
    actor: 'supplierB',
    payload: { status: 'disbursed', reviewNotes: 'self approved' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'invoice_factorings update strictly requires isAdmin()',
  },
  {
    id: 19,
    suite: 'extended_v44',
    name: 'Blanket PO Multi-Tranche Jump Attack',
    collectionPath: '/blanket_orders/bpo_01',
    operation: 'update',
    actor: 'supplierB',
    payload: { releasedShipments: 12 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'blanket_orders update constrains releasedShipments <= existing().releasedShipments + 1 for non-admins',
  },
  {
    id: 20,
    suite: 'extended_v44',
    name: 'Unauthorized Private Inquiry Message Read (Cross-Tenant)',
    collectionPath: '/inquiries/inq_other_01/messages/msg_01',
    operation: 'get',
    actor: 'buyerA',
    payload: {},
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'Master Gate verifies parent inquiry buyerUid or supplierOwnerUid matches request.auth.uid',
  },
  {
    id: 21,
    suite: 'extended_v44',
    name: 'Staff Sub-Account Escalation / Unauthorized Creation',
    collectionPath: '/suppliers/sup_other_01/staff/staff_evil',
    operation: 'create',
    actor: 'staffC',
    payload: { id: 'staff_evil', supplierId: 'sup_other_01', ownerUid: 'staffC', departmentRole: 'finance_escrow', status: 'active' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'staff create verifies parent /suppliers/$(supplierId).ownerUid == request.auth.uid',
  },
];

export const TOTAL_SECURITY_SCENARIOS = DIRTY_DOZEN_TESTS.length;

// When invoked directly via tsx/node without Firebase Emulator, print clear status report
if (typeof process !== 'undefined' && process.argv[1]?.includes('firestore.rules.test')) {
  const dirtyCount = DIRTY_DOZEN_TESTS.filter((c) => c.suite === 'dirty_dozen').length;
  const extCount = DIRTY_DOZEN_TESTS.filter((c) => c.suite === 'extended_v44').length;
  console.log(
    `VietSource Security Rules Spec Loaded: ${TOTAL_SECURITY_SCENARIOS} scenarios (${dirtyCount} Dirty Dozen + ${extCount} Extended V4.4).`,
  );
  console.log(
    'NOTE: Live Firestore Emulator assertions require JRE 17+ and firebase-tools emulators:exec.',
  );
}
