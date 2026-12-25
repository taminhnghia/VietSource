# Release Notes — VietSource Global `v4.8.0` / `v5.9.0-rc.1` (Mega Prompt 10)

- **Formal Decision**: **Holds `v4.8.0` / `v5.9.0-rc.1` (Conditional GO Pending `playwright-auth-e2e` Green Run)**.
- **Baseline Commit**: `7b273ee1975fe4e984cfed2022a628ff24904e3c`
- **Verified CI Run [`51807235742`](https://github.com/taminhnghia/VietSource/actions/runs/51807235742)**:
  - **PASS**: TypeScript, Unit Tests, Rules Lint & Build (`160163797814`)
  - **PASS**: Firebase Emulator Rules 50 + Business Acceptance 20 (`160163798083`)
  - **PASS**: Playwright Full Bilingual Responsive Matrix — 10 viewports × VI/EN × 6 routes (`160163935042`)
  - **PENDING RE-RUN**: Authenticated Browser E2E (`160163934985` failed in `51807235742`; fixed locally in `tests/e2e-auth/authenticated-workflows.spec.ts` and `src/components/EnterpriseCenter.tsx`)
- **Verified Live Vercel Deployment**: **`CZcZxeG4K7RDh5tQsUBavwg1T4jk`** (`https://vietsource.vercel.app/`, matching `7b273ee1975fe4e984cfed2022a628ff24904e3c`, `2026-12-25T15:29:19Z`).
- **Handover Package**: See `docs/FINAL_SIGN_OFF.md`, `docs/PRODUCTION_CONFIGURATION_MASTER.md` (21 services), `docs/PILOT_LAUNCH_GUIDE.md`, `docs/BUYER_ONBOARDING_GUIDE.md`, `docs/SUPPLIER_ONBOARDING_GUIDE.md`, `docs/ADMIN_OPERATIONS_GUIDE.md`, `docs/PILOT_ACCEPTANCE_CHECKLIST.md`, `docs/INCIDENT_RESPONSE_GUIDE.md`, `docs/BACKUP_RECOVERY_GUIDE.md`, and `docs/COMMERCIAL_ACTIVATION_PLAN.md`.
