# Global Procurement Workflow (V5.0)

1. **Workspace Setup**: Select or create an organization across 11 trade types (`buyer_enterprise`, `oem_odm_factory`, `cooperative`, etc.) and invite team members across 10 enterprise roles.
2. **Purchase Requisition**: Capture title, department, budget (USD), line item count, and optional Split Award toggle.
3. **Split Award Validation (`validateSplitAwards`)**:
   - Unique suppliers only (duplicate supplier IDs blocked).
   - Each share strictly `> 0` and `<= 100`.
   - Total allocation must equal exactly `100%`.
4. **Approval States**: Requisitions submitted by non-admins enter `draft` or `pending_approval`. Final `approved`/`rejected` transitions require admin privileges in Firestore rules.
5. **Supplier Scorecard (`computeSupplierScorecard`)**: Computed deterministically from catalog records:
   - Response Rate: up to **40 pts**
   - Declared Certifications: up to **35 pts**
   - Verification Status: **25 pts** verified / **8 pts** pending
6. **Sandbox Notice**: Purchase budgets and commitments are demo/sandbox planning figures; no real funds are debited.
