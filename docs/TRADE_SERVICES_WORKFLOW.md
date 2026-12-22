# Trade Services Execution Workflow (V5.1)

## Scope
- **19 Service Categories**: Logistics, Domestic Transport, Freight Forwarding, Customs Brokerage, Warehousing, Inspection, Factory Auditing, Lab Testing, Certification, Packaging, Photography, Translation, Export Consulting, Legal Consulting, OEM Development, Sourcing Agent, Cargo Insurance (Sandbox), CBAM/EUDR/ESG Audit, Trade Show Support.
- **8 Transaction Models**: `fixed_price`, `rfq`, `recurring`, `bundle`, `hourly`, `retainer`, `milestone`, `commission`.

## 9-Stage Service Order Lifecycle
`requested` → `qualified` → `quoted` → `accepted` → `scheduled` → `in_progress` → `deliverable_submitted` → `completed` (or `cancelled` from any non-terminal state).

- Enforced by `canTransitionServiceStage()` in `platformOpsService.ts`.
- Enforced server-side in Firestore rules: non-admins can only create `service_orders` in `requested` stage with `financialMode == 'sandbox_disabled'`.
- Multiple service providers can be attached to the same export order code (`VS-XXXX`).
