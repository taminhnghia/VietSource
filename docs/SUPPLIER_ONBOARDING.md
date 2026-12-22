# Supplier & Buyer Onboarding Guide (V4.7)

## Supported Supplier Types (8)
1. Direct Manufacturer (`direct_manufacturer`)
2. OEM/ODM Factory (`oem_odm_factory`)
3. Cooperative (`cooperative`)
4. Brand Owner (`brand_owner`)
5. Trading Company (`trading_company`)
6. Distributor (`distributor`)
7. Exporter (`exporter`)
8. Sourcing Agent (`sourcing_agent`)

## Supported Buyer Types (7)
Importer, Wholesaler, Distributor, Retail Chain, Brand Owner, Procurement Team, Individual Buyer.

## Persistence & Verification Integrity
- Implemented in `src/components/OnboardingWizardHub.tsx` and persisted to `/sourcing_requests/{requestId}` (`requestKind: 'supplier_onboarding' | 'buyer_profile'`).
- Drafts auto-save locally via `localStorage` and sync to Firestore when signed in.
- Non-admin submissions are rule-locked to `status: 'draft' | 'submitted'`. Only Platform Admins can approve verification tiers (`verified` / third-party audited).
- **Vietnam Factory Passport** (`DigitalPassportHub.tsx`) explicitly distinguishes: Self-Declared, Platform-Reviewed, and Independently Verified evidence.
