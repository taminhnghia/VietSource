# Test Results — VietSource Global (SMP15)

## 1. Local Container Verification on `main` (`17b922b302c614721d7250361b5ce9a02d4d0752`, 2026-12-28)
| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Check | `bun run typecheck` (`tsc --noEmit`) | **PASS** | 0 errors |
| Firestore Rules Lint | `bun run lint:rules` (`eslint firestore.rules`) | **PASS** | 0 errors |
| Unit Tests | `bun run test:unit` | **PASS** | **70 pass, 0 fail, 797 `expect()` calls** (10 files, `551ms`) |
| Production Build + PWA | `bun run build` (`vite build`) | **PASS** | Built in `1.82s`, `69` PWA precache entries (`3497.34 KiB`) |
| Static & Built Asset Check | `bun run verify:assets` | **PASS** | `35/35` referenced asset(s) verified in source + `dist/` |
| Source & Docs Secret Scan | `grep` on `src/`, `server.ts`, `api/`, `scripts/`, `tests/`, `.env.example` | **PASS** | `ZERO_SECRETS_OK` |
| Dependency Audit | `bun audit --json` | **PASS** | `{}` (**0 advisories**) |
| Native Node `v22.24.0` on `main` API | `node --experimental-strip-types` read-only import of `api/health.ts` & `api/version.ts` | **REPRODUCED** | Both fail with `ERR_MODULE_NOT_FOUND` on extensionless `../src/lib/configContract` (fixed in open PR #2) |

*Note: `java` and `chromium` are not installed in this container, so `test:security`, `test:acceptance`, `test:e2e`, `test:e2e:auth`, and Lighthouse were not executed locally. Security rules and browser E2E are verified on GitHub Actions below.*

## 2. Verified GitHub Actions CI Run `52446031006` (`main` @ `17b922b302c614721d7250361b5ce9a02d4d0752`)
| Job | Job ID | Conclusion |
| :--- | :--- | :--- |
| Firebase Emulator Rules Unit Tests (JDK 25 / Node 22) | `162240354012` | **PASS** |
| TypeScript, Unit Tests, Rules Lint & Build | `162240354297` | **PASS** |
| Authenticated Browser E2E (Auth + Firestore Emulators) | `162240543764` | **PASS** |
| Playwright E2E Smoke & Viewport Verification | `162240543799` | **PASS** |

*Previous `main` code baseline `675fd851c6a891077596d011b1c6044baa3a7c22` (PR #1 merge) also passed 4/4 in CI run `52432318728`.*

## 3. Verified PR #2 CI Run `52350666263` (`190d2bc863a25ed743954c4582070abe8fcccb3d`)
| Check | Check Run ID | Conclusion |
| :--- | :--- | :--- |
| Native Node 22 API HTTP smoke | `161917197192` | **PASS** |
| Native Node 24 API HTTP smoke | `161917197571` | **PASS** |
| Vercel Preview Comments | `161917264540` | **PASS** |

*Note: Full `VietSource Security & Build Verification` (`security-tests.yml`) has not yet been re-triggered on PR #2 after `main` moved to `17b922b3`.*

## 4. Live HTTP Endpoint Probes (2026-12-28)
| Environment | Endpoint | HTTP Status | Note |
| :--- | :--- | :--- | :--- |
| PR #2 Vercel Preview (`vietsource-git-dot-verify-native-7d3070-tims-projects-e911dbce.vercel.app`) | `/api/health`, `/api/version` | **302** | Protected by Vercel Authentication — unauthenticated probe cannot verify JSON 200 / HEAD empty body |
| Production (`vietsource.vercel.app`) | `/api/health`, `/api/version` | **500** | `FUNCTION_INVOCATION_FAILED` (PR #2 not yet merged/deployed) |
| Production (`vietsource.asia`) | `/api/health`, `/api/version` | **500** | `FUNCTION_INVOCATION_FAILED` (PR #2 not yet merged/deployed) |
