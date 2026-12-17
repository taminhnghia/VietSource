/**
 * Phase 0 Security Rules Test Specification (Dirty Dozen Adversarial Suite)
 * Verifies that all 12 adversarial payloads targeting VietSource Global collections
 * are strictly rejected with PERMISSION_DENIED by firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'buyerA' | 'supplierB' | 'unverifiedAdminSpoof' | 'unauthenticated';
  payload: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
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
    name: 'Pre-Accepted Quote Injection Under Closed RFQ',
    collectionPath: '/rfqs/rfq_closed_01/quotes/q_forged',
    operation: 'create',
    actor: 'supplierB',
    payload: { id: 'q_forged', rfqId: 'rfq_closed_01', status: 'accepted' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'Master Gate verifies parent RFQ status == "open" and quote status == "submitted"',
  },
];
