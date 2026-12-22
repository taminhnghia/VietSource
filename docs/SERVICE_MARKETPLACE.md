# Trade Services Marketplace (V4.8)

## 16 Export Service Categories
International Logistics, Domestic Transportation, Freight Forwarding, Customs Brokerage, Warehousing, Product Inspection, Factory Auditing, Laboratory Testing, Certification Services, Packaging & Printing, Product Photography, Translation, Export Consulting, Legal Consulting, OEM Development, Sourcing Agent Services.

## Supported Pricing Models
- `fixed_price`: Transparent published fee.
- `rfq`: Request-for-quotation workflow.
- `recurring`: Scheduled/retainer service contract.
- `bundle`: Multi-service export readiness bundle.

## Persistence & Security
- Firestore collection: `/service_listings/{serviceId}`.
- Public catalog reads; owner/admin writes; `verifiedByAdmin == false` strictly enforced on non-admin creates/updates.
- Sandbox Commission & Platform-Fee Estimator previews a transparent `2.5%` service fee calculation without activating live billing.
