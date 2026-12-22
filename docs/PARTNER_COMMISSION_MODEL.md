# Partner & Agent Commission Model (V5.2 — Sandbox Only)

## Partner Types (9)
`sourcing_agent` (3%), `trade_broker` (2.5%), `sales_rep` (4%), `referral_partner` (2%), `regional_distributor` (5%), `industry_association` (1.5%), `buying_office` (3%), `export_consultant` (2.5%), `logistics_partner` (2%).

## Fraud & Integrity Controls
- **Self-Approval Blocked**: Non-admins creating `/partners/{id}` are forced to `approvalStatus == 'pending'`.
- **Rate Tampering Blocked**: Non-admins cannot alter `commissionRatePct` after registration; cap enforced at `0%–25%`.
- **Anti-Self-Referral**: Blocked both in `validatePartnerReferral()` and in Firestore rule `incoming().referredOwnerUid != request.auth.uid`.
- **Duplicate Lead Detection**: Normalized `company::email` dedupe key prevents duplicate lead claims.

## Append-Only Sandbox Ledger
- `/commission_ledger/{entryId}` is admin-written only, forced to `payoutMode == 'sandbox_disabled'`, and **`allow delete: if false`**.
- Reversals/disputes use status transitions (`reversed`, `disputed`), preserving audit history.
- **No real commission payouts are active in this demo build.**
