# VietSource Global — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Zero Self-Assigned Roles**: A user registering in `/users/{userId}` can only create a profile with `role == 'buyer'` (unless bootstrapped platform admin with `email_verified == true`), and can never update `role` on their own document.
2. **PII Isolation**: `/users/{userId}`, `/orders/{orderId}`, and `/inquiries/{inquiryId}` are strictly isolated to their participating owners (`userId`, `buyerUid`, `supplierOwnerUid`) or verified Platform Admins (`isAdmin()`).
3. **Supplier Verification Gate**: Non-admin users creating a Vietnamese supplier storefront in `/suppliers/{supplierId}` must start with `status == 'pending_verification'` and `tier == 'standard'`. Only Platform Admins can approve (`verified`), suspend, or upgrade tiers.
4. **Relational Existence & Ownership**: Products in `/products/{productId}` and Escrow Orders in `/orders/{orderId}` must reference an existing `/suppliers/{supplierId}` whose `ownerUid` matches `supplierOwnerUid`. Quotes in `/rfqs/{rfqId}/quotes/{quoteId}` must pass the Master Gate checking parent `/rfqs/{rfqId}` existence and status.
5. **Escrow State Machine & Terminal Locking**: Escrow orders follow strict action-based transitions (`pending_deposit -> escrow_funded -> in_production -> shipped -> completed` or `disputed -> completed/refunded`). Once `status` reaches `completed` or `refunded`, no non-admin mutation is allowed.
6. **Temporal Integrity & Path Hardening**: Every single-document path ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), `createdAt == request.time` on create and is immutable thereafter, `updatedAt == request.time` on writes, and every string/array enforces strict size caps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Privilege Escalation (`users`)**: Unprivileged user attempts to create `/users/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection (`users`)**: User attempts to update profile with an extra ghost key `isSuperAdmin: true`. Expected: `PERMISSION_DENIED`.
3. **PII Cross-Read (`users`)**: Buyer A attempts to `get` Buyer B's `/users/{buyerB}` profile containing email/phone. Expected: `PERMISSION_DENIED`.
4. **Email Verification Spoof (`admins`)**: Unverified auth token claiming admin email attempts to read `/admins/{uid}`. Expected: `PERMISSION_DENIED`.
5. **Fake Factory Self-Verification (`suppliers`)**: Non-admin creates `/suppliers/sup_fake` with `status: "verified"` and `tier: "gold_exporter"`. Expected: `PERMISSION_DENIED`.
6. **ID Poisoning (`suppliers`)**: User creates `/suppliers/invalid$path..1500chars` violating regex/length guard. Expected: `PERMISSION_DENIED`.
7. **Orphan Product Injection (`products`)**: Supplier creates product referencing non-existent `supplierId: "ghost_factory_999"`. Expected: `PERMISSION_DENIED`.
8. **Supplier Spoofing on Product (`products`)**: Attacker creates product under Victim's `supplierId` with mismatched `supplierOwnerUid`. Expected: `PERMISSION_DENIED`.
9. **Escrow Shortcut Theft (`orders`)**: Supplier tries to jump order directly from `pending_deposit` to `completed` / `released_to_supplier`. Expected: `PERMISSION_DENIED`.
10. **Terminal Order Tampering (`orders`)**: Buyer tries to modify `totalUsd` or reopen an already `completed` escrow order. Expected: `PERMISSION_DENIED`.
11. **Oversized Array / String DoW (`products`)**: Supplier submits `certifications` array with 25 items or 5KB `specsSummary`. Expected: `PERMISSION_DENIED`.
12. **RFQ Quote Forgery (`rfqs/{rfqId}/quotes`)**: User submits a quote under a closed RFQ or sets `status: "accepted"` on create. Expected: `PERMISSION_DENIED`.
