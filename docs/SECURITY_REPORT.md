# VietSource Global — Security Report (SMP14)

**Baseline Commit:** `861eb58a49a66d8adcf9e3287a02e82110500f9c`  
**Rules Lint:** `eslint firestore.rules` → **PASS (0 errors)**  
**Dependency Audit:** `bun audit --json` → **`{}` (0 advisories)**  
**Secret Scan:** `src/`, `api/`, `server/`, `docs/` → **`ZERO_SECRETS_OK`**

## Verified Safeguards
1. **Atomic Organization Creation (`firestore.rules` + `enterpriseService.ts`)**: `createEnterpriseOrg()` commits both `/organizations/{id}` and `/organizations/{id}/members/{ownerUid}` inside a single `writeBatch` verified via `getAfter(...)`, preventing orphaned org records without owner memberships.
2. **Revoked Member & Privilege Escalation Protection**:
   - `ownerUid`, `createdAt`, `verificationStatus`, and `status` cannot be modified by non-admins.
   - Revoked members are blocked from reading membership records via the email fallback (`resource.data.status != 'revoked'`) and removed from `memberUids` atomically.
   - Verified owner email is explicitly required (`ORG_OWNER_EMAIL_REQUIRED`) before creating an organization.
3. **Server-Side Commercial & Ecosystem Locks**: All financial operations (`REAL_PAYMENTS_ENABLED`, `REAL_ESCROW_ENABLED`, `REAL_FACTORING_ENABLED`, `REAL_CREDIT_ENABLED`), paid AI (`AI_ENABLED`), and TIM ecosystem live syncs (`NEXO_ERP_LIVE_ENABLED`, `NEXO_ONE_LIVE_ENABLED`, `VINAOFFICE_LIVE_ENABLED`, `SOCIVI_LIVE_ENABLED`, `BIZBOX_LIVE_ENABLED`, `ROAR_COFFEE_LIVE_ENABLED`, `TIM_TECH_HUB_LIVE_ENABLED`) remain strictly `false` server-side. Client `VITE_*` flags are UI display hints only.
4. **Browser Cache & Logout Isolation**: `/api/*`, Firebase Auth, Firestore, and Storage (`firebasestorage.googleapis.com`, `storage.googleapis.com`) are configured as `NetworkOnly` in Workbox. `AuthContext.signOut()` invokes `clearUserLocalState()` and `clearPrivateRuntimeCaches()`.
5. **Credential Hygiene & Redaction**: Zero hardcoded API keys in source or docs. All adapter audit entries pass through `redactDiagnosticText()`.

*Recommendation: Review and deploy the updated `firestore.rules` to your live Firebase project before broad pilot sharing.*
