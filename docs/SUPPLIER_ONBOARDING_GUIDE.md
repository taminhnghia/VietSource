# Supplier & Factory Onboarding Guide (`V5.9 RC1`)

## Lifecycle
1. **Registration & Profile:** Sign in with verified Google account (`AuthContext`) and complete `OnboardingWizardHub` (8 supplier types supported: direct manufacturer, OEM/ODM factory, cooperative, brand owner, trading company, distributor, exporter, sourcing agent).
2. **Organization & Team RBAC:** Create an organization in `EnterpriseCenter`, assign branches/departments, invite team members across 10 roles, and revoke departed members anytime.
3. **Catalog & Safe CSV Import:** Add products directly or upload via `CsvImportTool` (download the standardized 18-industry CSV template, run validation & formula-injection check, review Data Quality Score 0–100, commit with batch audit ID, rollback safely if needed).
4. **Factory Passport & Verification Evidence:** Declare manufacturing capacity, MOQ, lead times, export markets, OEM/ODM specs, and certificates with expiry dates. Demo entries never display as genuinely verified; only Platform Admin approves `verified` / `gold_exporter` status after inspecting authorized documents.
5. **RFQ, Quotation & Smart Trade Room:** Respond to matched RFQs, submit immutable quote revisions (`payloadFingerprint` idempotent), negotiate in `SmartTradeRoom` with optimistic concurrency (`revisionNumber`), book pre-shipment QC, and track delivery acceptance.
6. **Scorecard & Repeat Orders:** Monitor transparent supplier scorecard (40 pts response rate · 35 pts declared certifications · 25 pts verification status).
