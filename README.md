# VietSource Global — Vietnam Global Sourcing & Trade Operating System

- **Technical Semver (`package.json` / API)**: `4.8.0` (`v4.8.0`)
- **Release Status**: **`v5.9.0-rc.1`** (HOLD / Conditional GO pending green `playwright-auth-e2e` CI re-run — **3/4 CI jobs green** on run `51811557471`, including full 10×VI/EN×6 responsive matrix)
- **Live Deployment**: `https://vietsource.vercel.app/` (Deployment **`2AzbovuX5vRMxdaCYtA72LWLHAbG`**, matching commit `8fced0451da61a03a2726323b5801973020c1f8e`)
- **Repository**: `https://github.com/taminhnghia/VietSource.git`
- **Commercial Safety**: Demo/Sandbox-first. Real payment processing, escrow custody, invoice factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), and live ecosystem syncs (`liveSyncEnabled: false`) remain **disabled**.

## Verification Commands
```bash
bun run typecheck          # TypeScript check (tsc --noEmit)
bun run lint:rules         # ESLint Firestore security rules (32 collections)
bun run test:unit          # Bun unit tests (53 tests, 7 files, 352 assertions)
bun run build              # Vite production build + PWA assets (7.6 MB dist/)
bun run verify:assets      # Static + dist/ asset check (35/35 verified)
bun run test:security      # 50 Firestore Emulator security scenarios (JDK 25 / Node 22)
bun run test:acceptance    # 20 Auth+Firestore business acceptance checks (JDK 25 / Node 22)
bun run test:e2e           # Playwright Chromium 10 viewports × VI/EN × 6 routes
bun run test:e2e:auth      # Authenticated Browser E2E (Auth + Firestore Emulators)
```

## Operational Handover Documentation
- [`docs/SUPER_MEGA_PROMPT_12_REPORT.md`](docs/SUPER_MEGA_PROMPT_12_REPORT.md) — SMP12 15-item execution report & exact measured wins
- [`docs/CODE_COMPLETION_MATRIX.md`](docs/CODE_COMPLETION_MATRIX.md) — Module & service code-completion matrix
- [`docs/ONE_TIME_SERVICE_SETUP.md`](docs/ONE_TIME_SERVICE_SETUP.md) — Single consolidated setup session for TIM (all 19 services)
- [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md) — Before/after bundle & image optimization measurements
- [`docs/FINAL_GO_NO_GO.md`](docs/FINAL_GO_NO_GO.md) — Formal Demo GO / V6.0 & Pilot HOLD / Commercial NO-GO decision
- [`docs/FINAL_SIGN_OFF.md`](docs/FINAL_SIGN_OFF.md) — GO / NO-GO decision & 12-gate matrix
- [`docs/PRODUCTION_SETUP_TIM.md`](docs/PRODUCTION_SETUP_TIM.md) — Phased setup reference (Groups A–D)
- [`docs/PRODUCTION_CONFIGURATION_MASTER.md`](docs/PRODUCTION_CONFIGURATION_MASTER.md) — 21-service production checklist for TIM
- [`docs/PILOT_LAUNCH_GUIDE.md`](docs/PILOT_LAUNCH_GUIDE.md) — Invitation-only pilot launch & ROAR Coffee rules
- [`docs/BUYER_ONBOARDING_GUIDE.md`](docs/BUYER_ONBOARDING_GUIDE.md)
- [`docs/SUPPLIER_ONBOARDING_GUIDE.md`](docs/SUPPLIER_ONBOARDING_GUIDE.md)
- [`docs/ADMIN_OPERATIONS_GUIDE.md`](docs/ADMIN_OPERATIONS_GUIDE.md)
- [`docs/PILOT_ACCEPTANCE_CHECKLIST.md`](docs/PILOT_ACCEPTANCE_CHECKLIST.md)
- [`docs/INCIDENT_RESPONSE_GUIDE.md`](docs/INCIDENT_RESPONSE_GUIDE.md)
- [`docs/BACKUP_RECOVERY_GUIDE.md`](docs/BACKUP_RECOVERY_GUIDE.md)
- [`docs/COMMERCIAL_ACTIVATION_PLAN.md`](docs/COMMERCIAL_ACTIVATION_PLAN.md)
- [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md) · [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md) · [`docs/RELEASE_V5.9.md`](docs/RELEASE_V5.9.md)
