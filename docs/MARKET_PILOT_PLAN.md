# Market Pilot Plan — VietSource Global (`V5.9 RC1`)

> **Provenance Notice:** All numbers below are **pilot target goals**, NOT existing live platform metrics. Live persisted counts are tracked honestly inside `MarketPilotCenter` (`WorkspaceConsole` → Admin).

## 1. Pilot Cohort Targets
| Cohort | Target Goal | Current Source of Truth |
|---|---|---|
| Invited Suppliers | **20** | `/suppliers` Firestore count |
| Direct Manufacturers / OEM-ODM | **10** | `/suppliers` filtered by `supplierType` / `oemOdm` |
| Active Buyers | **10** | `/users` role `buyer` |
| Trade Service Providers | **5** | `/service_listings` distinct providers |
| Sourcing Partners / Agents | **5** | `/partners` |
| Real Authorized Product Listings | **200** | `/products` |
| RFQs Submitted | **20** | `/rfqs` |
| Completed Sandbox Trade Workflows | **10** | `/orders` (`shipped`/`completed`, sandbox locked) |

## 2. ROAR Coffee Optional Pilot Template
Defined in `src/lib/pilotGovernance.ts` (`ROAR_COFFEE_PILOT_TEMPLATE`):
- Strictly flagged `verificationStatus: 'pending_verification'` and `provenance: 'sandbox'`.
- Verified badge is granted **only** after Admin inspects authorized real documents:
  1. Business registration license (ERC / GPKD).
  2. Roastery / farm origin GPS coordinates (EUDR lot reference).
  3. Authorized SKU catalog with HS codes (`0901.11` / `0901.21`) and MOQ.
  4. Valid food safety certificates with expiry dates.
  5. FOB port (`Cát Lái` / `Quy Nhơn`) and sample lead time.

## 3. Pilot Feedback & Issue Reporting
- Use **Admin Control Center → Pilot Feedback** (`MarketPilotCenter`) to log sanitized UX, workflow, data-quality, bug, or security items and export JSON reports.
- Keep all real payments, escrow custody, factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), and external ecosystem syncs **disabled** throughout the pilot.
