# VietSource Global — Vietnam Global Sourcing & Trade Operating System

- **Technical Semver (`package.json` / API)**: `4.8.0` (`v4.8.0`)
- **Release Status**: **`v5.9.0-rc.1`** (SMP16 Hardened — awaiting push to separate hardening branch, green GitHub Actions re-run, and TIM One-Time Setup; baseline `main@5c55f80af64b70aeb41ff3783790343c1f67c4c6`)
- **Architecture**: GitHub + Vercel + **Supabase Free (`ap-southeast-1` Singapore)** as primary Auth/DB/Storage (`VITE_DATA_PROVIDER="supabase"`), with legacy **Firebase** (`ai-studio-38773f09-3cdd-45e9-9c23-ba55bd09a692`) retained read-only for instant zero-data-loss rollback (`VITE_DATA_PROVIDER="firebase"`).
- **Sole Initial Super Admin**: `taminhnghia.com@gmail.com` (server-verified email only; former bootstrap email denied without explicit grant).
- **Live Deployment**: `https://vietsource.vercel.app/`
- **Repository**: `https://github.com/taminhnghia/VietSource.git`
- **Commercial Safety**: Demo/Sandbox-first. Real payment processing, `PAYOS_ENABLED`, escrow custody, invoice factoring, credit underwriting, commission payouts, paid AI (`AI_ENABLED=false`), and all `*_LIVE_ENABLED` ecosystem syncs remain **locked disabled (`false`)**.

## Verification Commands
```bash
bun run typecheck          # TypeScript check (tsc --noEmit)
bun run lint:rules         # ESLint Firestore security rules
bun run test:unit          # Bun unit tests (83 tests, 11 files, 932 assertions)
bun run build              # Vite production build + PWA assets (70 precache entries, 3738.46 KiB)
bun run verify:assets      # Static + dist/ asset check (35/35 verified)
node --experimental-strip-types --test tests/native-api/health-version.test.mjs  # Native Node API smoke (2/2)
bun run test:security      # 51 Firestore Emulator security scenarios (requires JDK 25 / CI)
bun run test:acceptance    # 28 Auth+Firestore business acceptance checks (requires JDK 25 / CI)
bun run test:e2e           # Playwright Chromium responsive smoke (requires Chromium / CI)
bun run test:e2e:auth      # Authenticated Browser E2E (requires JDK 25 + Chromium / CI)
# Live Postgres RLS check: run tests/supabase/rls-verification.sql inside psql / Supabase SQL Editor
```

## Operational Handover Documentation
- [`docs/SUPER_MEGA_PROMPT_16_REPORT.md`](docs/SUPER_MEGA_PROMPT_16_REPORT.md) — SMP16 CI `52890914175` closure, RLS hardening, verification matrix & One-Time Setup checklist
- [`docs/SUPER_MEGA_PROMPT_15_REPORT.md`](docs/SUPER_MEGA_PROMPT_15_REPORT.md) — SMP15 Supabase standardization report
- [`supabase/rollback/20261229_rollback_to_firebase.md`](supabase/rollback/20261229_rollback_to_firebase.md) — Backup, export & zero-data-loss rollback runbook
- [`docs/ONE_TIME_SERVICE_SETUP.md`](docs/ONE_TIME_SERVICE_SETUP.md) — Single consolidated setup session for TIM
- [`docs/PRODUCTION_SETUP_TIM.md`](docs/PRODUCTION_SETUP_TIM.md) — Phased setup reference (Groups A–D)
- [`docs/PRODUCTION_ENV_MASTER.md`](docs/PRODUCTION_ENV_MASTER.md) — Canonical env var contract & Vercel bulk-import template (`.env.supabase.vercel.example`)
- [`docs/FINAL_GO_NO_GO.md`](docs/FINAL_GO_NO_GO.md) — Formal SMP16 GO / HOLD / NO-GO gate matrix
- [`docs/PILOT_LAUNCH_GUIDE.md`](docs/PILOT_LAUNCH_GUIDE.md) — Invitation-only pilot launch rules
- [`docs/BUYER_ONBOARDING_GUIDE.md`](docs/BUYER_ONBOARDING_GUIDE.md)
- [`docs/SUPPLIER_ONBOARDING_GUIDE.md`](docs/SUPPLIER_ONBOARDING_GUIDE.md)
- [`docs/ADMIN_OPERATIONS_GUIDE.md`](docs/ADMIN_OPERATIONS_GUIDE.md)
- [`docs/PILOT_ACCEPTANCE_CHECKLIST.md`](docs/PILOT_ACCEPTANCE_CHECKLIST.md)
- [`docs/INCIDENT_RESPONSE_GUIDE.md`](docs/INCIDENT_RESPONSE_GUIDE.md)
- [`docs/BACKUP_RECOVERY_GUIDE.md`](docs/BACKUP_RECOVERY_GUIDE.md)
- [`docs/COMMERCIAL_ACTIVATION_PLAN.md`](docs/COMMERCIAL_ACTIVATION_PLAN.md)
- [`docs/TEST_RESULTS.md`](docs/TEST_RESULTS.md) · [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md) · [`docs/RELEASE_V5.9.md`](docs/RELEASE_V5.9.md)
